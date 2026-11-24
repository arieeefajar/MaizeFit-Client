import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { isTokenValid } from "../services/api";

const AuthContext = createContext(null);

const API_BASE_URL = process.env.REACT_APP_API_URL || "";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const token = localStorage.getItem("maizefit_token");
      // Jika token tidak ada atau sudah expired saat startup, tolak sesi
      if (!isTokenValid(token)) {
        localStorage.removeItem("maizefit_token");
        localStorage.removeItem("maizefit_auth_user");
        return null;
      }

      const saved = localStorage.getItem("maizefit_auth_user");
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      const roleName =
        (typeof parsed?.role === "object" ? parsed.role?.name : parsed?.role) ||
        parsed?.role_name ||
        "User";
      return {
        ...parsed,
        role: roleName,
        name: parsed?.fullname || parsed?.name || parsed?.username || "User",
      };
    } catch {
      return null;
    }
  });

  const isAuthenticated = Boolean(user);

  /**
   * LOGOUT — hapus token dan state user
   */
  const logout = useCallback(() => {
    localStorage.removeItem("maizefit_token");
    localStorage.removeItem("maizefit_auth_user");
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
   * Response: { success, token, user: { id, name, email, role, ... } }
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
      const rawUser = payload.user || {};
      const token = payload.token || json.token;

      // Simpan token — dipakai otomatis oleh request() di api.js
      if (token) {
        localStorage.setItem("maizefit_token", token);
      }

      // Normalisasi role: objek { id, name } atau string langsung
      const roleName =
        (typeof rawUser.role === "object" ? rawUser.role?.name : rawUser.role) ||
        rawUser.role_name ||
        "User";

      // Normalisasi shape user
      const loggedUser = {
        id: rawUser.id,
        name: rawUser.fullname || rawUser.name || rawUser.nama || rawUser.username || email,
        username: rawUser.username || email,
        email: rawUser.email || email,
        role: roleName,
        role_id: rawUser.role_id,
      };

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
   * Sesuaikan payload setelah endpoint tersedia
   */
  const register = async (userData) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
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
