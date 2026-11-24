
import { useState } from "react";
import {
  Leaf,
  BarChart3,
  MapPin,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  LogIn,
  Check,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { supabase } from "../lib/supabase";

function Login({ onLogin }) {
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [rememberMe, setRememberMe] = useState(
    () => !!localStorage.getItem("maizefit_remembered_username")
  );

  const [rememberedUsername] = useState(
    () => localStorage.getItem("maizefit_remembered_username") || ""
  );

  const handleSubmit = (e) => {
    e.preventDefault();

    const username = e.target.username.value;
    const password = e.target.password.value;

    const berhasil = onLogin(username, password);

    if (!berhasil) {
      setError("Username atau password salah!");
    } else {
      setError("");

      if (rememberMe) {
        localStorage.setItem("maizefit_remembered_username", username);
      } else {
        localStorage.removeItem("maizefit_remembered_username");
      }
    }
  };

  const handleForgotPassword = async () => {
  const email = window.prompt(
    "Masukkan alamat email yang terdaftar di MaizeFit:"
  );

  if (!email || !email.trim()) {
    return;
  }

  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim(),
    {
      redirectTo: `${window.location.origin}/reset-password`,
    }
  );

  if (error) {
    window.alert(
      "Gagal mengirim email reset password: " + error.message
    );
    return;
  }

  window.alert(
    "Permintaan reset password berhasil dikirim. Silakan periksa email kamu."
  );
};

  return (
    <div className="login-page">
      <div className="login-page-decoration login-decoration-top" />
      <div className="login-page-decoration login-decoration-bottom" />

      <div className="login-card">
        {/* PANEL KIRI */}
        <section className="login-info">
          <div className="login-top-shape" />

          <div className="login-brand">
            <img
              src="/assets/logo.png"
              alt="Logo MaizeFit"
              className="login-logo-image"
            />
            <span>MaizeFit</span>
          </div>

          <div className="login-info-content">
            <h1>
              Pertanian Cerdas,
              <br />
              Hasil Maksimal
            </h1>

            <p>
              Kelola lahan, pantau data, dan tingkatkan
              produktivitas pertanian dengan teknologi
              berbasis data.
            </p>

            <div className="login-features">
              <div className="login-feature">
                <div className="feature-icon">
                  <Leaf size={22} />
                </div>
                <div>
                  <strong>Data Akurat</strong>
                  <span>
                    Informasi pertanian real-time
                    <br />
                    dan terpercaya
                  </span>
                </div>
              </div>

              <div className="login-feature">
                <div className="feature-icon">
                  <BarChart3 size={22} />
                </div>
                <div>
                  <strong>Meningkatkan Produktivitas</strong>
                  <span>
                    Rekomendasi berbasis data
                    <br />
                    untuk hasil panen yang lebih baik
                  </span>
                </div>
              </div>

              <div className="login-feature">
                <div className="feature-icon">
                  <MapPin size={22} />
                </div>
                <div>
                  <strong>Mudah Digunakan</strong>
                  <span>
                    Akses cepat dari mana saja
                    <br />
                    dan kapan saja
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="login-bottom-decoration">
            <img
              src="/assets/footer.png"
              alt=""
              className="login-footer-image"
            />
          </div>
        </section>

        {/* PANEL KANAN */}
        <section className="login-form-panel">
          <div className="login-form-container">
            <div className="login-form-logo">
              <img
                src="/assets/logo.png"
                alt="Logo MaizeFit"
                className="login-logo-image"
              />
              <span>MaizeFit</span>
            </div>

            <div className="login-form-header">
              <h2>Selamat Datang Kembali</h2>
              <p>
                Masuk ke akun Anda untuk melanjutkan
                <br />
                ke sistem MaizeFit.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              {/* USERNAME */}
              <div className="form-group">
                <label>Email atau Username</label>

                <div className="input-wrapper">
                  <UserRound
                    className="input-icon-svg"
                    size={20}
                  />

                  <input
                    name="username"
                    type="text"
                    placeholder="Masukkan email atau username"
                    autoComplete="username"
                    defaultValue={rememberedUsername}
                    required
                    onChange={() => setError("")}
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="form-group">
                <label>Password</label>

                <div className="input-wrapper">
                  <LockKeyhole
                    className="input-icon-svg"
                    size={20}
                  />

                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Masukkan password"
                    autoComplete="current-password"
                    required
                    onChange={() => setError("")}
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword((prev) => !prev)
                    }
                    aria-label={
                      showPassword
                        ? "Sembunyikan password"
                        : "Lihat password"
                    }
                    title={
                      showPassword
                        ? "Sembunyikan password"
                        : "Lihat password"
                    }
                  >
                    {showPassword ? (
                      <Eye size={19} />
                    ) : (
                      <EyeOff size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* INGAT SAYA DAN LUPA PASSWORD */}
              <div className="login-options">
                <label className="remember-me">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) =>
                      setRememberMe(e.target.checked)
                    }
                  />

                  <span className="custom-check">
                    {rememberMe && <Check size={13} />}
                  </span>

                  <span>Ingat saya</span>
                </label>

                <button
                  type="button"
                  className="forgot-password"
                  onClick={handleForgotPassword}
                >
                  Lupa password?
                </button>
              </div>

              {/* PESAN ERROR */}
              {error && (
                <div className="login-error">
                  {error}
                </div>
              )}

              {/* TOMBOL MASUK */}
              <Button
                type="submit"
                className="login-submit"
              >
                <LogIn size={19} />
                <span>Masuk</span>
              </Button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Login;
