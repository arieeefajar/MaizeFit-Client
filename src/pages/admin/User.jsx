import { useEffect, useMemo, useState } from "react";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { userService, landService } from "../../services/api";
import { useNotification } from "../../context/NotificationContext";
import { SURVEYOR_ROLE_ID } from "../../lib/roles";
import ConfirmDialog from "../../components/common/ConfirmDialog";

// Halaman ini mengelola akun surveyor. Backend (GET /users) memang hanya
// menampilkan user ber-role "surveyor", jadi user baru selalu dibuat
// dengan role surveyor agar tetap muncul di daftar.

const EMPTY_FORM = {
  fullname: "",
  username: "",
  email: "",
  password: "",
  phone: "",
  address: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s]{8,20}$/;
const MIN_PASSWORD_LENGTH = 6;

/**
 * Validasi satu field. Saat edit (isEdit = true): password tidak dipakai,
 * no. HP dan alamat boleh kosong (sesuai PUT /users/:id).
 */
function validateField(name, value, isEdit) {
  const v = (value || "").trim();
  switch (name) {
    case "fullname":
      if (!v) return "Nama lengkap wajib diisi.";
      if (v.length < 3) return "Nama lengkap minimal 3 karakter.";
      return "";
    case "username":
      if (!v) return "Username wajib diisi.";
      if (v.length < 3) return "Username minimal 3 karakter.";
      return "";
    case "email":
      if (!v) return "Email wajib diisi.";
      if (!EMAIL_REGEX.test(v)) return "Format email tidak valid.";
      return "";
    case "password":
      if (isEdit) return "";
      if (!value) return "Password wajib diisi.";
      if (value.length < MIN_PASSWORD_LENGTH)
        return `Password minimal ${MIN_PASSWORD_LENGTH} karakter.`;
      return "";
    case "phone":
      if (!v) return isEdit ? "" : "No. HP wajib diisi.";
      if (!PHONE_REGEX.test(v)) return "No. HP hanya berisi angka (8–20 digit).";
      return "";
    case "address":
      if (!v && !isEdit) return "Alamat wajib diisi.";
      return "";
    default:
      return "";
  }
}

function validateAll(formData, isEdit) {
  const errors = {};
  for (const key of Object.keys(formData)) {
    const err = validateField(key, formData[key], isEdit);
    if (err) errors[key] = err;
  }
  return errors;
}

export function User() {
  const { showToast } = useNotification();
  const [dataUser, setDataUser] = useState([]);
  const [lands, setLands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const isEdit = editId !== null;

  useEffect(() => {
    userService
      .getAll()
      .then(setDataUser)
      .catch((err) =>
        showToast(err.message || "Gagal mengambil data pengguna", "error"),
      )
      .finally(() => setLoading(false));

    // Untuk menghitung jumlah lahan per surveyor (info sebelum menghapus)
    landService
      .getAll()
      .then(setLands)
      .catch((err) =>
        showToast(err.message || "Gagal mengambil data lahan", "error"),
      );
  }, [showToast]);

  const landCountByUser = useMemo(() => {
    const counts = {};
    for (const land of lands) {
      const id = land.surveyor?.id;
      if (id != null) counts[id] = (counts[id] || 0) + 1;
    }
    return counts;
  }, [lands]);

  const keyword = search.toLowerCase();
  const filtered = dataUser.filter((u) =>
    [u.fullname, u.username, u.email, u.phone, u.address].some((field) =>
      (field || "").toLowerCase().includes(keyword),
    ),
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value, isEdit),
      }));
    }
  };

  const openCreate = () => {
    setEditId(null);
    setFormData(EMPTY_FORM);
    setErrors({});
    setTouched({});
    setShowForm(true);
  };

  const openEdit = (user) => {
    setEditId(user.id);
    setFormData({
      fullname: user.fullname || "",
      username: user.username || "",
      email: user.email || "",
      password: "",
      phone: user.phone || "",
      address: user.address || "",
    });
    setErrors({});
    setTouched({});
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setFormData(EMPTY_FORM);
    setEditId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, true])));
    const errs = validateAll(formData, isEdit);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload = {
      fullname: formData.fullname.trim(),
      username: formData.username.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
    };

    try {
      if (isEdit) {
        // role_id tidak dikirim → backend mempertahankan role yang sekarang
        const updated = await userService.update(editId, payload);
        setDataUser((prev) => prev.map((u) => (u.id === editId ? updated : u)));
        showToast("Pengguna berhasil diperbarui!", "success");
      } else {
        const created = await userService.create({
          ...payload,
          password: formData.password,
          role_id: SURVEYOR_ROLE_ID,
        });
        setDataUser((prev) => [...prev, created]);
        showToast("Surveyor baru berhasil ditambahkan!", "success");
      }
      closeForm();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan pengguna.", "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await userService.delete(deleteTarget.id);
      setDataUser((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setLands((prev) => prev.filter((l) => l.surveyor?.id !== deleteTarget.id));
      showToast(
        `Pengguna "${deleteTarget.fullname}" berhasil dihapus!`,
        "success",
      );
    } catch (err) {
      showToast(err.message || "Gagal menghapus pengguna.", "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  const deleteLandCount = deleteTarget ? landCountByUser[deleteTarget.id] || 0 : 0;
  const deleteMessage = deleteTarget
    ? deleteLandCount > 0
      ? `Hapus pengguna "${deleteTarget.fullname}"? ${deleteLandCount} data lahan beserta hasil evaluasinya milik surveyor ini JUGA AKAN TERHAPUS. Tindakan ini tidak dapat dibatalkan.`
      : `Hapus pengguna "${deleteTarget.fullname}"? Tindakan ini tidak dapat dibatalkan.`
    : "";

  const fieldError = (name) =>
    touched[name] && errors[name] ? (
      <span className="form-error">{errors[name]}</span>
    ) : null;

  return (
    <div className="data-page">
      <div className="data-table-card">
        {/* Toolbar */}
        <div className="data-toolbar">
          <span className="data-toolbar-title">Data Pengguna (Surveyor)</span>
          <div className="data-toolbar-right">
            <Input
              className="data-search"
              placeholder="Cari nama / username / email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button className="data-add-button" onClick={openCreate}>
              + Tambah
            </Button>
          </div>
        </div>

        {/* Tabel */}
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 56 }}>ID</th>
                <th>Nama Lengkap</th>
                <th>Username</th>
                <th>Email</th>
                <th>No. HP</th>
                <th>Alamat</th>
                <th style={{ width: 70 }}>Lahan</th>
                <th style={{ width: 140 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="data-empty">
                    Memuat data...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((user) => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>
                      <strong>{user.fullname}</strong>
                    </td>
                    <td>{user.username}</td>
                    <td>{user.email}</td>
                    <td>{user.phone || "-"}</td>
                    <td>{user.address || "-"}</td>
                    <td>{landCountByUser[user.id] || 0}</td>
                    <td>
                      <div className="data-action">
                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => openEdit(user)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(user)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="data-empty">
                    Tidak ada data pengguna.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form */}
      {showForm && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>{isEdit ? "Edit Pengguna" : "Tambah Surveyor"}</h3>
              <button type="button" className="modal-close" onClick={closeForm}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} noValidate>
              <div className="modal-field">
                <label>Nama Lengkap</label>
                <Input
                  name="fullname"
                  value={formData.fullname}
                  onChange={handleChange}
                  placeholder="Masukkan nama lengkap"
                />
                {fieldError("fullname")}
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                }}
              >
                <div className="modal-field">
                  <label>Username</label>
                  <Input
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Masukkan username"
                  />
                  {fieldError("username")}
                </div>
                <div className="modal-field">
                  <label>No. HP</label>
                  <Input
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="08xxxxxxxxxx"
                    inputMode="tel"
                  />
                  {fieldError("phone")}
                </div>
              </div>
              <div className="modal-field">
                <label>Email</label>
                <Input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Masukkan email"
                  autoComplete="off"
                />
                {fieldError("email")}
              </div>
              {!isEdit && (
                <div className="modal-field">
                  <label>Password</label>
                  <Input
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
                    autoComplete="new-password"
                  />
                  {fieldError("password")}
                </div>
              )}
              <div className="modal-field">
                <label>Alamat</label>
                <Input
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Alamat lengkap"
                />
                {fieldError("address")}
              </div>
              <p style={{ fontSize: 12, color: "var(--text-secondary)", margin: "4px 0 0" }}>
                {isEdit
                  ? "Password tidak dapat diubah dari halaman ini."
                  : "Akun baru dibuat dengan role Surveyor dan digunakan di aplikasi mobile MaizeFit."}
              </p>
              <div className="modal-actions">
                <Button type="button" variant="outline" onClick={closeForm}>
                  Batal
                </Button>
                <Button type="submit">{isEdit ? "Simpan" : "Tambah"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pengguna"
        message={deleteMessage}
        confirmText="Hapus"
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default User;
