import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { StatCard } from "../../components/ui/stat-card";
import MapLahan from "../../components/MapLahan";
import { userService, landService } from "../../services/api";
import { SUITABILITY } from "../../lib/format";

import {
  Users,
  Wheat,
  BadgeCheck,
  CircleAlert,
  TriangleAlert,
  MapPinned,
  ChevronRight,
} from "lucide-react";

// count(lands) menghitung nilai kartu dari daftar lahan
const STAT_DEFINITIONS = [
  { key: "surveyor", title: "Jumlah Surveyor", icon: Users, type: "green" },
  {
    key: "lahan",
    title: "Jumlah Lahan",
    icon: Wheat,
    type: "yellow",
    count: (lands) => lands.length,
  },
  {
    key: "S1",
    title: `Lahan S1 · ${SUITABILITY.S1.label}`,
    icon: BadgeCheck,
    type: "green",
    count: (lands) => countClass(lands, "S1"),
  },
  {
    key: "S2",
    title: `Lahan S2 · ${SUITABILITY.S2.label}`,
    icon: CircleAlert,
    type: "yellow",
    count: (lands) => countClass(lands, "S2"),
  },
  {
    key: "S3",
    title: `Lahan S3 · ${SUITABILITY.S3.label}`,
    icon: TriangleAlert,
    type: "yellow",
    count: (lands) => countClass(lands, "S3"),
  },
];

function countClass(lands, cls) {
  return lands.filter((l) => l.evaluation?.suitability_class === cls).length;
}

export function Dashboard() {
  const navigate = useNavigate();

  const [counts, setCounts] = useState({});
  const [lands, setLands] = useState([]);

  useEffect(() => {
    // Ambil data paralel; allSettled: satu request gagal tidak
    // menggagalkan kartu lain — kartu itu tampil "?"
    Promise.allSettled([userService.getAll(), landService.getAll()]).then(
      ([users, landsResult]) => {
        const next = {
          surveyor:
            users.status === "fulfilled" ? String(users.value.length) : "?",
        };
        for (const stat of STAT_DEFINITIONS) {
          if (!stat.count) continue;
          next[stat.key] =
            landsResult.status === "fulfilled"
              ? String(stat.count(landsResult.value))
              : "?";
        }
        setCounts(next);
        if (landsResult.status === "fulfilled") setLands(landsResult.value);
      },
    );
  }, []);

  return (
    <>
      {/* STAT CARDS */}
      <section className="dashboard-grid">
        {STAT_DEFINITIONS.map((stat) => (
          <StatCard
            key={stat.key}
            title={stat.title}
            value={counts[stat.key] ?? "—"}
            icon={stat.icon}
            type={stat.type}
          />
        ))}
      </section>

      {/* MAP */}
      <section className="map-placeholder">
        <div className="map-header">
          <div className="map-title">
            <MapPinned size={18} strokeWidth={2} />
            <h3>Peta Lahan MaizeFit</h3>
          </div>

          <button
            className="map-see-all"
            type="button"
            onClick={() => navigate("/admin/lahan")}
          >
            <MapPinned size={14} />
            <span>Lihat Lahan</span>
            <ChevronRight size={14} />
          </button>
        </div>

        <div className="map-container">
          <MapLahan lands={lands} />
        </div>
      </section>
    </>
  );
}

export default Dashboard;
