# Panduan deployment GitHub Pages

Anda memerlukan akun GitHub dan sebaiknya komputer, karena mengunggah folder dari HP sulit. Nama menu GitHub di bawah ini sesuai dokumentasi GitHub akhir 2026 dan bisa berubah.

## Pertama kali

### 1. Buat repository

1. Di GitHub, buat repository baru.
2. Tentukan namanya:

| Nama repository | Alamat website |
|---|---|
| `namaanda.github.io` (sesuai nama akun, huruf kecil) | `https://namaanda.github.io/` |
| Nama lain, misalnya `portofolio` | `https://namaanda.github.io/portofolio/` |

3. Pilih **Public**. Di akun GitHub gratis, Pages hanya tersedia untuk repository publik.

Isi repository publik bisa dilihat siapa saja, termasuk proyek yang Anda sembunyikan di website.

### 2. Siapkan file

1. Di Customizer, isi **SEO & Metadata → Alamat website** dengan alamat dari tabel di atas, lalu **Simpan Perubahan**.
2. Buka **Backup & Restore** dan klik **Export Publish Package**.
3. Ekstrak ZIP yang terunduh.

### 3. Unggah

1. Di halaman repository, klik **Add file → Upload files**. Di repository yang masih kosong, pilih tautan untuk mengunggah file yang sudah ada.
2. Buka folder hasil ekstrak, pilih **semua isinya**, lalu seret ke halaman GitHub. Yang diunggah adalah isinya, bukan foldernya: `index.html` harus berada di tingkat paling atas.
3. Tunggu sampai semua file selesai, lalu simpan dengan tombol hijau di bawah.

GitHub menerima paling banyak 100 file sekali unggah dan 25 MiB per file. Bila paket Anda lebih dari 100 file, unggah `assets/images` dalam beberapa tahap.

### 4. Aktifkan Pages

1. Buka **Settings → Pages** di repository.
2. Di **Build and deployment**, bagian **Source**, pilih **Deploy from a branch**.
3. Pilih branch `main`, folder `/(root)`, lalu **Save**.

Website biasanya muncul dalam waktu sampai 10 menit.

## Memperbarui website

1. Ubah isi di Customizer, lalu **Simpan Perubahan**.
2. **Export Publish Package**, lalu ekstrak.
3. Unggah semua isinya ke repository yang sama. File dengan nama sama otomatis ditimpa.
4. Tunggu sampai 10 menit, lalu muat ulang website.

Setelah berhasil, status di Customizer berubah menjadi *Sama dengan website publik* begitu halamannya dimuat ulang.

Gambar yang tidak dipakai lagi tetap ada di repository. Untuk menghapusnya, buka filenya di GitHub, lalu pilih hapus. Riwayat repository tetap menyimpan versi lamanya.

## Mengedit dari alamat website

Bila **Sertakan Customizer** aktif saat Export, dashboard tersedia di alamat website Anda ditambah `customizer.html`. Di perangkat baru, Customizer memuat isi website publik sebagai titik awal.

Orang lain yang menemukan alamat itu bisa membukanya, tetapi hanya mengubah browser mereka sendiri. Matikan pilihan tersebut bila Anda tidak ingin menyertakannya. Bila sebelumnya sudah terunggah, hapus juga `customizer.html` dari repository.

## Memeriksa pratinjau tautan

Kirim alamat website ke diri Anda sendiri di WhatsApp. Bila gambar tidak muncul, periksa **Alamat website** di SEO & Metadata, lalu Export dan unggah lagi. Aplikasi pesan sering menyimpan pratinjau lama, jadi perubahan bisa terlambat terlihat.

## Masalah yang sering muncul

| Gejala | Penyebab yang paling mungkin |
|---|---|
| Halaman 404 | Pages belum aktif, belum selesai, atau `index.html` berada di dalam folder lain |
| Isi masih contoh awal | Yang diunggah adalah source code, bukan hasil Export |
| Isi masih versi lama | Tunggu sampai 10 menit, lalu muat ulang |
| Gambar tidak muncul | Folder `assets/images` belum terunggah seluruhnya |

## Hosting lain

Isi Publish Package adalah website statis biasa, jadi bisa dipasang di layanan hosting statis mana pun. Unggah semua isinya ke folder utama website.
