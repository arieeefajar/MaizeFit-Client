
import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";

function Role() {
  const [dataRole, setDataRole] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [namaRole, setNamaRole] = useState("");
  const [errorNama, setErrorNama] = useState("");

  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    id: null,
    nama: ""
  });

  const [notification, setNotification] = useState({
    show: false,
    type: "success",
    title: "",
    message: ""
  });

  // =================================
  // NOTIFIKASI
  // =================================
  const showNotification = (type, title, message) => {
    setNotification({
      show: true,
      type,
      title,
      message
    });
  };

  const closeNotification = () => {
    setNotification((prev) => ({
      ...prev,
      show: false
    }));
  };

  // =================================
  // AMBIL DATA ROLE
  // =================================
  const fetchRoles = useCallback(async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("role")
        .select("id, created_at, name")
        .order("id", { ascending: true });

      if (error) throw error;

      setDataRole(data || []);
    } catch (error) {
      console.error("Gagal mengambil data peran:", error);

      setNotification({
        show: true,
        type: "error",
        title: "Gagal!",
        message: "Gagal mengambil data peran: " + error.message
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  // =================================
  // PENCARIAN
  // =================================
  const filteredRole = dataRole.filter((role) =>
    (role.name || "").toLowerCase().includes(search.toLowerCase())
  );

  // =================================
  // TAMBAH ROLE
  // =================================
  const handleTambah = () => {
    setEditId(null);
    setNamaRole("");
    setErrorNama("");
    setShowForm(true);
  };

  // =================================
  // EDIT ROLE
  // =================================
  const handleEdit = (role) => {
    setEditId(role.id);
    setNamaRole(role.name || "");
    setErrorNama("");
    setShowForm(true);
  };

  // =================================
  // TUTUP FORM
  // =================================
  const resetForm = () => {
    setShowForm(false);
    setEditId(null);
    setNamaRole("");
    setErrorNama("");
  };

  // =================================
  // SIMPAN ROLE
  // =================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    const nama = namaRole.trim();

    if (!nama) {
      setErrorNama("Nama peran wajib diisi.");
      return;
    }

    if (nama.length < 3) {
      setErrorNama("Nama peran minimal 3 karakter.");
      return;
    }

    const namaDuplikat = dataRole.some(
      (role) =>
        role.name.toLowerCase() === nama.toLowerCase() &&
        role.id !== editId
    );

    if (namaDuplikat) {
      setErrorNama("Nama peran sudah tersedia.");
      return;
    }

    try {
      let result;

      if (editId !== null) {
        result = await supabase
          .from("role")
          .update({ name: nama })
          .eq("id", editId);
      } else {
        result = await supabase
          .from("role")
          .insert([{ name: nama }]);
      }

      if (result.error) throw result.error;

      resetForm();
      await fetchRoles();

      showNotification(
        "success",
        "Berhasil!",
        editId !== null
          ? "Data peran berhasil diperbarui."
          : "Data peran berhasil ditambahkan."
      );
    } catch (error) {
      console.error("Gagal menyimpan peran:", error);

      showNotification(
        "error",
        "Gagal!",
        "Gagal menyimpan data peran: " + error.message
      );
    }
  };

  // =================================
  // KONFIRMASI HAPUS
  // =================================
  const handleHapus = (id) => {
    const role = dataRole.find((item) => item.id === id);

    setConfirmDelete({
      show: true,
      id,
      nama: role?.name || "peran ini"
    });
  };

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
        .from("role")
        .delete()
        .eq("id", id);

      if (error) throw error;

      batalHapus();
      await fetchRoles();

      showNotification(
        "success",
        "Berhasil!",
        "Data peran berhasil dihapus."
      );
    } catch (error) {
      console.error("Gagal menghapus peran:", error);

      batalHapus();

      showNotification(
        "error",
        "Gagal!",
        "Gagal menghapus data peran: " + error.message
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
              Apakah kamu yakin ingin menghapus peran{" "}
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
              className="notification-button"
              onClick={closeNotification}
            >
              OK
            </button>

          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="data-page-header">
        <div>
          <h1>DATA PERAN</h1>
          <p>Kelola data peran sistem MaizeFit</p>
        </div>
      </div>

      {/* TABEL DATA */}
      <div className="data-table-card">

        <div className="data-table-header">
          <h2>Data Peran</h2>
        </div>

        <div className="data-toolbar">

          <Button onClick={handleTambah}>
            ＋ Tambah
          </Button>

          <Input
            type="text"
            className="data-search"
            placeholder="Cari nama peran..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

        </div>

        <div className="data-table-wrapper">

          <table className="data-table">

           <thead>
  <tr>
    <th>No</th>
    <th>Nama Peran</th>
    <th>Action</th>
  </tr>
</thead>

            <tbody>

              {loading ? (
                <tr>
                  <td
                    colSpan="4"
                    style={{
                      textAlign: "center",
                      padding: "30px"
                    }}
                  >
                    Memuat data peran...
                  </td>
                </tr>
              ) : filteredRole.length > 0 ? (
                filteredRole.map((role, index) => (
                 <tr key={role.id}>
  <td>{index + 1}</td>
  <td>{role.name}</td>

                    <td>
                      <div className="data-action">

                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => handleEdit(role)}
                        >
                          Edit
                        </Button>

                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleHapus(role.id)}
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
                    colSpan="4"
                    style={{
                      textAlign: "center",
                      padding: "30px"
                    }}
                  >
                    Belum ada data peran.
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
                  ? "Edit Peran"
                  : "Tambah Peran"}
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

              <div className="user-form-group">
                <label>Nama Peran</label>

                <input
                  type="text"
                  value={namaRole}
                  onChange={(e) => {
                    setNamaRole(e.target.value);
                    setErrorNama("");
                  }}
                  placeholder="Masukkan nama peran"
                />

                {errorNama && (
                  <span className="form-error">
                    {errorNama}
                  </span>
                )}
              </div>

              <div className="user-form-actions">

                <Button
                  type="button"
                  variant="cancel"
                  onClick={resetForm}
                >
                  Batal
                </Button>

                <Button type="submit" variant="default">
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

export default Role;
