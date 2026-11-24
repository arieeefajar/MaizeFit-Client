
import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";

function Kecamatan() {
  const [dataKecamatan, setDataKecamatan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // KONFIRMASI HAPUS
  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    id: null,
    nama: ""
  });

  // NOTIFIKASI
  const [notification, setNotification] = useState({
    show: false,
    type: "success",
    title: "",
    message: ""
  });

  // FORM DATA
  const [formData, setFormData] = useState({
    nama: ""
  });

  // =================================
  // NOTIFIKASI
  // =================================
  const showNotification = useCallback((type, title, message) => {
    setNotification({
      show: true,
      type,
      title,
      message
    });
  }, []);

  const closeNotification = () => {
    setNotification((prev) => ({
      ...prev,
      show: false
    }));
  };

  // =================================
  // AMBIL DATA KECAMATAN
  // =================================
  const fetchKecamatan = useCallback(async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("Kecamatan")
        .select("id, name")
        .order("id", { ascending: true });

      if (error) throw error;

      setDataKecamatan(
        (data || []).map((item) => ({
          id: item.id,
          nama: item.name || ""
        }))
      );

    } catch (error) {
      console.error("Gagal mengambil data kecamatan:", error);

      showNotification(
        "error",
        "Gagal!",
        "Gagal mengambil data kecamatan: " + error.message
      );

    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    fetchKecamatan();
  }, [fetchKecamatan]);

  // =================================
  // PENCARIAN
  // =================================
  const filteredDataKecamatan = dataKecamatan.filter((item) =>
    item.nama.toLowerCase().includes(search.toLowerCase())
  );

  // =================================
  // INPUT FORM
  // =================================
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    if (touched[name]) {
      validateField(name, value);
    }
  };

  // =================================
  // VALIDASI
  // =================================
  const validateField = (name, value) => {
    let error = "";

    if (name === "nama") {
      if (!value.trim()) {
        error = "Nama kecamatan wajib diisi.";
      } else if (value.trim().length < 3) {
        error = "Nama kecamatan minimal 3 karakter.";
      } else if (
        dataKecamatan.some(
          (item) =>
            item.nama.toLowerCase() === value.trim().toLowerCase() &&
            item.id !== editId
        )
      ) {
        error = "Nama kecamatan sudah terdaftar.";
      }
    }

    setErrors((prev) => ({
      ...prev,
      [name]: error
    }));

    return error;
  };

  const validateForm = () => {
    const error = validateField("nama", formData.nama);

    setTouched({
      nama: true
    });

    return !error;
  };

  // =================================
  // RESET FORM
  // =================================
  const resetForm = () => {
    setFormData({
      nama: ""
    });

    setErrors({});
    setTouched({});
    setEditId(null);
    setShowForm(false);
  };

  // =================================
  // TAMBAH KECAMATAN
  // =================================
  const handleTambah = () => {
    setEditId(null);

    setFormData({
      nama: ""
    });

    setErrors({});
    setTouched({});
    setShowForm(true);
  };

  // =================================
  // EDIT KECAMATAN
  // =================================
  const handleEdit = (item) => {
    setEditId(item.id);

    setFormData({
      nama: item.nama
    });

    setErrors({});
    setTouched({});
    setShowForm(true);
  };

  // =================================
  // SIMPAN DATA
  // =================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    const dataSimpan = {
      name: formData.nama.trim()
    };

    try {
      // EDIT KECAMATAN
      if (editId !== null) {
        const { error } = await supabase
          .from("Kecamatan")
          .update(dataSimpan)
          .eq("id", editId);

        if (error) throw error;

        resetForm();

        await fetchKecamatan();

        showNotification(
          "success",
          "Berhasil!",
          "Data kecamatan berhasil diperbarui."
        );

      } else {
        // TAMBAH KECAMATAN
        const { error } = await supabase
          .from("Kecamatan")
          .insert([dataSimpan]);

        if (error) throw error;

        resetForm();

        await fetchKecamatan();

        showNotification(
          "success",
          "Berhasil!",
          "Data kecamatan berhasil ditambahkan."
        );
      }

    } catch (error) {
      console.error("Gagal menyimpan kecamatan:", error);

      showNotification(
        "error",
        "Gagal!",
        "Gagal menyimpan kecamatan: " + error.message
      );
    }
  };

  // =================================
  // KONFIRMASI HAPUS
  // =================================
  const handleHapus = (id) => {
    const item = dataKecamatan.find(
      (kecamatan) => kecamatan.id === id
    );

    setConfirmDelete({
      show: true,
      id: id,
      nama: item?.nama || "kecamatan ini"
    });
  };

  // =================================
  // BATAL HAPUS
  // =================================
  const batalHapus = () => {
    setConfirmDelete({
      show: false,
      id: null,
      nama: ""
    });
  };

  // =================================
  // PROSES HAPUS
  // =================================
  const prosesHapus = async () => {
    const id = confirmDelete.id;

    if (id === null) return;

    try {
      const { error } = await supabase
        .from("Kecamatan")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setConfirmDelete({
        show: false,
        id: null,
        nama: ""
      });

      await fetchKecamatan();

      showNotification(
        "success",
        "Berhasil!",
        "Data kecamatan berhasil dihapus."
      );

    } catch (error) {
      console.error("Gagal menghapus kecamatan:", error);

      setConfirmDelete({
        show: false,
        id: null,
        nama: ""
      });

      showNotification(
        "error",
        "Gagal!",
        "Gagal menghapus kecamatan: " + error.message
      );
    }
  };

  // =================================
  // TAMPILAN
  // =================================
  return (
    <div className="data-page">

      {/* MODAL KONFIRMASI HAPUS */}
      {confirmDelete.show && (
        <div className="notification-overlay">
          <div className="notification-modal">

            <div
              className="notification-icon"
              style={{
                background: "#fef3c7",
                color: "#d97706"
              }}
            >
              !
            </div>

            <h2>Konfirmasi Hapus</h2>

            <p>
              Apakah kamu yakin ingin menghapus kecamatan{" "}
              <strong>"{confirmDelete.nama}"</strong>?
            </p>

            <div className="confirm-delete-actions">

              <button
                type="button"
                className="confirm-cancel-button"
                onClick={batalHapus}
              >
                Batal
              </button>

              <button
                type="button"
                className="confirm-delete-button"
                onClick={prosesHapus}
              >
                Ya, Hapus
              </button>

            </div>
          </div>
        </div>
      )}

      {/* MODAL NOTIFIKASI */}
      {notification.show && (
        <div className="notification-overlay">
          <div className={`notification-modal ${notification.type}`}>

            <div className="notification-icon">
              {notification.type === "success" ? "✓" : "✕"}
            </div>

            <h2>{notification.title}</h2>

            <p>{notification.message}</p>

            <button
              type="button"
              onClick={closeNotification}
              className="notification-button"
            >
              OK
            </button>

          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="data-page-header">
        <div>
          <h1>DATA KECAMATAN</h1>
          <p>Data kecamatan Kabupaten Jember</p>
        </div>
      </div>

      {/* TABEL DATA */}
      <div className="data-table-card">

        <div className="data-table-header">
          <h2>Data Kecamatan</h2>
        </div>

        <div className="data-toolbar">

          <Button onClick={handleTambah}>
            ＋ Tambah
          </Button>

          <Input
            type="text"
            className="data-search"
            placeholder="Cari kecamatan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

        </div>

        <div className="data-table-wrapper">

          <table className="data-table">

            <thead>
              <tr>
                <th>No</th>
                <th>Nama Kecamatan</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td
                    colSpan="3"
                    style={{
                      textAlign: "center",
                      padding: "30px"
                    }}
                  >
                    Memuat data kecamatan...
                  </td>
                </tr>

              ) : filteredDataKecamatan.length > 0 ? (

                filteredDataKecamatan.map((item, index) => (
                  <tr key={item.id}>

                    <td>{index + 1}</td>

                    <td>{item.nama}</td>

                    <td>
                      <div className="data-action">

                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </Button>

                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleHapus(item.id)}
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
                    colSpan="3"
                    style={{
                      textAlign: "center",
                      padding: "30px"
                    }}
                  >
                    Belum ada data kecamatan.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      </div>

      {/* MODAL TAMBAH DAN EDIT */}
      {showForm && (
        <div className="user-modal-overlay">

          <div className="user-modal">

            <div className="user-modal-header">

              <h2>
                {editId !== null
                  ? "Edit Kecamatan"
                  : "Tambah Kecamatan"}
              </h2>

              <button
                type="button"
                className="user-modal-close"
                onClick={resetForm}
              >
                ×
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              {/* NAMA KECAMATAN */}
              <div className="user-form-group">

                <label>Nama Kecamatan</label>

                <input
                  type="text"
                  name="nama"
                  value={formData.nama}
                  onChange={handleChange}
                  onBlur={() => {
                    setTouched((prev) => ({
                      ...prev,
                      nama: true
                    }));

                    validateField("nama", formData.nama);
                  }}
                  placeholder="Masukkan nama kecamatan"
                />

                {touched.nama && errors.nama && (
                  <span className="form-error">
                    {errors.nama}
                  </span>
                )}

              </div>

              {/* TOMBOL */}
              <div className="user-form-actions">

                <Button
                  type="button"
                  variant="cancel"
                  onClick={resetForm}
                >
                  Batal
                </Button>

                <Button
                  type="submit"
                  variant="default"
                >
                  Simpan
                </Button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}

export default Kecamatan;
