import { useEffect, useMemo, useState } from "react";
import { MapPinned } from "lucide-react";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import MapLahan from "../../components/MapLahan";
import { landService } from "../../services/api";
import { useNotification } from "../../context/NotificationContext";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { KECAMATAN_JEMBER } from "../../lib/kecamatan";
import {
  formatNumber,
  formatCoordinates,
  formatDate,
  toNumber,
  suitabilityBadge,
  SUITABILITY,
  SUITABILITY_CLASSES,
} from "../../lib/format";

// Lahan baru hanya bisa dibuat surveyor lewat aplikasi mobile (POST /lands/evaluate
// menjalankan model ML). Admin di web dapat melihat, mengedit info dasar, dan menghapus.

const EMPTY_FORM = { farmer_name: "", district: "", area_size: "" };

function validate(form) {
  const name = form.farmer_name.trim();
  if (!name) return "Nama petani wajib diisi.";
  if (name.length > 100) return "Nama petani maksimal 100 karakter.";
  if (!form.district) return "Kecamatan wajib dipilih.";
  const area = toNumber(form.area_size);
  if (area === null || area < 0) return "Luas lahan harus berupa angka 0 atau lebih.";
  if (area > 99999999) return "Luas lahan terlalu besar.";
  return "";
}

export function Lahan() {
  const { showToast } = useNotification();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [kelas, setKelas] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    landService
      .getAll()
      .then(setData)
      .catch((err) =>
        showToast(err.message || "Gagal mengambil data lahan", "error"),
      )
      .finally(() => setLoading(false));
  }, [showToast]);

  // useMemo: array yang sama dipakai peta, jadi peta hanya menyesuaikan
  // zoom saat data, pencarian, atau filter kelas berubah (bukan setiap render)
  const filtered = useMemo(() => {
    const keyword = search.toLowerCase();
    return data.filter(
      (l) =>
        (!kelas || l.evaluation?.suitability_class === kelas) &&
        [l.farmer_name, l.district, l.surveyor?.fullname].some((field) =>
          (field || "").toLowerCase().includes(keyword),
        ),
    );
  }, [data, search, kelas]);

  // Opsi kecamatan: daftar resmi + nilai lama jika tidak ada di daftar
  // (district berupa teks bebas di backend, bisa berasal dari aplikasi mobile)
  const kecamatanOptions = useMemo(() => {
    const current = editTarget?.district;
    return current && !KECAMATAN_JEMBER.includes(current)
      ? [current, ...KECAMATAN_JEMBER]
      : KECAMATAN_JEMBER;
  }, [editTarget]);

  const openEdit = (land) => {
    setEditTarget(land);
    setFormData({
      farmer_name: land.farmer_name || "",
      district: land.district || "",
      area_size: String(toNumber(land.area_size) ?? ""),
    });
  };
  const closeForm = () => {
    setEditTarget(null);
    setFormData(EMPTY_FORM);
  };

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const invalid = validate(formData);
    if (invalid) {
      showToast(invalid, "warning");
      return;
    }

    setSaving(true);
    try {
      const updated = await landService.update(editTarget.land_id, {
        farmer_name: formData.farmer_name.trim(),
        district: formData.district,
        area_size: toNumber(formData.area_size),
      });
      setData((prev) =>
        prev.map((l) => (l.land_id === editTarget.land_id ? updated : l)),
      );
      showToast("Data lahan berhasil diperbarui!", "success");
      closeForm();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan data lahan.", "error");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await landService.delete(deleteTarget.land_id);
      setData((prev) => prev.filter((l) => l.land_id !== deleteTarget.land_id));
      showToast(
        `Lahan milik "${deleteTarget.farmer_name}" berhasil dihapus!`,
        "success",
      );
    } catch (err) {
      showToast(err.message || "Gagal menghapus lahan.", "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="data-page">
      <div className="data-table-card">
        <div className="data-toolbar">
          <span className="data-toolbar-title">Data Lahan</span>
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
                <th style={{ width: 48 }}>ID</th>
                <th>Petani</th>
                <th>Kecamatan</th>
                <th>Luas (ha)</th>
                <th>Koordinat</th>
                <th>Surveyor</th>
                <th>Kelas</th>
                <th>Tgl. Survei</th>
                <th style={{ width: 140 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="data-empty">
                    Memuat data...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((l) => (
                  <tr key={l.land_id}>
                    <td>{l.land_id}</td>
                    <td>
                      <strong>{l.farmer_name}</strong>
                    </td>
                    <td>{l.district || "-"}</td>
                    <td>{formatNumber(l.area_size)}</td>
                    <td style={{ whiteSpace: "nowrap", fontSize: 13 }}>
                      {formatCoordinates(l.coordinates)}
                    </td>
                    <td>{l.surveyor?.fullname || "-"}</td>
                    <td>
                      <span
                        className={suitabilityBadge(l.evaluation?.suitability_class)}
                        title={l.evaluation?.limiting_factor || ""}
                      >
                        {l.evaluation?.suitability_class || "—"}
                      </span>
                    </td>
                    <td>{formatDate(l.created_at)}</td>
                    <td>
                      <div className="data-action">
                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => openEdit(l)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(l)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="data-empty">
                    {data.length === 0
                      ? "Belum ada data lahan. Lahan ditambahkan surveyor melalui aplikasi mobile."
                      : "Tidak ada lahan yang cocok dengan pencarian."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Peta — mengikuti pencarian & filter di tabel */}
      <section className="map-placeholder" style={{ marginTop: 20 }}>
        <div className="map-header">
          <div className="map-title">
            <MapPinned size={18} strokeWidth={2} />
            <h3>Peta Lahan ({filtered.length})</h3>
          </div>
        </div>
        <div className="map-container">
          <MapLahan lands={filtered} />
        </div>
      </section>

      {editTarget && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Edit Lahan #{editTarget.land_id}</h3>
              <button type="button" className="modal-close" onClick={closeForm}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} noValidate>
              <div className="modal-field">
                <label>Nama Petani</label>
                <Input
                  name="farmer_name"
                  placeholder="Nama pemilik lahan"
                  value={formData.farmer_name}
                  onChange={handleChange}
                />
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                }}
              >
                <div className="modal-field">
                  <label>Kecamatan</label>
                  <select
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    className="modal-select"
                  >
                    <option value="">Pilih kecamatan</option>
                    {kecamatanOptions.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="modal-field">
                  <label>Luas (ha)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    name="area_size"
                    placeholder="1.5"
                    value={formData.area_size}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <p
                style={{
                  fontSize: 12,
                  color: "var(--text-secondary)",
                  margin: "4px 0 0",
                }}
              >
                Koordinat ({formatCoordinates(editTarget.coordinates)}) dan hasil
                evaluasi tidak dapat diubah dari sini.
              </p>
              <div className="modal-actions">
                <Button type="button" variant="outline" onClick={closeForm}>
                  Batal
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Menyimpan..." : "Simpan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Lahan"
        message={`Hapus lahan milik "${deleteTarget?.farmer_name}" (${deleteTarget?.district})? Hasil evaluasi lahan ini juga akan terhapus. Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Hapus"
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default Lahan;
