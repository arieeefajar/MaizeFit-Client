import { useEffect, useState } from "react";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { roleService } from "../../services/api";
import { useNotification } from "../../context/NotificationContext";
import { SURVEYOR_ROLE_ID } from "../../lib/roles";
import ConfirmDialog from "../../components/common/ConfirmDialog";

// Role "surveyor" (id 2) dipakai backend secara langsung: register memakai
// role_id 2 dan daftar pengguna difilter berdasarkan nama "surveyor".
// Mengganti nama / menghapusnya akan merusak fitur lain, jadi dikunci di UI.
const isProtectedRole = (role) => Number(role.id) === SURVEYOR_ROLE_ID;

// Nama yang dipakai sistem dan tidak boleh dibuat ulang
// ("admin" disembunyikan backend dari daftar, tapi tetap ada di database).
const RESERVED_NAMES = ["admin"];

export function Role() {
  const { showToast } = useNotification();
  const [dataRole, setDataRole] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [roleName, setRoleName] = useState("");

  useEffect(() => {
    roleService
      .getAll()
      .then(setDataRole)
      .catch((err) =>
        showToast(err.message || "Gagal mengambil data role", "error"),
      )
      .finally(() => setLoading(false));
  }, [showToast]);

  const filtered = dataRole.filter(
    (r) =>
      r.role_name.toLowerCase().includes(search.toLowerCase()) ||
      String(r.id).includes(search),
  );

  const openCreate = () => {
    setEditId(null);
    setRoleName("");
    setShowForm(true);
  };
  const openEdit = (r) => {
    setEditId(r.id);
    setRoleName(r.role_name);
    setShowForm(true);
  };
  const closeForm = () => {
    setShowForm(false);
    setRoleName("");
    setEditId(null);
  };

  // Backend tidak menolak nama dobel (tidak ada UNIQUE), jadi dicek di sini
  const validateName = (name) => {
    if (!name) return "Nama role wajib diisi.";
    if (name.length > 50) return "Nama role maksimal 50 karakter.";
    const lower = name.toLowerCase();
    if (RESERVED_NAMES.includes(lower)) return `Nama "${name}" dipakai sistem.`;
    const duplicate = dataRole.some(
      (r) => r.id !== editId && r.role_name.toLowerCase() === lower,
    );
    if (duplicate) return "Nama role sudah digunakan.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = roleName.trim();
    const invalid = validateName(name);
    if (invalid) {
      showToast(invalid, "warning");
      return;
    }

    try {
      if (editId !== null) {
        const updated = await roleService.update(editId, { role_name: name });
        setDataRole((prev) =>
          prev.map((r) => (r.id === editId ? { ...r, ...updated } : r)),
        );
        showToast("Role berhasil diubah!", "success");
      } else {
        const created = await roleService.create({ role_name: name });
        setDataRole((prev) => [...prev, created]);
        showToast("Role baru berhasil ditambahkan!", "success");
      }
      closeForm();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan role.", "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await roleService.delete(deleteTarget.id);
      setDataRole((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      showToast(`Role "${deleteTarget.role_name}" berhasil dihapus!`, "success");
    } catch (err) {
      // Backend membalas 500 tanpa penjelasan saat role masih dipakai user
      // (foreign key users.role_id), jadi beri pesan yang lebih jelas.
      const message =
        err.status === 500
          ? `Role "${deleteTarget.role_name}" tidak dapat dihapus. Kemungkinan role ini masih dipakai oleh pengguna.`
          : err.message || "Gagal menghapus role.";
      showToast(message, "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="data-page">
      <div className="data-table-card">
        <div className="data-toolbar">
          <span className="data-toolbar-title">Data Role</span>
          <div className="data-toolbar-right">
            <Input
              className="data-search"
              placeholder="Cari role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button className="data-add-button" onClick={openCreate}>
              + Tambah
            </Button>
          </div>
        </div>

        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 56 }}>ID</th>
                <th>Nama Role</th>
                <th style={{ width: 160 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="3" className="data-empty">
                    Memuat data...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((role) => (
                  <tr key={role.id}>
                    <td>{role.id}</td>
                    <td>
                      <strong>{role.role_name}</strong>
                    </td>
                    <td>
                      {isProtectedRole(role) ? (
                        <span
                          className="badge"
                          title="Dipakai sistem untuk register dan daftar pengguna"
                        >
                          Dilindungi sistem
                        </span>
                      ) : (
                        <div className="data-action">
                          <Button
                            variant="warning"
                            size="sm"
                            onClick={() => openEdit(role)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteTarget(role)}
                          >
                            Hapus
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="data-empty">
                    Tidak ada data role.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p
          style={{
            fontSize: 12,
            color: "var(--text-secondary)",
            margin: "12px 16px",
          }}
        >
          Role admin tidak ditampilkan karena dikelola langsung oleh sistem.
        </p>
      </div>

      {showForm && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>{editId !== null ? "Edit Role" : "Tambah Role"}</h3>
              <button type="button" className="modal-close" onClick={closeForm}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} noValidate>
              <div className="modal-field">
                <label>Nama Role</label>
                <Input
                  placeholder="Contoh: verifikator"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                />
              </div>
              <div className="modal-actions">
                <Button type="button" variant="outline" onClick={closeForm}>
                  Batal
                </Button>
                <Button type="submit">
                  {editId !== null ? "Simpan" : "Tambah"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Role"
        message={`Hapus role "${deleteTarget?.role_name}"?`}
        confirmText="Hapus"
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default Role;
