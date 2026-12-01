/**
 * API Service Layer — MaizeFit
 *
 * Semua service memanggil backend MaizeFit-Server (branch develop) lewat
 * `request()`. Backend membalas { success, message, data }; service
 * mengembalikan isi `data`.
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || "";

/**
 * Helper untuk decode payload JWT dan cek expired
 * @param {string} token
 * @returns {boolean} true jika token ada dan belum expired
 */
export function isTokenValid(token) {
  if (!token || typeof token !== "string") return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    // Payload JWT memakai base64url ("-" dan "_"), sedangkan atob() hanya
    // menerima base64 biasa — ubah dulu agar token tertentu tidak gagal dibaca.
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (!payload.exp) return true; // jika backend tidak menyertakan exp
    // payload.exp dalam satuan detik
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

// Backend membalas token kedaluwarsa / tidak valid dengan 403 dan pesan ini
// (bukan 401). 403 lain (mis. role tidak diizinkan) TIDAK membuat logout.
const INVALID_TOKEN_MESSAGE = "Token tidak valid";

/** Hapus sesi lokal dan beri tahu AuthContext agar kembali ke halaman login. */
function expireSession() {
  localStorage.removeItem("maizefit_token");
  localStorage.removeItem("maizefit_auth_user");
  window.dispatchEvent(new Event("maizefit_auth_expired"));
}

/**
 * HTTP request helper — otomatis menyertakan Authorization header
 * dan menangani token kedaluwarsa secara terpusat.
 * Jika gagal, melempar Error berisi pesan dari backend ({ success: false, message }).
 */
export async function request(endpoint, options = {}) {
  const token = localStorage.getItem("maizefit_token");

  // Client-side interceptor: Jika token ada tetapi sudah expired, bersihkan dan redirect
  if (token && !isTokenValid(token)) {
    expireSession();
    throw new Error("Sesi Anda telah berakhir. Silakan masuk kembali.");
  }

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const defaultHeaders = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  try {
    let res;
    try {
      res = await fetch(url, config);
    } catch {
      // fetch hanya gagal di sini jika server tidak bisa dihubungi
      throw new Error("Tidak dapat terhubung ke server.");
    }

    // Baca body sekali; backend selalu membalas JSON { success, message, data }
    let body = null;
    try {
      body = await res.json();
    } catch {
      // body kosong / bukan JSON
    }
    const message = body?.message;

    // Response interceptor: token ditolak backend → sesi berakhir
    const tokenRejected =
      res.status === 401 ||
      (res.status === 403 && message?.includes(INVALID_TOKEN_MESSAGE));
    if (tokenRejected) {
      expireSession();
      throw new Error("Sesi Anda telah berakhir. Silakan masuk kembali.");
    }

    if (!res.ok) {
      const err = new Error(message || `HTTP ${res.status}: ${res.statusText}`);
      err.status = res.status;
      throw err;
    }
    return body;
  } catch (error) {
    console.error(`[API Error] ${options.method || "GET"} ${url}:`, error);
    throw error;
  }
}

// ============================================================
// Helper backend — semua endpoint membalas { success, message, data }
// ============================================================
const getData = async (endpoint) => (await request(endpoint)).data;

const sendData = async (method, endpoint, payload) =>
  (
    await request(endpoint, {
      method,
      ...(payload !== undefined && { body: JSON.stringify(payload) }),
    })
  ).data;

// ============================================================
// USER SERVICE — /api/users
// Catatan backend: GET hanya mengembalikan user ber-role "surveyor".
// Data: { id, fullname, username, email, phone, address, role_id, role_name }
// ============================================================

// PUT /users/:id membalas role sebagai objek { id, name } (bukan role_name)
function normalizeUser(user) {
  if (!user) return user;
  const { role, ...rest } = user;
  return { ...rest, role_name: rest.role_name ?? role?.name };
}

export const userService = {
  getAll: async () => (await getData("/users")).map(normalizeUser),

  // payload: { fullname, username, email, password, phone, address, role_id }
  create: async (payload) =>
    normalizeUser(await sendData("POST", "/users", payload)),

  // payload: { fullname, username, email, phone, address }
  // (password tidak bisa diubah lewat endpoint ini)
  update: async (id, payload) =>
    normalizeUser(await sendData("PUT", `/users/${id}`, payload)),

  // Backend juga menghapus semua lahan & evaluasi milik user ini (ON DELETE CASCADE)
  delete: async (id) => sendData("DELETE", `/users/${id}`),
};

// ============================================================
// ROLE SERVICE — /api/roles
// Catatan backend: GET tidak menampilkan role "admin".
// Data: { id, role_name, created_at }
// ============================================================
export const roleService = {
  getAll: async () => getData("/roles"),
  create: async (payload) => sendData("POST", "/roles", payload), // { role_name }
  update: async (id, payload) => sendData("PUT", `/roles/${id}`, payload), // { role_name }
  delete: async (id) => sendData("DELETE", `/roles/${id}`),
};

// ============================================================
// LAND SERVICE — /api/lands (khusus admin)
// Backend memakai pagination dengan default 10 data dan tidak mengirim info
// jumlah halaman, jadi minta limit besar agar semua lahan terambil.
// Data: { land_id, farmer_name, district, coordinates: { latitude, longitude },
//         area_size, created_at, surveyor: { id, fullname, username },
//         evaluation: { suitability_class, limiting_factor, ph, soc, cec, sand, silt, clay } }
// ============================================================
const LAND_FETCH_LIMIT = 1000;

export const landService = {
  getAll: async () => getData(`/lands?limit=${LAND_FETCH_LIMIT}`),

  getById: async (id) => getData(`/lands/${id}`),

  // payload: { farmer_name, district, area_size } — koordinat & evaluasi tidak bisa diubah.
  // PUT membalas bentuk data yang berbeda (datar, tanpa surveyor), jadi ambil
  // ulang detailnya agar halaman selalu menerima bentuk yang sama dengan getAll().
  update: async (id, payload) => {
    await sendData("PUT", `/lands/${id}`, payload);
    return getData(`/lands/${id}`);
  },

  // Backend juga menghapus hasil evaluasi lahan ini
  delete: async (id) => sendData("DELETE", `/lands/${id}`),
};

// ============================================================
// Default export (opsional, untuk kemudahan import sekaligus)
// ============================================================
const apiServices = {
  userService,
  roleService,
  landService,
};

export default apiServices;
