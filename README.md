# 🗳️ Aplikasi E-Voting KPU OSIS - Panduan Pengembangan Lokal

Panduan lengkap untuk memasang, mengonfigurasi, dan menjalankan aplikasi Pemilihan Umum Ketua OSIS (E-Voting) berbasis web modern ini langsung di komputer lokal Anda menggunakan **Visual Studio Code (VS Code)**.

---

## 🌟 Fitur Utama Aplikasi
1. **Bilik Suara (Voting Room)**: Berfungsi untuk memasukkan token pemilih unik, memverifikasi data DPT, memilih kandidat dengan kartu interaktif, dan mengirimkan pilihan suara secara aman.
2. **Auto-Logout Bilik Suara**: Sistem secara otomatis logout dan merestart halaman bilik suara dalam **30 detik** setelah suara berhasil dikirimkan, lengkap dengan hitung mundur visual yang dinamis.
3. **Panel Admin Terpisah**: Portal administrator eksklusif yang dilindungi token keamanan untuk mengelola DPT, mengatur status pemilihan publik, menambah/mengedit kandidat, serta menyetel ulang keseluruhan instansi data.
4. **Unggah DPT Massal (Drag & Drop)**: Membantu panitia mengunggah ribuan Daftar Pemilih Tetap (DPT) secara instan melalui file berformat `.csv` atau `.txt` menggunakan drop-zone interaktif di tab Kelola Token.
5. **Quick Count Real-time (Khusus Admin)**: Grafik hasil perolehan suara waktu-nyata yang didukung oleh **Recharts (Grafik Batang Interaktif)** dan mode **Progres List** yang dinonaktifkan untuk publik demi integritas data dan kerahasiaan pra-pemilu.
6. **Log Audit & Verifikasi Terintegrasi**: Histori blockchain mini buatan lokal berupa jejak log audit digital serta daftar surat suara publik terenkripsi yang sekarang dipusatkan di tab Panel Admin.

---

## 📋 Prasyarat Sistem

Sebelum memulai langkah instalasi, pastikan komputer Anda telah terpasang software berikut:
- **Node.js** (Sangat disarankan Versi LTS terbaru, minimal v18+) -> [Unduh di sini](https://nodejs.org/)
- **Git** (Opsional, untuk melacak perubahan kode) -> [Unduh di sini](https://git-scm.com/)
- **Visual Studio Code (VS Code)** -> [Unduh di sini](https://code.visualstudio.com/)

---

## 🛠️ Langkah-Langkah Menjalankan Projek di VS Code

### 1. Buka Projek di VS Code
1. Ekstrak file projek ZIP ini ke folder pilihan Anda di komputer.
2. Buka aplikasi **Visual Studio Code**.
3. Di menu pojok kiri atas, klik **File** -> **Open Folder...** (atau di Mac: **File** -> **Open...**).
4. Pilih folder projek ini dan klik **Select Folder**.

### 2. Buka Terminal Terintegrasi VS Code
- Buka terminal internal dengan menekan tombol kombinasi `` Ctrl + ` `` (Backtick) di keyboard Anda, ATAU
- Klik menu **Terminal** di bagian menu bar atas VS Code, lalu klik **New Terminal**.

### 3. Pasang Dependensi Projek (Node Modules)
Jalankan perintah berikut di terminal untuk mengunduh semua paket pihak ketiga seperti React, Express, Motion, Tailwind CSS, dan Recharts:
```bash
npm install
```

### 4. Konfigurasi Variabel Lingkungan (.env)
Aplikasi ini sudah mengantongi berkas contoh bernama `.env.example`.
1. Di panel penjelajah berkas VS Code (sebelah kiri), buat berkas baru bernama `.env`.
2. Salin isi dari berkas `.env.example` ke dalam berkas `.env` baru tersebut:
```env
GEMINI_API_KEY="YOUR_ACTUAL_API_KEY_HERE"
APP_URL="http://localhost:3000"
```
*(Catatan: Anda bisa mengganti nilainya sesuai dengan kebutuhan API lokal Anda).*

### 5. Jalankan Aplikasi dalam Mode Pengembangan (Development)
Jalankan baris perintah ini di terminal VS Code:
```bash
npm run dev
```
Setelah berjalan, server lokal (Express + Vite) akan menyala dan terminal akan memunculkan informasi tautan. Anda dapat membuka aplikasi di peramban web (browser) favorit dengan mengakses alamat:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 🚀 Perintah Terminal yang Tersedia (Scripts)

Anda dapat mengeksekusi perintah-perintah berikut langsung di terminal projek:

| Perintah | Fungsi / Kegunaan |
| :--- | :--- |
| `npm run dev` | Menjalankan aplikasi dalam mode pengembangan lokal (Vite + Express) di port 3000. |
| `npm run build` | Membangun aset web static, lalu secara otomatis membundel logika berkas backend TypeScript ke `dist/server.cjs` menggunakan esbuild. |
| `npm run start` | Menjalankan bundel build produksi yang sudah dikompilasi (gunakan ini setelah menjalankan `npm run build`). |
| `npm run lint` | Melakukan pemeriksaan tipe statis pada berkas TypeScript (TypeScript compiler diagnostics). |
| `npm run clean` | Menghapus direktori `dist/` untuk memastikan kompilasi build berikutnya benar-benar bersih. |

---

## 🔌 Struktur Direktori Utama Projek

```text
├── assets/                  # Kumpulan gambar ikon dan logo aset static
├── data/                    # Penyimpanan fallback bank data lokal
├── src/
│   ├── components/          # Komponen UI utama (Dashboard, AdminPanel, Header, dll.)
│   │   ├── AdminPanel.tsx   # Panel admin lengkap, tempat unggah DPT & visual dashboard
│   │   ├── AuditTrail.tsx   # Komponen jejak log audit dan daftar verifikasi surat suara
│   │   ├── Dashboard.tsx    # Grafik batang recharts & daftar suara untuk Quick Count
│   │   └── VotingRoom.tsx   # Bilik suara utama dengan hitung mundur auto-logout 10s
│   ├── App.tsx              # Otak utama aplikasi yang merender navigasi dan mengelola API
│   ├── index.css            # Berkas impor global styles Tailwind CSS v4
│   ├── main.tsx             # Titik entri utama untuk React di sisi browser
│   └── types.ts             # Definisi tipe dan antarmuka TypeScript terpusat
├── .env.example             # Contoh templat variabel lingkungan produk
├── index.html               # Lembar HTML pemangku aplikasi web utama
├── package.json             # Konfigurasi dependensi npm dan instruksi build script
├── server.ts                # Server backend Express yang melayani API dan file statis
└── tsconfig.json            # Konfigurasi utama aturan sistem tipe TypeScript
```

---

## 🔧 Ekstensi VS Code yang Direkomendasikan
Untuk pengalaman coding dan membaca projek yang jauh lebih maksimal, kami sangat menyarankan Anda memasang ekstensi VS Code berikut (dapat dicari melalui ikon *Extensions* di sidebar kiri VS Code dengan mengetikkan nama di bawah):

1. **Tailwind CSS IntelliSense** (Oleh *Tailwind Labs*)
   - Membantu auto-complete kelas utility CSS langsung saat mengetik.
2. **Prettier - Code formatter** (Oleh *Prettier*)
   - Menata kerapian baris kode Anda agar konsisten setiap kali menyimpan berkas (`Ctrl + S`).
3. **ESLint** (Oleh *Microsoft*)
   - Menandai secara interaktif letak potensi kesalahan struktur sintaksis.
4. **TypeScript Nightly** (Oleh *Microsoft*)
   - Memberikan auto-complete yang komprehensif untuk mendeteksi tipe TypeScript.

---

## 📤 Panduan Upload Kode ke GitHub

Untuk menyimpan kode sumber aplikasi e-voting Anda dengan aman di cloud dan mempermudah deployment otomatis, ikuti langkah berikut untuk memasangnya ke platform **GitHub**:

### 1. Buat Repositori Baru di GitHub
1. Masuk ke akun Anda di [GitHub](https://github.com/).
2. Klik tombol **New** di samping kanan menu repositori.
3. Berikan nama repositori (contoh: `e-voting-osis`).
4. Pilih visibilitas repositori: **Private** (Sangat disarankan demi alasan keamanan token) atau **Public**.
5. Jangan centang "Add a README file", "Add .gitignore", atau memilih lisensi, karena file-file tersebut sudah disertakan.
6. Klik **Create repository**.

### 2. Inisialisasi dan Unggah via Terminal VS Code
Kembali ke VS Code, buka terminal terintegrasi, dan jalankan runtutan perintah ini secara berurutan:

```bash
# 1. Inisialisasi git lokal di folder projek (jika belum pernah diinisialisasi)
git init

# 2. Tambahkan semua berkas ke area pemantauan Git
git add .

# 3. Lakukan komit perdana (first commit)
git commit -m "feat: inisialisasi aplikasi e-voting OSIS lengkap"

# 4. Buat branch utama bernama main
git branch -M main

# 5. Hubungkan projek lokal dengan repositori kosong di GitHub Anda
# (Ganti USERNAME dan NAMA-REPOSITORI sesuai URL repositori GitHub Anda)
git remote add origin https://github.com/USERNAME/NAMA-REPOSITORI.git

# 6. Kirim seluruh kode ke repositori GitHub
git push -u origin main
```

*(Catatan: Folder `node_modules`, build produk `dist`, serta file kredensial rahasia `.env` tidak akan ikut diunggah karena sudah didaftarkan lewat aturan pengecualian otomatis di berkas `.gitignore`).*

---

## 🚀 Panduan Deploy ke Hosting Server (Production)

Karena aplikasi E-Voting OSIS ini merupakan aplikasi full-stack terintegrasi (**React SPA di sisi frontend + Express API di sisi backend server**), aplikasi ini tidak bisa dihosting di platform frontend murni seperti Netlify atau Vercel statis konvensional. Anda membutuhkan penyedia hosting Node.js penuh yang mendukung server aktif.

Berikut adalah 2 opsi penyedia cloud hosting gratis & andal yang sangat direkomendasikan:

### Opsi A: Deploy di Railway (Sangat Direkomendasikan & Praktis)
**Railway** mendukung arsitektur Node + Express dengan bundel langsung dari GitHub dan performa yang sangat cepat.

1. Buka situs [Railway.app](https://railway.app/) dan buat akun menggunakan login GitHub Anda.
2. Pada panel dashboard, klik tombol **New Project** -> pilih opsi **Deploy from GitHub repo**.
3. Cari dan pilih repositori `e-voting-osis` yang sudah Anda upload sebelumnya.
4. Klik **Deploy Now**.
5. Di menu **Settings** pada instansi layanan Anda di Railway:
   - Pilih tab **Variables** untuk menambahkan Kredensial lingkungan jika diperlukan (misalnya: `GEMINI_API_KEY`).
   - Aplikasi ini secara otomatis membaca entri build dan start dari `package.json` Anda (`npm run build` dan `npm start`), dan mengikat server ke port yang ditentukan secara dinamis (menggunakan `process.env.PORT`).
6. *PENTING (Guna Mencegah Reset Database)*: Karena container server bersifat sementara (*ephemeral*), data pemilih (DPT) dan suara akan tereset saat server melakukan restart atau build ulang. Untuk mengatasinya:
   - Klik tab **Data** atau tambahkan volume baru: klik **+ Add** -> **Volume** berkapasitas 1GB.
   - Atur jalur mount volume tersebut ke folder `/data` milik aplikasi. Langkah ini mengunci file `data/database.json` agar tersimpan permanen di cloud disk Anda.
7. Di bagian **Public Networking**, aktifkan opsi **Generate Domain** untuk mendapatkan URL aman (HTTPS) resmi aplikasi Anda yang siap disebarkan ke pemilih!

---

### Opsi B: Deploy di Render (Web Services)
**Render** adalah alternatif cloud hosting andal yang menawarkan paket gratis (*free tier*) untuk aplikasi server Node.js.

1. Buka situs [Render.com](https://render.com/) lalu lakukan pendaftaran akun baru menggunakan akun GitHub Anda.
2. Klik tombol **New +** di sisi kanan atas, kemudian pilih **Web Service**.
3. Di daftar repositori, pilih repositori `e-voting-osis` yang ingin Anda pasang di cloud.
4. Pada formulir konfigurasi Web Service, isi detail spesifikasi sebagai berikut:
   - **Name**: `e-voting-osis` (atau nama lain bebas)
   - **Environment / Runtime**: `Node`
   - **Region**: Pilih lokasi wilayah cloud server terdekat (misalnya Singapura atau Asia Tenggara jika tersedia)
   - **Branch**: `main`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start` (Perintah ini bertugas mengeksekusi `node dist/server.cjs` yang diproduksi oleh bundel esbuild)
5. Klik menu **Advanced**:
   - Tambahkan variabel lingkungan (**Environment Variables**) baru:
     - `NODE_ENV`: `production`
     - `GEMINI_API_KEY`: *(opsional, untuk asisten AI pendukung)*
   - Tambahkan **Disk Volume** baru agar data di folder `/data` tidak terhapus ketika server dimatikan sewaktu-waktu:
     - **Mount Path**: `/data`
     - **Size**: `1 GiB`
6. Klik **Create Web Service** di bagian paling bawah. Render akan mulai mengonfigurasi dan memasang modul aplikasi Anda secara instan.
7. Setelah log build menunjukkan status hijau dan sukses, Anda akan menerima alamat URL gratis berformat `https://e-voting-osis.onrender.com` di bagian atas dashboard Anda!

---

## 🤝 Dukungan Teknis & Komunitas
Aplikasi ini dikembangkan secara penuh menggunakan arsitektur modern yang ringan, cepat, dan sepenuhnya aman untuk dijalankan secara mandiri. Nikmati kemudahan pengelolaan demokrasi mini yang transparan di lingkungan organisasi maupun sekolah Anda!
