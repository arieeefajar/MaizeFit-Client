
import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";

function User() {
  const [dataUser, setDataUser] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // STATE KONFIRMASI HAPUS
  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    id: null,
    nama: ""
  });

  // STATE NOTIFIKASI
  const [notification, setNotification] = useState({
    show: false,
    type: "success",
    title: "",
    message: ""
  });

  // STATE FORM
  const [formData, setFormData] = useState({
    nama: "",
    username: "",
    password: "",
    role_id: ""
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
  // AMBIL DATA PENGGUNA
  // =================================
  const fetchUsers = useCallback(async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, fullname, username, role_id")
        .order("id", { ascending: true });

      if (error) throw error;

      const hasilMapping = (data || []).map((user) => ({
        id: user.id,
        nama: user.fullname || "",
        username: user.username || "",
        role_id: user.role_id
      }));

      setDataUser(hasilMapping);
    } catch (error) {
      console.error("Gagal mengambil data pengguna:", error);

      showNotification(
        "error",
        "Gagal!",
        "Gagal mengambil data pengguna: " + error.message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);


  // =================================
  // PENCARIAN
  // =================================
  const filteredDataUser = dataUser.filter((user) =>
    user.nama.toLowerCase().includes(search.toLowerCase()) ||
    user.username.toLowerCase().includes(search.toLowerCase()) ||
    String(user.role_id).includes(search)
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
        error = "Nama wajib diisi.";
      } else if (value.trim().length < 3) {
        error = "Nama minimal 3 karakter.";
      }
    }

    if (name === "username") {
      if (!value.trim()) {
        error = "Username wajib diisi.";
      } else if (value.trim().length < 3) {
        error = "Username minimal 3 karakter.";
      }
    }

    if (name === "password") {
      if (editId === null && !value) {
        error = "Password wajib diisi.";
      } else if (value && value.length < 6) {
        error = "Password minimal 6 karakter.";
      }
    }

    if (name === "role_id") {
      if (!value) {
        error = "Role wajib dipilih.";
      }
    }

    setErrors((prev) => ({
      ...prev,
      [name]: error
    }));

    return error;
  };

  const validateForm = () => {
    const newErrors = {};

    ["nama", "username", "password", "role_id"].forEach((field) => {
      const error = validateField(field, formData[field]);

      if (error) {
        newErrors[field] = error;
      }
    });

    setTouched({
      nama: true,
      username: true,
      password: true,
      role_id: true
    });

    return Object.keys(newErrors).length === 0;
  };

  // =================================
  // RESET FORM
  // =================================
  const resetForm = () => {
    setFormData({
      nama: "",
      username: "",
      password: "",
      role_id: ""
    });

    setErrors({});
    setTouched({});
    setEditId(null);
    setShowForm(false);
  };

  // =================================
  // TAMBAH PENGGUNA
  // =================================
  const handleTambah = () => {
    setEditId(null);

    setFormData({
      nama: "",
      username: "",
      password: "",
      role_id: ""
    });

    setErrors({});
    setTouched({});
    setShowForm(true);
  };

  // =================================
  // EDIT PENGGUNA
  // =================================
  const handleEdit = (user) => {
    setEditId(user.id);

    setFormData({
      nama: user.nama,
      username: user.username,
      password: "",
      role_id: String(user.role_id ?? "")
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
      fullname: formData.nama.trim(),
      username: formData.username.trim(),
      role_id: Number(formData.role_id)
    };

    try {
      // EDIT PENGGUNA
      if (editId !== null) {
        if (formData.password) {
          dataSimpan.password = formData.password;
        }

        const { error } = await supabase
          .from("users")
          .update(dataSimpan)
          .eq("id", editId);

        if (error) throw error;

        resetForm();

        await fetchUsers();

        showNotification(
          "success",
          "Berhasil!",
          "Data pengguna berhasil diperbarui."
        );
      }

      // TAMBAH PENGGUNA
      else {
        dataSimpan.password = formData.password;

        const { error } = await supabase
          .from("users")
          .insert([dataSimpan]);

        if (error) throw error;

        resetForm();

        await fetchUsers();

        showNotification(
          "success",
          "Berhasil!",
          "Data pengguna berhasil ditambahkan."
        );
      }
    } catch (error) {
      console.error("Gagal menyimpan pengguna:", error);

      showNotification(
        "error",
        "Gagal!",
        "Gagal menyimpan pengguna: " + error.message
      );
    }
  };

  // =================================
  // TAMPILKAN KONFIRMASI HAPUS
  // =================================
  const handleHapus = (id) => {
    const user = dataUser.find((item) => item.id === id);

    setConfirmDelete({
      show: true,
      id: id,
      nama: user?.nama || "pengguna ini"
    });
  };

  // =================================
  // TUTUP KONFIRMASI HAPUS
  // =================================
  const batalHapus = () => {
    setConfirmDelete({
      show: false,
      id: null,
      nama: ""
    });
  };

  // =================================
  // PROSES HAPUS PENGGUNA
  // =================================
  const prosesHapus = async () => {
    const id = confirmDelete.id;

    if (id === null) return;

    try {
      const { error } = await supabase
        .from("users")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setConfirmDelete({
        show: false,
        id: null,
        nama: ""
      });

      await fetchUsers();

      showNotification(
        "success",
        "Berhasil!",
        "Data pengguna berhasil dihapus."
      );
    } catch (error) {
      console.error("Gagal menghapus pengguna:", error);

      setConfirmDelete({
        show: false,
        id: null,
        nama: ""
      });

      showNotification(
        "error",
        "Gagal!",
        "Gagal menghapus pengguna: " + error.message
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
              Apakah kamu yakin ingin menghapus pengguna{" "}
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

      {/* MODAL NOTIFIKASI BERHASIL / GAGAL */}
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
          <h1>DATA PENGGUNA</h1>
          <p>Data pengguna sistem MaizeFit</p>
        </div>
      </div>

      {/* TABEL DATA */}
      <div className="data-table-card">

        <div className="data-table-header">
          <h2>Data Pengguna</h2>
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
                <th>Username</th>
                <th>Role ID</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td
                    colSpan="5"
                    style={{ textAlign: "center", padding: "30px" }}
                  >
                    Memuat data pengguna...
                  </td>
                </tr>
              ) : filteredDataUser.length > 0 ? (
                filteredDataUser.map((user, index) => (
                  <tr key={user.id}>

                    <td>{index + 1}</td>
                    <td>{user.nama}</td>
                    <td>{user.username}</td>
                    <td>{user.role_id}</td>

                    <td>
                      <div className="data-action">

                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => handleEdit(user)}
                        >
                          Edit
                        </Button>

                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleHapus(user.id)}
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
                    colSpan="5"
                    style={{ textAlign: "center", padding: "30px" }}
                  >
                    Belum ada data pengguna.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      </div>

      {/* MODAL FORM TAMBAH DAN EDIT */}
      {showForm && (
        <div className="user-modal-overlay">

          <div className="user-modal">

            <div className="user-modal-header">
              <h2>
                {editId !== null
                  ? "Edit Pengguna"
                  : "Tambah Pengguna"}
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

              {/* NAMA */}
              <div className="user-form-group">
                <label>Nama</label>

                <input
                  type="text"
                  name="nama"
                  value={formData.nama}
                  onChange={handleChange}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, nama: true }));
                    validateField("nama", formData.nama);
                  }}
                  placeholder="Masukkan nama"
                />

                {touched.nama && errors.nama && (
                  <span className="form-error">{errors.nama}</span>
                )}
              </div>

              {/* USERNAME */}
              <div className="user-form-group">
                <label>Username</label>

                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, username: true }));
                    validateField("username", formData.username);
                  }}
                  placeholder="Masukkan username"
                />

                {touched.username && errors.username && (
                  <span className="form-error">{errors.username}</span>
                )}
              </div>

              {/* PASSWORD */}
              <div className="user-form-group">
                <label>
                  Password
                  {editId !== null && " (kosongkan jika tidak diubah)"}
                </label>

                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, password: true }));
                    validateField("password", formData.password);
                  }}
                  placeholder="Masukkan password"
                />

                {touched.password && errors.password && (
                  <span className="form-error">{errors.password}</span>
                )}
              </div>

              {/* ROLE */}
              <div className="user-form-group">
                <label>Role ID</label>

                <select
                  name="role_id"
                  value={formData.role_id}
                  onChange={handleChange}
                  onBlur={() => {
                    setTouched((prev) => ({ ...prev, role_id: true }));
                    validateField("role_id", formData.role_id);
                  }}
                >
                  <option value="">Pilih Role</option>
                  <option value="1">1 - Admin</option>
                  <option value="2">2 - Super Admin</option>
                  <option value="3">3 - Petugas Produksi</option>
                  <option value="4">4 - Petugas Pengawas</option>
                </select>

                {touched.role_id && errors.role_id && (
                  <span className="form-error">{errors.role_id}</span>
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

export default User;
