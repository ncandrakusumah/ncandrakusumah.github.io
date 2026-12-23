# Panduan instalasi

Tidak ada yang perlu dipasang selain browser. Komputer lebih nyaman daripada HP untuk langkah ini.

## 1. Ekstrak ZIP

Ekstrak file ZIP. Anda mendapat folder `universal-portfolio-builder` yang berisi `index.html` dan `customizer.html`.

## 2. Buka

### Cara termudah: klik dua kali

Klik dua kali `customizer.html`. Anda langsung bisa mengedit dan menyimpan Draft.

Batasannya: di beberapa browser, Export hanya menghasilkan paket pembaruan (data dan gambar), bukan website lengkap. Customizer memberi tahu bila ini terjadi.

### Cara yang disarankan: server lokal

Semua fitur tersedia lewat server lokal. Pilih salah satu.

**Python**, sudah ada di banyak komputer Mac dan Linux. Buka terminal di dalam folder tadi, lalu jalankan:

```bash
python3 -m http.server 8000
```

Di Windows, perintahnya biasanya `py -m http.server 8000`.

Buka `http://localhost:8000/customizer.html`. Untuk berhenti, tekan `Ctrl + C` di terminal.

**Visual Studio Code**: pasang ekstensi Live Server, buka foldernya, lalu klik **Go Live**.

### Tanpa komputer sendiri

Unggah dulu website kosong ke GitHub Pages dengan [panduan deployment](deployment.md), lalu buka `customizer.html` dari alamat website Anda.

## Selalu pakai alamat yang sama

Draft tersimpan per browser dan per alamat. Draft di `localhost:8000` tidak muncul di `localhost:3000`, di alamat GitHub Pages, atau saat file dibuka langsung dari folder. Untuk pindah, pakai **Download Backup** di tempat lama dan **Restore** di tempat baru.

## Masalah yang sering muncul

| Gejala | Yang bisa dicoba |
|---|---|
| Halaman kosong | Pastikan ZIP sudah diekstrak, bukan dibuka dari dalam ZIP |
| Preview tidak muncul | Pastikan `index.html` dan `customizer.html` berada di folder yang sama |
| "Browser ini menolak penyimpanan" | Keluar dari mode privat dan izinkan data situs |
| "Penyimpanan browser penuh" | Hapus gambar yang tidak dipakai, lalu Simpan lagi |
| `Address already in use` | Ganti `8000` dengan angka lain, misalnya `8080` |
