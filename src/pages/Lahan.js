
import { useEffect, useState } from "react";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { supabase } from "../lib/supabase";

function Lahan() {
  const [dataLahan, setDataLahan] = useState([]);
  const [dataUsers, setDataUsers] = useState([]);
  const [dataKecamatan, setDataKecamatan] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const formAwal = {
    nama: "",
    latitude: "",
    longitude: "",
    id_user: "",
    id_kecamatan: "",
    alamat: ""
  };

  const [formData, setFormData] = useState(formAwal);

  // Ambil data Lahan, Users, dan Kecamatan
  const fetchData = async () => {
    setLoading(true);

    try {
      const [
        { data: lahan, error: errorLahan },
        { data: users, error: errorUsers },
        { data: kecamatan, error: errorKecamatan }
      ] = await Promise.all([
        supabase.from("Lahan").select("*").order("created_at", { ascending: false }),
        supabase.from("users").select("id, fullname, username"),
        supabase.from("Kecamatan").select("*")
      ]);

      if (errorLahan) throw errorLahan;
      if (errorUsers) throw errorUsers;
      if (errorKecamatan) throw errorKecamatan;

      setDataUsers(users || []);
      setDataKecamatan(kecamatan || []);

      const hasil = (lahan || []).map((item) => {
        const pengguna = (users || []).find(
          (user) => String(user.id) === String(item.id_user)
        );

        return {
          ...item,
          latitude: item.langtitude ?? "",
          longitude: item.longtitude ?? "",
          pengguna: pengguna?.fullname || pengguna?.username || "-"
        };
      });

      setDataLahan(hasil);
    } catch (error) {
      console.error("Gagal mengambil data:", error);
      alert(`Gagal mengambil data: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Pencarian
  const filteredDataLahan = dataLahan.filter((lahan) =>
    [
      lahan.nama,
      lahan.pengguna,
      lahan.alamat,
      lahan.latitude,
      lahan.longitude
    ].some((nilai) =>
      String(nilai ?? "").toLowerCase().includes(search.toLowerCase())
    )
  );

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Buka form tambah
  const handleTambah = () => {
    setEditId(null);
    setFormData({
      ...formAwal,
      id_user: dataUsers[0]?.id?.toString() || "",
      id_kecamatan: dataKecamatan[0]?.id?.toString() || ""
    });
    setShowForm(true);
  };

  // Buka form edit
  const handleEdit = (lahan) => {
    setEditId(lahan.id);

    setFormData({
      nama: lahan.nama || "",
      latitude: lahan.latitude?.toString() || "",
      longitude: lahan.longitude?.toString() || "",
      id_user: lahan.id_user?.toString() || "",
      id_kecamatan: lahan.id_kecamatan?.toString() || "",
      alamat: lahan.alamat || ""
    });

    setShowForm(true);
  };

  // Tambah dan edit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.nama.trim() ||
      !formData.latitude.trim() ||
      !formData.longitude.trim() ||
      !formData.alamat.trim() ||
      !formData.id_user ||
      !formData.id_kecamatan
    ) {
      alert("Semua data wajib diisi.");
      return;
    }

    const latitude = Number(formData.latitude);
    const longitude = Number(formData.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      alert("Latitude dan longitude harus berupa angka.");
      return;
    }

    const payload = {
      nama: formData.nama.trim(),
      alamat: formData.alamat.trim(),
      langtitude: latitude,
      longtitude: longitude,
      id_user: formData.id_user,
      id_kecamatan: formData.id_kecamatan
    };

    setLoading(true);

    try {
      if (editId !== null) {
        const { error } = await supabase
          .from("Lahan")
          .update(payload)
          .eq("id", editId);

        if (error) throw error;

        alert("Lahan berhasil diperbarui!");
      } else {
        const { error } = await supabase
          .from("Lahan")
          .insert([payload]);

        if (error) throw error;

        alert("Lahan berhasil ditambahkan!");
      }

      setShowForm(false);
      setEditId(null);
      setFormData(formAwal);

      await fetchData();
    } catch (error) {
      console.error("Gagal menyimpan lahan:", error);
      alert(`Gagal menyimpan data: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Hapus lahan
  const handleHapus = async (id) => {
    const lahan = dataLahan.find((item) => item.id === id);

    const yakin = window.confirm(
      `Apakah kamu yakin ingin menghapus lahan "${lahan?.nama}"?`
    );

    if (!yakin) return;

    setLoading(true);

    try {
      const { error } = await supabase
        .from("Lahan")
        .delete()
        .eq("id", id);

      if (error) throw error;

      alert("Lahan berhasil dihapus!");
      await fetchData();
    } catch (error) {
      console.error("Gagal menghapus lahan:", error);
      alert(`Gagal menghapus data: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="data-page">
      <div className="data-page-header">
        <div>
          <h1>DATA LAHAN</h1>
          <p>Data lahan pertanian sistem MaizeFit</p>
        </div>
      </div>

      <div className="data-table-card">
        <div className="data-table-header">
          <h2>Data Lahan</h2>
        </div>

        <div className="data-toolbar">
          <Button onClick={handleTambah}>
            ＋ Tambah
          </Button>

          <Input
            type="text"
            className="data-search"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Nama</th>
                <th>Latitude</th>
                <th>Longitude</th>
                <th>Pengguna</th>
                <th>Alamat</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center", padding: "40px" }}>
                    Memuat data...
                  </td>
                </tr>
              ) : filteredDataLahan.length > 0 ? (
                filteredDataLahan.map((lahan, index) => (
                  <tr key={lahan.id}>
                    <td>{index + 1}</td>
                    <td>{lahan.nama}</td>
                    <td>{lahan.latitude}</td>
                    <td>{lahan.longitude}</td>
                    <td>{lahan.pengguna}</td>
                    <td>{lahan.alamat}</td>
                    <td>
                      <div className="data-action">
                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => handleEdit(lahan)}
                        >
                          Edit
                        </Button>

                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleHapus(lahan.id)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="7"
                    style={{ textAlign: "center", padding: "40px" }}
                  >
                    Belum ada data lahan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="user-modal-overlay">
          <div className="user-modal">
            <div className="user-modal-header">
              <h2>{editId !== null ? "Edit Lahan" : "Tambah Lahan"}</h2>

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
                <label>Nama</label>
                <Input
                  type="text"
                  name="nama"
                  value={formData.nama}
                  onChange={handleChange}
                  placeholder="Masukkan nama lahan"
                  autoFocus
                />
              </div>

              <div className="user-form-group">
                <label>Latitude</label>
                <Input
                  type="number"
                  step="any"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleChange}
                  placeholder="Contoh: -8.1724"
                />
              </div>

              <div className="user-form-group">
                <label>Longitude</label>
                <Input
                  type="number"
                  step="any"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleChange}
                  placeholder="Contoh: 113.7000"
                />
              </div>

              <div className="user-form-group">
                <label>Pengguna</label>
                <select
                  name="id_user"
                  value={formData.id_user}
                  onChange={handleChange}
                  className="data-search"
                  required
                >
                  <option value="">Pilih pengguna</option>
                  {dataUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullname || user.username}
                    </option>
                  ))}
                </select>
              </div>

              <div className="user-form-group">
                <label>ID Kecamatan</label>
                <select
                  name="id_kecamatan"
                  value={formData.id_kecamatan}
                  onChange={handleChange}
                  className="data-search"
                  required
                >
                  <option value="">Pilih kecamatan</option>
                  {dataKecamatan.map((kecamatan) => (
                    <option key={kecamatan.id} value={kecamatan.id}>
                      {kecamatan.id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="user-form-group">
                <label>Alamat</label>
                <Input
                  type="text"
                  name="alamat"
                  value={formData.alamat}
                  onChange={handleChange}
                  placeholder="Masukkan alamat lahan"
                />
              </div>

              <div className="user-form-actions">
                <button
                  type="button"
                  className="user-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="user-save-button"
                  disabled={loading}
                >
                  {loading ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Lahan;
