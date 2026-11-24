
import { useEffect, useState } from "react";
import User from "./User";
import Role from "./Role";
import Kecamatan from "./kecamatan";
import Lahan from "./Lahan";
import RiwayatPenilaian from "./RiwayatPenilaian";

import {
  LayoutDashboard,
  Users,
  Map,
  MapPin,
  SlidersHorizontal,
  ClipboardList,
  LogOut,
  Menu,
  Bell,
  ChevronDown,
} from "lucide-react";

import { Line } from "react-chartjs-2";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

import MapLahan from "../components/MapLahan";

import {
  getDashboardStats,
  getPrediksiData,
} from "../services/dashboardService";

import "../styles/AdminDashboard.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);

function AdminDashboard({ onLogout }) {
  const [stats, setStats] = useState({
    totalPengguna: 0,
    totalLahan: 0,
    totalKecamatan: 0,
    totalParameter: 0,
    totalAturan: 0,
    totalPenilaian: 0,
  });

  const [prediksi, setPrediksi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Menu aktif
  const [activeMenu, setActiveMenu] = useState("Dashboard");

  // Navigasi
  const handleMenuClick = (menu) => {
    setActiveMenu(menu);
    setSidebarOpen(false);
  };

  // Memuat data dashboard
  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [statData, prediksiData] = await Promise.all([
          getDashboardStats(),
          getPrediksiData(),
        ]);

        if (!active) return;

        setStats(statData);
        setPrediksi(prediksiData);
      } catch (err) {
        if (active) {
          setError(err.message || "Gagal memuat dashboard.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  // Mengelompokkan data penilaian berdasarkan tanggal
  const kelompokTanggal = {};

  prediksi.forEach((item) => {
    const skor = Number(item.skor_kelayakan);

    if (!Number.isFinite(skor)) return;

    const tanggal = item.tanggal
      ? String(item.tanggal).slice(0, 10)
      : "Tanpa tanggal";

    if (!kelompokTanggal[tanggal]) {
      kelompokTanggal[tanggal] = {
        total: 0,
        jumlah: 0,
      };
    }

    kelompokTanggal[tanggal].total += skor;
    kelompokTanggal[tanggal].jumlah += 1;
  });

  const tanggalGrafik = Object.keys(kelompokTanggal).sort();

  const grafikPenilaian = {
    labels: tanggalGrafik,
    datasets: [
      {
        label: "Rata-rata Skor Kelayakan",
        data: tanggalGrafik.map((tanggal) => {
          const item = kelompokTanggal[tanggal];

          return Number(
            (item.total / item.jumlah).toFixed(2)
          );
        }),
        borderColor: "#269653",
        backgroundColor: "rgba(38, 150, 83, 0.12)",
        fill: true,
        tension: 0.3,
      },
    ],
  };

  const rataRata = prediksi
    .map((item) => Number(item.skor_kelayakan))
    .filter(Number.isFinite);

  const rataRataSkor = rataRata.length
    ? (
        rataRata.reduce((total, nilai) => total + nilai, 0) /
        rataRata.length
      ).toFixed(2)
    : "—";

  const aktivitasTerbaru = [...prediksi]
    .sort(
      (a, b) =>
        new Date(b.tanggal || 0) -
        new Date(a.tanggal || 0)
    )
    .slice(0, 5);

  const opsiGrafik = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
      },
    },
  };

  // Kartu statistik
  const kartu = [
    {
      judul: "Jumlah Pengguna",
      nilai: stats.totalPengguna,
      icon: Users,
    },
    {
      judul: "Jumlah Lahan",
      nilai: stats.totalLahan,
      icon: Map,
    },
    {
      judul: "Jumlah Kecamatan",
      nilai: stats.totalKecamatan,
      icon: MapPin,
    },
    {
      judul: "Jumlah Indikator",
      nilai: stats.totalParameter,
      icon: SlidersHorizontal,
    },
    {
      judul: "Jumlah Aturan",
      nilai: stats.totalAturan,
      icon: ClipboardList,
    },
  ];

  // Menu sidebar
  const menuMaster = [
    {
      nama: "Pengguna",
      icon: Users,
    },
    {
      nama: "Peran",
      icon: SlidersHorizontal,
    },
    {
      nama: "Kecamatan",
      icon: MapPin,
    },
    {
      nama: "Lahan",
      icon: Map,
    },
    {
      nama: "Riwayat Penilaian",
      icon: ClipboardList,
    },
  ];

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}
      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "mobile-open" : ""
        }`}
      >
        <div className="sidebar-logo">
          <div className="sidebar-logo-mark">M</div>

          <span>MaizeFit</span>

          <button
            className="mobile-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu"
          >
            ×
          </button>
        </div>

        <div className="sidebar-section-label">
          MENU UTAMA
        </div>

        <nav className="sidebar-menu">

          {/* DASHBOARD */}
          <button
            className={`sidebar-item ${
              activeMenu === "Dashboard" ? "active" : ""
            }`}
            onClick={() => handleMenuClick("Dashboard")}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </button>

          <div className="sidebar-section-label">
            MASTER DATA
          </div>

          {/* MENU MASTER DATA */}
          {menuMaster.map((menu) => {
            const Icon = menu.icon;

            return (
              <button
                key={menu.nama}
                className={`sidebar-item ${
                  activeMenu === menu.nama ? "active" : ""
                }`}
                onClick={() => handleMenuClick(menu.nama)}
              >
                <Icon size={19} />
                <span>{menu.nama}</span>
              </button>
            );
          })}

        </nav>

        {/* ILUSTRASI PETANI JAGUNG */}
        <div className="sidebar-farm-scene" aria-hidden="true">
          <div className="farm-sun">☀️</div>
          <div className="farm-cloud">☁️</div>

          <div className="farm-corn corn-left">🌽</div>
          <div className="farm-corn corn-right">🌱</div>

          <div className="farm-ground"></div>

       
<div className="farmer-character">
  <img
    src="/petani-jagung.png"
    alt="Petani MaizeFit"
    className="farmer-image"
  />
</div>


          <div className="farm-caption">
            <span>🌽</span>
            <div>
              <strong>MaizeFit</strong>
              <small>Bersama Petani, Menuju Pertanian Modern</small>
            </div>
          </div>
        </div>

        {/* LOGOUT */}
        <button
          className="sidebar-logout"
          onClick={onLogout}
        >
          <LogOut size={18} />
          <span>Keluar</span>
        </button>

      </aside>

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup sidebar"
        />
      )}

      {/* KONTEN UTAMA */}
      <main className="admin-content">

        {/* HEADER */}
        <header className="admin-header">

          <div className="admin-header-left">

            <button
              className="header-menu-button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Buka menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <h1>
                {activeMenu === "Dashboard"
                  ? "Dashboard Admin"
                  : activeMenu}
              </h1>

              <p>Selamat datang di MaizeFit</p>
            </div>

          </div>

          <div className="admin-header-right">

            <button
              className="notification-button"
              aria-label="Notifikasi"
            >
              <Bell size={20} />
            </button>

            <div className="admin-profile-wrapper">

              <button
                className="admin-profile"
                onClick={() => setProfileOpen(!profileOpen)}
              >
                <div className="profile-icon">A</div>

                <div className="profile-info">
                  <strong>Administrator</strong>
                  <span>Admin</span>
                </div>

                <ChevronDown size={16} />
              </button>

              {profileOpen && (
                <div className="admin-profile-dropdown">
                  <button onClick={onLogout}>
                    <LogOut size={16} />
                    Keluar
                  </button>
                </div>
              )}

            </div>

          </div>

        </header>

        {/* HALAMAN */}
        <div className="dashboard-page">

          {/* =================================
              HALAMAN DASHBOARD
          ================================= */}
          {activeMenu === "Dashboard" ? (

            <>
              <section className="dashboard-welcome">
                <div>
                  <h2>Dashboard MaizeFit</h2>

                  <p>
                    Ringkasan informasi dan pemantauan
                    lahan pertanian.
                  </p>
                </div>
              </section>

              {loading ? (

                <div className="dashboard-status">
                  Memuat data dashboard...
                </div>

              ) : error ? (

                <div
                  className="analytics-error"
                  role="alert"
                >
                  Gagal memuat data: {error}

                  <button
                    onClick={() => window.location.reload()}
                  >
                    Muat ulang
                  </button>
                </div>

              ) : (

                <>
                  {/* KARTU STATISTIK */}
                  <section className="dashboard-grid">

                    {kartu.map((item) => {
                      const Icon = item.icon;

                      return (
                        <article
                          className="dashboard-card"
                          key={item.judul}
                        >
                          <div className="dashboard-card-content">

                            <div>
                              <p className="dashboard-card-title">
                                {item.judul}
                              </p>

                              <strong className="dashboard-number">
                                {item.nilai}
                              </strong>
                            </div>

                            <div className="dashboard-card-icon">
                              <Icon size={25} />
                            </div>

                          </div>
                        </article>
                      );
                    })}

                  </section>

                  {/* PETA LAHAN */}
                  <section className="map-panel">

                    <div className="map-header">
                      <div>
                        <h3>Peta Lahan MaizeFit</h3>

                        <p>
                          Lokasi lahan berdasarkan koordinat
                          Supabase
                        </p>
                      </div>

                      <span>
                        {stats.totalLahan} lahan terdaftar
                      </span>
                    </div>

                    <MapLahan />

                  </section>

                  {/* ANALISIS PENILAIAN */}
                  <section className="dashboard-analytics">

                    <article className="analytics-panel">

                      <h3>Tren Skor Penilaian</h3>

                      <p>
                        Rata-rata skor berdasarkan tanggal
                        prediksi.
                      </p>

                      <p>
                        Rata-rata keseluruhan:{" "}
                        <strong>{rataRataSkor}</strong>
                      </p>

                      <div className="analytics-chart">

                        {tanggalGrafik.length > 0 ? (

                          <Line
                            data={grafikPenilaian}
                            options={opsiGrafik}
                          />

                        ) : (

                          <p>
                            Belum ada data skor penilaian.
                          </p>

                        )}

                      </div>

                    </article>

                    <article className="analytics-panel">

                      <h3>Aktivitas Penilaian Terbaru</h3>

                      {aktivitasTerbaru.length ? (

                        <ul className="recent-activity">

                          {aktivitasTerbaru.map((item) => (
                            <li key={item.id}>

                              <strong>
                                Penilaian #{item.id}
                              </strong>

                              <span>
                                Skor:{" "}
                                {item.skor_kelayakan ??
                                  "Belum tersedia"}
                              </span>

                              <small>
                                {item.tanggal || "Tanpa tanggal"}
                              </small>

                            </li>
                          ))}

                        </ul>

                      ) : (

                        <p>
                          Belum ada riwayat penilaian.
                        </p>

                      )}

                    </article>

                  </section>

                </>

              )}

            </>

          

) : activeMenu === "Pengguna" ? (

  <User />

) : activeMenu === "Peran" ? (

  <Role />

) : activeMenu === "Kecamatan" ? (

  <Kecamatan />

) : activeMenu === "Lahan" ? (

  <Lahan />

) : activeMenu === "Riwayat Penilaian" ? (

  <RiwayatPenilaian />

) : (

  <section className="dashboard-welcome">
    <div>
      <h2>Halaman {activeMenu}</h2>
      <p>
        Kelola data {activeMenu.toLowerCase()} MaizeFit.
      </p>
    </div>
  </section>

)}



        </div>

      </main>

    </div>
  );
}

export default AdminDashboard;
