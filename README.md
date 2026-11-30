# MaizeFit - Frontend (Dashboard Admin)

Dashboard web **MaizeFit** — sistem penilaian kesesuaian lahan jagung di Kabupaten Jember. Dibangun dengan **React 19** (Create React App), **React Router**, **Tailwind CSS**, dan **Leaflet** untuk peta lahan.

Web ini **khusus admin**. Surveyor menilai lahan melalui **aplikasi mobile MaizeFit**: backend mengambil data tanah dari SoilGrids lalu menentukan kelas kesesuaian (S1/S2/S3) dengan model Machine Learning. Admin memantau dan mengelola hasilnya di web ini.

Semua data berasal dari backend **[MaizeFit-Server](https://github.com/arieeefajar/MaizeFit-Server)** (branch `develop`).

---

## 📋 Prasyarat

- **Node.js** v18 atau lebih baru, beserta **npm**
- Backend **MaizeFit-Server** (branch `develop`) sudah berjalan — lihat README di repository server

---

## 🛠️ Instalasi & Menjalankan

### 1. Install dependency

```bash
npm install
```

### 2. Buat file `.env` untuk development lokal

Buat file `.env` di root project (sejajar dengan `package.json`):

```env
REACT_APP_API_URL=http://localhost:5000/api
```

- Port `5000` harus sama dengan `PORT` di `.env` backend.
- `.env.example` berisi URL backend **production** (`https://maizefit-server.onrender.com/api`); untuk development lokal gunakan alamat `localhost` di atas.
- Setiap kali `.env` diubah, **hentikan lalu jalankan ulang** `npm start` (Create React App hanya membaca `.env` saat mulai).
- `.env` sudah tercantum di `.gitignore` — jangan di-commit.

### 3. Jalankan aplikasi

```bash
npm start
```

Aplikasi terbuka di [http://localhost:3000](http://localhost:3000).

---

## 👤 Akun Admin

`database/schema.sql` di backend hanya membuat role (`admin` = 1, `surveyor` = 2), **belum membuat akun admin**. Untuk development lokal, buat akun admin langsung di database:

1. Buat hash password (jalankan di folder **MaizeFit-Server**, karena butuh paket `bcryptjs`):

   ```bash
   node -e "console.log(require('bcryptjs').hashSync('admin123', 10))"
   ```

2. Jalankan SQL ini di database backend (ganti `<HASH>` dengan hasil langkah 1):

   ```sql
   INSERT INTO users (fullname, username, email, password, role_id)
   VALUES ('Admin MaizeFit', 'admin', 'admin@maizefit.com', '<HASH>', 1);
   ```

3. Masuk di web dengan `admin@maizefit.com` / `admin123`.

Akun surveyor bisa dibuat dari menu **Pengguna** (oleh admin) atau lewat halaman **Daftar**. Akun surveyor **tidak bisa masuk ke web** — login akan ditolak dengan pesan untuk memakai aplikasi mobile.

---

## 🧭 Fitur & Endpoint yang Dipakai

| Halaman | Fungsi | Endpoint backend |
| ------- | ------ | ---------------- |
| **Masuk / Daftar** | Login admin; daftar akun surveyor (`role_id` 2) | `POST /auth/login`, `POST /auth/register` |
| **Dashboard** | Jumlah surveyor, jumlah lahan, jumlah lahan per kelas S1/S2/S3, peta sebaran lahan | `GET /users`, `GET /lands` |
| **Pengguna** | Kelola akun surveyor (tambah, edit, hapus) beserta jumlah lahannya | `GET/POST /users`, `PUT/DELETE /users/:id` |
| **Role** | Kelola role (role `surveyor` dikunci karena dipakai sistem) | `GET/POST /roles`, `PUT/DELETE /roles/:id` |
| **Lahan** | Daftar lahan + peta, filter kelas, edit petani/kecamatan/luas, hapus | `GET /lands`, `GET/PUT/DELETE /lands/:id` |
| **Riwayat Penilaian** | Hasil evaluasi ML per lahan: parameter tanah, tekstur USDA, faktor pembatas, rekomendasi | `GET /lands` |

Catatan perilaku:

- **Lahan baru tidak bisa ditambah dari web** — lahan dan evaluasinya dibuat surveyor lewat aplikasi mobile (`POST /lands/evaluate`).
- **Menghapus pengguna juga menghapus semua lahannya** (aturan `ON DELETE CASCADE` di backend); dialog hapus menampilkan jumlah lahan yang ikut terhapus.
- Sesi login berlaku **1 jam** (ditentukan backend). Setelah kedaluwarsa, aksi berikutnya (atau memuat ulang halaman) akan mengarahkan pengguna ke halaman masuk.

### Kelas kesesuaian lahan

| Kelas | Arti |
| ----- | ---- |
| **S1** | Sangat sesuai |
| **S2** | Cukup sesuai — faktor pembatas perlu diperbaiki ringan |
| **S3** | Sesuai marginal — faktor pembatas berat, perlu perbaikan intensif |

---

## 📜 Script

| Perintah        | Fungsi |
| --------------- | ------ |
| `npm start`     | Mode development di `http://localhost:3000` (auto-reload). |
| `npm run build` | Build production ke folder `build/`. |
| `npm test`      | Menjalankan test (Jest + React Testing Library). |

Untuk build production, atur `REACT_APP_API_URL` ke URL backend production — nilainya ditanam ke file build saat `npm run build`.

---

## 📂 Struktur Direktori

```bash
MaizeFit-Client/
├── public/                   # index.html, logo, aset gambar
├── src/
│   ├── components/           # MapLahan (peta Leaflet), ConfirmDialog, komponen UI
│   ├── context/              # AuthContext (login/register/sesi), Theme, Notification (toast)
│   ├── layouts/              # AdminLayout, Sidebar, AdminHeader
│   ├── lib/
│   │   ├── roles.js          # isAdmin(), roleLabel(), id role admin/surveyor
│   │   ├── format.js         # format angka, tanggal (WIB), koordinat, kelas S1/S2/S3
│   │   ├── soil.js           # tekstur tanah USDA (sama dengan python/predict.py backend)
│   │   └── kecamatan.js      # daftar 31 kecamatan Kabupaten Jember
│   ├── pages/
│   │   ├── auth/             # Login, Register
│   │   └── admin/            # Dashboard, User, Role, Lahan, RiwayatPenilaian
│   ├── services/
│   │   └── api.js            # request() + userService, roleService, landService
│   ├── styles/               # CSS per bagian
│   └── App.js                # Routing & proteksi halaman
├── .env.example              # Template environment variable
├── vercel.json               # Rewrite untuk deploy di Vercel
└── package.json
```
