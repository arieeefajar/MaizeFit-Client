import { useEffect, useMemo, useState } from "react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { landService } from "../../services/api";
import { useNotification } from "../../context/NotificationContext";
import {
  formatNumber,
  formatDate,
  formatCoordinates,
  suitabilityBadge,
  SUITABILITY,
  SUITABILITY_CLASSES,
} from "../../lib/format";
import { soilTexture } from "../../lib/soil";

// Riwayat penilaian = hasil evaluasi model ML yang tersimpan bersama setiap
// lahan (tabel land_evaluations). Evaluasi baru dibuat surveyor lewat aplikasi
// mobile; untuk menghapusnya, hapus lahannya di halaman Lahan.

// Parameter tanah dari SoilGrids yang dipakai model (satuan sesuai predict.py)
const SOIL_PARAMS = [
  { key: "ph", label: "pH H₂O", unit: "" },
  { key: "soc", label: "C-Organik", unit: "g/kg" },
  { key: "cec", label: "KTK (CEC)", unit: "cmol/kg" },
  { key: "sand", label: "Pasir", unit: "%" },
  { key: "silt", label: "Debu", unit: "%" },
  { key: "clay", label: "Liat", unit: "%" },
];

export function RiwayatPenilaian() {
  const { showToast } = useNotification();
  const [lands, setLands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [kelas, setKelas] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    landService
      .getAll()
      .then(setLands)
      .catch((err) =>
        showToast(err.message || "Gagal mengambil riwayat penilaian", "error"),
      )
      .finally(() => setLoading(false));
  }, [showToast]);

  // Hanya lahan yang sudah punya hasil evaluasi (backend sudah urut terbaru dulu)
  const evaluated = useMemo(
    () => lands.filter((l) => l.evaluation?.suitability_class),
    [lands],
  );

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase();
    return evaluated.filter(
      (l) =>
        (!kelas || l.evaluation.suitability_class === kelas) &&
        [l.farmer_name, l.district, l.surveyor?.fullname].some((field) =>
          (field || "").toLowerCase().includes(keyword),
        ),
    );
  }, [evaluated, search, kelas]);

  const selectedClass = selected?.evaluation?.suitability_class;
  const selectedTexture = selected
    ? soilTexture(
        selected.evaluation.sand,
        selected.evaluation.silt,
        selected.evaluation.clay,
      )
    : null;

  return (
    <div className="data-page">
      <div className="data-table-card">
        <div className="data-toolbar">
          <span className="data-toolbar-title">Riwayat Penilaian</span>
          <div className="data-toolbar-right">
            <select
              className="modal-select"
              style={{ width: 190 }}
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              aria-label="Filter kelas kesesuaian"
            >
              <option value="">Semua kelas</option>
              {SUITABILITY_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c} · {SUITABILITY[c].label}
                </option>
              ))}
            </select>
            <Input
              className="data-search"
              placeholder="Cari petani / kecamatan / surveyor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 56 }}>ID Lahan</th>
                <th>Petani</th>
                <th>Kecamatan</th>
                <th>Surveyor</th>
                <th style={{ width: 130 }}>Tanggal</th>
                <th>Kelas Kesesuaian</th>
                <th style={{ width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="data-empty">
                    Memuat data...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((l) => {
                  const cls = l.evaluation.suitability_class;
                  return (
                    <tr key={l.land_id}>
                      <td>{l.land_id}</td>
                      <td>
                        <strong>{l.farmer_name}</strong>
                      </td>
                      <td>{l.district || "-"}</td>
                      <td>{l.surveyor?.fullname || "-"}</td>
                      <td>{formatDate(l.created_at)}</td>
                      <td>
                        <span className={suitabilityBadge(cls)}>
                          {cls}
                          {SUITABILITY[cls] ? ` · ${SUITABILITY[cls].label}` : ""}
                        </span>
                      </td>
                      <td>
                        <div className="data-action">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelected(l)}
                          >
                            Detail
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="data-empty">
                    {evaluated.length === 0
                      ? "Belum ada riwayat penilaian. Penilaian dilakukan surveyor melalui aplikasi mobile."
                      : "Tidak ada riwayat yang cocok dengan pencarian."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail */}
      {selected && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Detail Penilaian Lahan #{selected.land_id}</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelected(null)}
              >
                ✕
              </button>
            </div>
            <div className="detail-riwayat">
              <div className="detail-item">
                <span>Petani / Kecamatan</span>
                <strong>
                  {selected.farmer_name} · {selected.district || "-"}
                </strong>
              </div>
              <div className="detail-item">
                <span>Luas · Koordinat</span>
                <strong>
                  {formatNumber(selected.area_size)} ha ·{" "}
                  {formatCoordinates(selected.coordinates)}
                </strong>
              </div>
              <div className="detail-item">
                <span>Surveyor · Tanggal</span>
                <strong>
                  {selected.surveyor?.fullname || "-"} ·{" "}
                  {formatDate(selected.created_at, true)} WIB
                </strong>
              </div>
              <div className="detail-item">
                <span>Kelas Kesesuaian</span>
                <strong>
                  <span className={suitabilityBadge(selectedClass)}>
                    {selectedClass}
                    {SUITABILITY[selectedClass]
                      ? ` · ${SUITABILITY[selectedClass].label}`
                      : ""}
                  </span>
                </strong>
              </div>
              <div className="detail-item">
                <span>Parameter Tanah (SoilGrids)</span>
                <strong style={{ fontWeight: 500 }}>
                  {SOIL_PARAMS.map((p) => (
                    <span key={p.key} style={{ display: "inline-block", marginRight: 14 }}>
                      {p.label}: <b>{formatNumber(selected.evaluation[p.key])}</b>
                      {p.unit && ` ${p.unit}`}
                    </span>
                  ))}
                </strong>
              </div>
              <div className="detail-item">
                <span>Tekstur Tanah (USDA)</span>
                <strong>{selectedTexture || "-"}</strong>
              </div>
              <div className="detail-item">
                <span>Faktor Pembatas</span>
                <strong style={{ fontWeight: 500 }}>
                  {selected.evaluation.limiting_factor || "-"}
                </strong>
              </div>
              <div className="detail-item">
                <span>Rekomendasi</span>
                <strong style={{ fontWeight: 500 }}>
                  {SUITABILITY[selectedClass]?.description || "-"}
                </strong>
              </div>
            </div>
            <div className="modal-actions">
              <Button onClick={() => setSelected(null)}>Tutup</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RiwayatPenilaian;
