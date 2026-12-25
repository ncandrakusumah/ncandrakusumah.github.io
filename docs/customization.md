# Panduan customization

Buka `customizer.html`. Di komputer, pengaturan ada di tengah dan Preview di kanan. Di HP, ketuk **Menu** untuk berpindah panel dan **Preview** untuk melihat hasilnya.

## Tombol utama

| Tombol | Fungsinya |
|---|---|
| **Simpan Perubahan** | Menyimpan Draft di browser ini. Bisa juga dengan `Ctrl + S` atau `Cmd + S` |
| **Publikasikan** | Menyimpan, lalu mengirim isi website ke GitHub. Butuh token, lihat [deployment.md](deployment.md) |
| **Batal** | Membuang semua perubahan sejak simpanan terakhir |
| **Reset** | Mengembalikan panel yang sedang dibuka ke awal. Masih bisa dibatalkan sebelum disimpan |

Status di bagian atas menunjukkan keadaan Anda: *Belum disimpan*, *Draft tersimpan, belum dipublikasikan*, atau *Sama dengan website publik*.

## Panel

**Overview.** Enam kartu pintasan dan daftar langkah yang belum selesai. Mulailah dari sini.

**Identitas & Profil.** Nama, inisial logo, jabatan, judul utama, tagline, deskripsi, lokasi, dan logo. Pada **Judul utama**, setiap Enter membuat baris baru dan baris terakhir memakai warna aksen. **Profesi** tampil sebagai label di atasnya.

**Foto Profil.** Unggah foto, lalu geser, perbesar, dan pilih rasionya. Foto asli tidak dipotong, jadi posisinya bisa diubah kapan saja. Foto PNG atau WebP transparan otomatis tampil tanpa bingkai seperti di desain awal; aturannya ada di **Foto tanpa latar**. Selama belum ada foto, website menampilkan inisial nama.

**Tema & Warna.** Tiga tema dengan dua warna yang bisa diganti. Setiap tema mengingat warnanya sendiri. Bila warna pilihan sulit dibaca sebagai teks, teksnya otomatis disesuaikan. **Reset Theme** mengembalikan warna asli tema yang sedang dipakai.

**Layout.** Susunan Hero, navigasi, proyek, dan bagian lain. Untuk Hero **Full Background Image**, gambar latar bisa diunggah di panel yang sama. Pada Hero **Split**, gambar itu tampil samar di Tema A. Tombol **Customize** di menu website juga diatur di sini. Perbedaan layout About terlihat setelah ada foto profil.

**Kelola Section.** Aktifkan, matikan, dan urutkan bagian dengan menyeret atau tombol panah. Klik nama bagian untuk mengubah judul dan isinya, seperti pengalaman, keahlian, layanan, testimoni, dan artikel. Angka statistik ada di dalam **Hero**. Daftar unggulan, gambar, dan tautan video ada di dalam **Education**. Bagian yang masih kosong tidak tampil ke pengunjung.

**Manajemen Proyek.** Lihat bagian berikutnya.

**Media Sosial** dan **Kontak.** Tautan profil, email, telepon, dan tombol tambahan.

**SEO & Metadata.** Judul dan deskripsi di mesin pencari, alamat website, gambar saat tautan dibagikan, serta bahasa tombol dan tanggal. Isi **Alamat website** sebelum Export.

**Backup & Restore.** Publikasi ke GitHub, Export, backup, restore, dan Reset to Default.

Tombol bulan atau matahari di kanan atas mengganti dashboard antara mode gelap dan terang. Tampilan website tidak ikut berubah.

## Tampilan di HP

- **Website:** foto tampil di atas, menu dibuka lewat ikon garis tiga, dan kategori proyek bisa digeser ke samping. Nama menu bawaan (Home, Projects, dan seterusnya) otomatis tampil dalam Bahasa Indonesia di menu HP. Nama yang Anda ubah sendiri dipakai apa adanya.
- **Pilih Tema Cepat** di menu HP hanya mengubah tampilan pengunjung itu, sampai tabnya ditutup. Matikan di **Layout → Navigasi** bila tidak diperlukan.
- **Customizer:** geser tab ikon di atas untuk pindah panel, atau buka ikon garis tiga untuk semua menu. Ikon mata membuka Preview. Sakelar gelap atau terang ada di dalam menu.

## Mengelola proyek

1. Klik **Add Project**, atau pilih langsung kategorinya.
2. Isi judul. Kolom lain opsional.
3. Tambahkan thumbnail dan galeri, paling banyak 12 gambar. Tanpa thumbnail, gambar galeri pertama dipakai.
4. Pilih **Halaman detail** atau **Kartu** untuk melihat hasilnya, lalu simpan.

Hal lain yang berguna:

- Tandai **Jadikan featured** supaya proyek muncul di Featured Projects.
- Proyek yang sama bisa muncul di Featured, Creative Portfolio, dan bagian kategorinya. Matikan bagian yang tidak Anda perlukan di Kelola Section.
- Hasil duplikasi disembunyikan dulu sampai Anda menampilkannya.
- Kosongkan pencarian dan filter untuk mengubah urutan.
- Di website publik, pencarian dan filter muncul mulai dari 4 proyek.
- Alamat halaman proyek dibuat saat pertama disimpan dan tidak berubah saat judul diganti.

## Gambar

JPG, PNG, atau WebP, paling besar 10 MB per file. Gambar dikecilkan otomatis, dan data tersembunyi seperti lokasi GPS dihapus. Isi **Teks alternatif** untuk pengunjung yang memakai pembaca layar.

## Backup dan pindah perangkat

1. Di perangkat lama: **Backup & Restore → Download Backup**.
2. Pindahkan file `.json` ke perangkat baru.
3. Di perangkat baru: **Restore**, periksa Preview, lalu **Simpan Perubahan**.

File backup tidak dikunci. Simpan di tempat yang hanya bisa Anda buka.

**Reset to Default** menghapus semua data di browser, langsung tersimpan, dan tidak bisa dibatalkan. Unduh backup lebih dulu.

## Privasi

Semua yang Anda isi ikut masuk ke file website saat Publikasikan atau Export, termasuk proyek yang disembunyikan dan nomor telepon yang tidak ditampilkan. Jangan menyimpan kata sandi, data pribadi yang rahasia, atau pekerjaan yang belum boleh diketahui orang lain.

## Animasi

Buka **Customizer → Animasi**.

- **Animasi** menghentikan semua gerakan sekaligus, termasuk di dashboard.
- **Intensitas**: Rendah, Sedang (bawaan), atau Tinggi. Di HP, Tinggi otomatis menjadi Sedang.
- **Gaya gerak foto Hero**: Sinematik (bawaan), Mengambang, atau Zoom.
- **Foto Hero bergerak**, **Efek latar**, **Muncul saat digulir**, dan **Efek kartu** bisa dimatikan satu per satu.

Pengunjung yang memilih "kurangi gerakan" di perangkatnya selalu melihat halaman diam. Tema C sengaja tanpa cahaya dan partikel.

Untuk pengembang: gerakannya ada di `assets/css/motion.css`, pengaturan waktunya di `assets/js/motion.js`.
