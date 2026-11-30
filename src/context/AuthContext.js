import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { isTokenValid } from "../services/api";
import { isAdmin, roleLabel, SURVEYOR_ROLE_ID } from "../lib/roles";

const AuthContext = createContext(null);

const API_BASE_URL = process.env.REACT_APP_API_URL || "";

// Web MaizeFit khusus admin; surveyor memakai aplikasi mobile.
const NON_ADMIN_MESSAGE =
  "Akun Anda bukan admin. Web MaizeFit khusus admin — silakan gunakan aplikasi mobile MaizeFit.";

/**
 * Normalisasi user dari backend ke bentuk yang dipakai UI:
 * { id, name, username, email, role_id, role (label tampilan) }
 */
function normalizeUser(raw, fallbackEmail = "") {
  const roleName =
    (typeof raw?.role === "object" ? raw.role?.name : raw?.role) ||
    raw?.role_name;
  return {
    id: raw?.id,
    name:
      raw?.fullname || raw?.name || raw?.username || fallbackEmail || "User",
    username: raw?.username || fallbackEmail,
    email: raw?.email || fallbackEmail,
    role_id: raw?.role_id,
    role: roleLabel(raw?.role_id, roleName),
  };
}

function clearStoredSession() {
  localStorage.removeItem("maizefit_token");
  localStorage.removeItem("maizefit_auth_user");
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const token = localStorage.getItem("maizefit_token");
      // Jika token tidak ada atau sudah expired saat startup, tolak sesi
      if (!isTokenValid(token)) {
        clearStoredSession();
        return null;
      }

      const saved = localStorage.getItem("maizefit_auth_user");
      if (!saved) return null;
      const parsed = normalizeUser(JSON.parse(saved));
      // Sesi lama milik non-admin (mis. dari versi sebelumnya) tidak dipakai
      if (!isAdmin(parsed)) {
        clearStoredSession();
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const isAuthenticated = Boolean(user);

  /**
   * LOGOUT — hapus token dan state user.
   * Backend (POST /auth/logout) tidak menyimpan sesi, jadi cukup di sisi client.
   */
  const logout = useCallback(() => {
    clearStoredSession();
    setUser(null);
  }, []);

  // Sinkronisasi profil user ke localStorage (tanpa password/token)
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem("maizefit_auth_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("maizefit_auth_user");
      }
    } catch {
      // localStorage tidak tersedia
    }
  }, [user]);

  // Listener event auth expired dari API request interceptor
  useEffect(() => {
    const handleAuthExpired = () => {
      logout();
    };

    window.addEventListener("maizefit_auth_expired", handleAuthExpired);
    return () => {
      window.removeEventListener("maizefit_auth_expired", handleAuthExpired);
    };
  }, [logout]);

  /**
   * LOGIN — POST /auth/login
   * Payload : { email, password }
   * Response: { success, message, data: { token, user: { id, fullname, username,
   *             email, role_id, role: { id, name } } } }
   */
  const login = async (email, password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json();

      if (!res.ok || json.success === false) {
        return {
          success: false,
          message: json.message || "Email atau password salah.",
        };
      }

      // BE mengembalikan payload di dalam `json.data` atau langsung di `json`
      const payload = json.data || json;
      const loggedUser = normalizeUser(payload.user || {}, email);
      const token = payload.token || json.token;

      // Web khusus admin: jangan simpan sesi untuk role lain
      if (!isAdmin(loggedUser)) {
        return { success: false, message: NON_ADMIN_MESSAGE };
      }

      // Simpan token — dipakai otomatis oleh request() di api.js
      if (token) {
        localStorage.setItem("maizefit_token", token);
      }

      setUser(loggedUser);
      return { success: true };
    } catch {
      return {
        success: false,
        message:
          "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
      };
    }
  };

  /**
   * REGISTER — POST /auth/register
   * Payload : { fullname, username, email, password, role_id }
   * Pendaftaran lewat web selalu sebagai surveyor (role_id 2); akunnya
   * dipakai di aplikasi mobile. Admin tidak bisa didaftarkan dari sini.
   */
  const register = async ({ fullname, username, email, password }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullname,
          username,
          email,
          password,
          role_id: SURVEYOR_ROLE_ID,
        }),
      });

      const json = await res.json();

      if (!res.ok || json.success === false) {
        return {
          success: false,
          message: json.message || "Pendaftaran gagal.",
        };
      }

      return { success: true };
    } catch {
      return {
        success: false,
        message: "Tidak dapat terhubung ke server.",
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }
  return context;
};

export default AuthContext;
