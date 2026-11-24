
import { useEffect, useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { supabase } from "../lib/supabase";

function RiwayatPenilaian() {
  const [dataRiwayat, setDataRiwayat] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedData, setSelectedData] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    id_lahan: "",
    tanggal: "",
    skor_kelayakan: "",
    probabilitas: "",
  });

  // =================================
  // GET DATA DARI SUPABASE
  // =================================
  const fetchRiwayat = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("Prediksi")
        .select(`
          id,
          id_lahan,
          tanggal,
          skor_kelayakan,
          probabilitas,
          Lahan (
            nama
          )
        `)
        .order("tanggal", { ascending: false })
        .order("id", { ascending: false });

      if (error) throw error;

      const hasilMapping = (data || []).map((item) => {
        // Relasi Lahan bisa berbentuk object atau array
        const relasiLahan = Array.isArray(item.Lahan)
          ? item.Lahan[0]
          : item.Lahan;

        return {
          id: item.id,
          id_lahan: item.id_lahan,
          lahan:
            relasiLahan?.nama ||
            `Lahan ID ${item.id_lahan}`,
          tanggal: item.tanggal,
          skor_kelayakan: item.skor_kelayakan,
          probabilitas: item.probabilitas,
        };
      });

      setDataRiwayat(hasilMapping);
    } catch (error) {
      console.error("Gagal mengambil riwayat:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRiwayat();
  }, []);

  // =================================
  // FORMAT TANGGAL
  // =================================
  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    const [tahun, bulan, hari] = tanggal.split("-");

    return `${hari}-${bulan}-${tahun}`;
  };

  // =================================
  // FORMAT PROBABILITAS
  // =================================
  const formatProbabilitas = (nilai) => {
    const angka = Number(nilai);

    if (Number.isNaN(angka)) return "-";

    const persen = angka <= 1 ? angka * 100 : angka;

    return `${persen.toFixed(0)}%`;
  };

  // =================================
  // SEARCH
  // =================================
  const dataFiltered = dataRiwayat.filter((item) => {
    const keyword = search.toLowerCase();

    return (
      item.lahan.toLowerCase().includes(keyword) ||
      String(item.id_lahan).includes(keyword) ||
      String(item.id).includes(keyword)
    );
  });

  // =================================
  // INPUT FORM
  // =================================
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // =================================
  // BUKA FORM TAMBAH
  // =================================
  const handleTambah = () => {
    setFormData({
      id_lahan: "",
      tanggal: new Date().toISOString().slice(0, 10),
      skor_kelayakan: "",
      probabilitas: "",
    });

    setShowForm(true);
  };

  // =================================
  // INSERT KE SUPABASE
  // =================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.id_lahan ||
      !formData.tanggal ||
      formData.skor_kelayakan === "" ||
      formData.probabilitas === ""
    ) {
      alert("Semua data wajib diisi.");
      return;
    }

    const skor = Number(formData.skor_kelayakan);
    const probabilitas = Number(formData.probabilitas);

    if (
      !Number.isFinite(skor) ||
      !Number.isFinite(probabilitas) ||
      skor < 0 ||
      probabilitas < 0
    ) {
      alert("Skor dan probabilitas harus berupa angka yang valid.");
      return;
    }

    const dataBaru = {
      id_lahan: Number(formData.id_lahan),
      tanggal: formData.tanggal,
      skor_kelayakan: skor,
      probabilitas: String(probabilitas),
    };

    setSaving(true);

    try {
      const { error } = await supabase
        .from("Prediksi")
        .insert([dataBaru]);

      if (error) throw error;

      alert("Riwayat penilaian berhasil ditambahkan!");

      setShowForm(false);

      await fetchRiwayat();
    } catch (error) {
      console.error("Gagal menambahkan riwayat:", error);
      alert(`Gagal menambahkan riwayat: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  // =================================
  // DETAIL
  // =================================
  const handleDetail = (riwayat) => {
    setSelectedData(riwayat);
  };

  const handleCloseDetail = () => {
    setSelectedData(null);
  };

  // =================================
  // TAMPILAN
  // =================================
  return (
    <div className="data-page">

      {/* HEADER */}
      <div className="data-page-header">
        <div>
          <h1>RIWAYAT PENILAIAN</h1>
          <p>
            Riwayat hasil penilaian kelayakan lahan MaizeFit
          </p>
        </div>
      </div>

      {/* TABLE CARD */}
      <div className="data-table-card">

        <div className="data-table-header">
          <h2>Data Riwayat Penilaian</h2>
        </div>

        {/* TOOLBAR */}
        <div className="data-toolbar">

          <Button onClick={handleTambah}>
            ＋ Tambah Riwayat
          </Button>

          <Input
            type="text"
            className="data-search"
            placeholder="Search lahan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

        </div>

        {/* TABLE */}
        <div className="data-table-wrapper">

          <table className="data-table">

            <thead>
              <tr>
                <th>No</th>
                <th>Lahan</th>
                <th>Tanggal</th>
                <th>Skor Kelayakan</th>
                <th>Probabilitas</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", padding: "30px" }}>
                    Memuat data riwayat...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", padding: "30px", color: "red" }}>
                    Gagal mengambil data: {error}
                  </td>
                </tr>
              ) : dataFiltered.length > 0 ? (

                dataFiltered.map((riwayat, index) => (
                  <tr key={riwayat.id}>

                    <td>{index + 1}</td>

                    <td>{riwayat.lahan}</td>

                    <td>{formatTanggal(riwayat.tanggal)}</td>

                    <td>
                      {Number(riwayat.skor_kelayakan).toFixed(0)}
                    </td>

                    <td>
                      {formatProbabilitas(riwayat.probabilitas)}
                    </td>

                    <td>
                      <div className="data-action">
                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => handleDetail(riwayat)}
                        >
                          Detail
                        </Button>
                      </div>
                    </td>

                  </tr>
                ))

              ) : (

                <tr>
                  <td
                    colSpan="6"
                    style={{ textAlign: "center", padding: "30px" }}
                  >
                    Data riwayat tidak ditemukan.
                  </td>
                </tr>

              )}

            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TAMBAH */}
      {showForm && (
        <div className="user-modal-overlay">
          <div className="user-modal">

            <div className="user-modal-header">
              <h2>Tambah Riwayat</h2>

              <button
                type="button"
                className="user-modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="user-form-group">
                <label>ID Lahan</label>
                <Input
                  type="number"
                  name="id_lahan"
                  min="1"
                  value={formData.id_lahan}
                  onChange={handleChange}
                  placeholder="Contoh: 1"
                  required
                />
              </div>

              <div className="user-form-group">
                <label>Tanggal Penilaian</label>
                <Input
                  type="date"
                  name="tanggal"
                  value={formData.tanggal}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="user-form-group">
                <label>Skor Kelayakan</label>
                <Input
                  type="number"
                  name="skor_kelayakan"
                  min="0"
                  step="any"
                  value={formData.skor_kelayakan}
                  onChange={handleChange}
                  placeholder="Contoh: 82"
                  required
                />
              </div>

              <div className="user-form-group">
                <label>Probabilitas</label>
                <Input
                  type="number"
                  name="probabilitas"
                  min="0"
                  step="any"
                  value={formData.probabilitas}
                  onChange={handleChange}
                  placeholder="Contoh: 0.76"
                  required
                />
              </div>

              <div className="user-form-actions">

                <button
                  type="button"
                  className="user-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="user-save-button"
                  disabled={saving}
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL */}
      {selectedData && (
        <div className="user-modal-overlay">
          <div className="user-modal">

            <div className="user-modal-header">
              <h2>Detail Penilaian</h2>

              <button
                type="button"
                className="user-modal-close"
                onClick={handleCloseDetail}
              >
                ×
              </button>
            </div>

            <div className="detail-riwayat">

              <div className="detail-item">
                <span>ID Prediksi</span>
                <strong>{selectedData.id}</strong>
              </div>

              <div className="detail-item">
                <span>Nama Lahan</span>
                <strong>{selectedData.lahan}</strong>
              </div>

              <div className="detail-item">
                <span>ID Lahan</span>
                <strong>{selectedData.id_lahan}</strong>
              </div>

              <div className="detail-item">
                <span>Tanggal Penilaian</span>
                <strong>{formatTanggal(selectedData.tanggal)}</strong>
              </div>

              <div className="detail-item">
                <span>Skor Kelayakan</span>
                <strong>{selectedData.skor_kelayakan}</strong>
              </div>

              <div className="detail-item">
                <span>Probabilitas</span>
                <strong>
                  {formatProbabilitas(selectedData.probabilitas)}
                </strong>
              </div>

            </div>

            <div className="user-form-actions">
              <button
                type="button"
                className="user-cancel-button"
                onClick={handleCloseDetail}
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default RiwayatPenilaian;
