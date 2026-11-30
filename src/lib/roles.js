/**
 * Helper role pengguna — mengikuti tabel `roles` di backend MaizeFit-Server
 * (branch develop): 1 = admin, 2 = surveyor.
 *
 * Catatan: ini hanya untuk tampilan. Pembatasan akses sebenarnya tetap
 * dilakukan backend (authenticate / authorizeRole).
 */

export const ADMIN_ROLE_ID = 1;
export const SURVEYOR_ROLE_ID = 2;

// Nama tampilan untuk role bawaan; role lain memakai role_name dari backend
const ROLE_LABELS = {
  [ADMIN_ROLE_ID]: "Administrator",
  [SURVEYOR_ROLE_ID]: "Surveyor",
};

/**
 * @param {{ role_id?: number|string } | null | undefined} user objek user dari useAuth()
 * @returns {boolean} true jika user ber-role admin
 */
export function isAdmin(user) {
  return Number(user?.role_id) === ADMIN_ROLE_ID;
}

/**
 * Label role yang ramah dibaca, mis. 1 → "Administrator".
 * @param {number|string} roleId
 * @param {string} [roleName] role_name dari backend (fallback)
 */
export function roleLabel(roleId, roleName) {
  return ROLE_LABELS[Number(roleId)] || roleName || "Pengguna";
}
