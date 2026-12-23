# Universal Portfolio Builder 1.0.0

Website portofolio statis yang bisa diatur sendiri lewat dashboard, tanpa menulis kode, tanpa server, dan tanpa proses build.

- **`index.html`** adalah website yang dilihat pengunjung.
- **`customizer.html`** adalah dashboard untuk mengubah isi dan tampilannya.

## Mulai cepat

1. Jalankan website di komputer Anda: [docs/installation.md](docs/installation.md)
2. Isi dan atur tampilannya: [docs/customization.md](docs/customization.md)
3. Publikasikan ke GitHub Pages: [docs/deployment.md](docs/deployment.md)

## Yang paling penting dipahami

**Simpan Perubahan di Customizer hanya menyimpan Draft di browser yang sedang Anda pakai.** Pengunjung dan perangkat lain tidak melihatnya. Website publik berubah setelah Anda menekan **Publikasikan** (langsung ke GitHub), atau menjalankan **Export Publish Package** dan mengunggah hasilnya.

Data browser bisa hilang, misalnya saat Anda menghapus data situs. Unduh backup secara rutin.

Customizer bukan sistem login dan bukan sistem multi-user. Siapa pun yang membuka `customizer.html` hanya mengubah Draft di browsernya sendiri, bukan website Anda.

## Fitur

- 14 bagian website yang bisa diaktifkan, diurutkan, dan diisi
- 3 tema, warna kustom, dan variasi layout untuk 9 area
- Manajemen Proyek dengan 12 kategori, galeri, pencarian, filter, dan halaman detail
- Upload gambar JPG, PNG, dan WebP dengan kompresi otomatis
- Publikasi sekali klik ke GitHub dengan token milik Anda
- Backup, Restore, Export Publish Package, dan Reset to Default

## Isi awal

`data/site-data.js` berisi contoh lengkap sesuai desain awal. Untuk memulai dari konfigurasi netral, tekan **Reset to Default** di Customizer, atau ganti isi file itu dengan `window.UPB_SITE_DATA = {};`.

## Struktur folder

```text
├── index.html              website publik
├── customizer.html         dashboard
├── data/site-data.js       isi website yang dilihat pengunjung
├── assets/
│   ├── css/                style, responsive, layouts, themes, customizer
│   ├── js/                 lihat tabel di bawah
│   ├── fonts/              font lokal dan lisensinya
│   ├── icons/
│   └── images/             profile, projects, placeholders
└── docs/                   panduan
```

| File di `assets/js/` | Tugas |
|---|---|
| `config.js` | Versi, kategori, daftar bagian, nilai awal, dan teks website |
| `utils.js` | Pembuatan elemen yang aman, pemeriksaan alamat, tanggal |
| `schema.js` | Merapikan dan memeriksa data |
| `icons.js` | Ikon garis dan logo media sosial |
| `media.js` | Menampilkan, memeriksa, dan mengompres gambar |
| `theme.js` | Tema, warna, dan kontras |
| `seo.js` | Judul, deskripsi, dan Open Graph |
| `sections.js`, `portfolio.js` | Bagian website, kartu, filter, dan detail proyek |
| `app.js` | Menjalankan website dan mode Preview |
| `storage.js` | Draft di LocalStorage dan IndexedDB |
| `customizer*.js` | Kerangka, form, dan panel dashboard |
| `project-manager.js` | Pengelolaan proyek |
| `publish.js` | Publikasi langsung ke GitHub |
| `backup-restore.js`, `zip.js` | Backup, Restore, Export, dan Reset |

Bila Anda menambah file baru ke website, daftarkan juga di `SITE_FILES` atau `CUSTOMIZER_FILES` dalam `backup-restore.js` supaya ikut terbawa saat Export.

## Browser

Versi awal diuji otomatis di Chromium, Firefox, dan WebKit (mesin Safari). Tampilan baru sesuai mockup baru diuji di Chromium.

## Lisensi ikon

Logo media sosial berasal dari Simple Icons (CC0). Merek tetap milik pemiliknya masing-masing.

## Lisensi font

Semua font memakai SIL Open Font License. Teks lisensinya ada di `assets/fonts/`.
