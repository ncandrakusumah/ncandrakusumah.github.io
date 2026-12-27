/* Halaman utama CanVerse: menu, detail produk, dan pencarian. */
(function () {
  'use strict';
  const semua = function (s, akar) { return Array.from((akar || document).querySelectorAll(s)); };
  const atas = document.querySelector('.atas');
  const bukaMenu = document.querySelector('.buka-menu');
  const grup = semua('.grup > button');

  /* ---------- Menu ---------- */
  function tutupGrup(kecuali) {
    grup.forEach(function (b) { if (b !== kecuali) b.setAttribute('aria-expanded', 'false'); });
  }
  function setMenu(buka) {
    atas.classList.toggle('menu-buka', buka);
    bukaMenu.setAttribute('aria-expanded', String(buka));
    if (!buka) tutupGrup();
  }
  grup.forEach(function (b) {
    b.addEventListener('click', function () {
      tutupGrup(b);
      b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
    });
  });
  bukaMenu.addEventListener('click', function () { setMenu(!atas.classList.contains('menu-buka')); });
  document.addEventListener('click', function (e) {
    if (e.target.closest('#menu a')) setMenu(false);
    else if (!e.target.closest('.atas')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    const terbuka = grup.find(function (b) { return b.getAttribute('aria-expanded') === 'true'; });
    if (terbuka) { tutupGrup(); terbuka.focus(); }
    else if (atas.classList.contains('menu-buka')) { setMenu(false); bukaMenu.focus(); }
  });

  /* ---------- Dialog: alamat #edu membuka <dialog id="d-edu"> ---------- */
  function sesuaikan() {
    const dialog = document.getElementById('d-' + location.hash.slice(1));
    semua('dialog[open]').forEach(function (d) { if (d !== dialog) { d.dataset.ganti = '1'; d.close(); } });
    if (dialog && !dialog.open) { dialog.showModal(); dialog.scrollTop = 0; }
  }
  semua('dialog').forEach(function (d) {
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'tombol-bulat d-tutup';
    x.setAttribute('aria-label', 'Tutup');
    x.innerHTML = '<svg class="ik"><use href="#i-tutup"/></svg>';
    x.addEventListener('click', function () { d.close(); });
    d.prepend(x);
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () {
      if (d.dataset.ganti) { delete d.dataset.ganti; return; }
      history.replaceState(null, '', location.pathname + location.search);
    });
  });
  window.addEventListener('hashchange', sesuaikan);
  sesuaikan();

  /* ---------- Pencarian ---------- */
  const daftar = [
    ['CanVerse School World', '#school-world', 'metaverse 3d virtual kampus avatar'],
    ['CanVerse Edu', '#edu', 'sekolah guru siswa lms manajemen'],
    ['CanVerse CBT', '#cbt', 'ujian tes soal komputer safe exam browser'],
    ['CanVerse Edu AutoSchedule', '#autoschedule', 'jadwal pelajaran rotasi blok guru'],
    ['CanVerse CMS', '#cms', 'website yayasan ppdb murid baru berita'],
    ['CanVerse NEST', '#nest', 'keluarga data warga rt desa kabupaten'],
    ['CanVerse AI Studio', '#ai-studio', 'kecerdasan buatan kreatif'],
    ['Virtual Tour SMKN 1 Garut', 'https://tour.smknegeri1garut.sch.id/', 'tur 360 panorama sekolah'],
    ['Tentang Founder', '#founder', 'candra kusumah pendiri'],
    ['Portofolio Candra', 'https://ncandrakusumah.canverse.my.id/', 'karya proyek profil'],
    ['Kolaborasi', '#kolaborasi', 'kontak email hubungi kerja sama']
  ];
  const cari = document.getElementById('d-cari');
  const q = document.getElementById('q');
  const hasil = document.getElementById('hasil');
  function tampil() {
    const kata = q.value.toLowerCase().trim().split(/\s+/);
    const cocok = daftar.filter(function (d) {
      const teks = (d[0] + ' ' + d[2]).toLowerCase();
      return kata.every(function (k) { return teks.includes(k); });
    });
    hasil.replaceChildren.apply(hasil, cocok.map(function (d) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = d[1];
      a.textContent = d[0];
      li.append(a);
      return li;
    }));
    document.getElementById('kosong').textContent = cocok.length ? '' : 'Tidak ada yang cocok. Coba kata lain.';
  }
  q.addEventListener('input', tampil);
  hasil.addEventListener('click', function (e) {
    if (e.target.closest('a')) { cari.dataset.ganti = '1'; cari.close(); }
  });
  document.querySelector('.buka-cari').addEventListener('click', function () {
    setMenu(false);
    q.value = '';
    tampil();
    cari.showModal();
    q.focus();
  });

  /* ---------- Menu bawah: tandai bagian yang sedang dilihat ---------- */
  const bawah = semua('.bawah a[href^="#"]');
  const bagian = ['utama', 'produk', 'founder'].map(function (id) { return document.getElementById(id); });
  let antre = false;
  function tandai() {
    antre = false;
    const batas = innerHeight * 0.45;
    let kini = 'utama';
    bagian.slice(1).forEach(function (b) { if (b.getBoundingClientRect().top < batas) kini = b.id; });
    bawah.forEach(function (a) { a.classList.toggle('aktif', a.hash === '#' + kini); });
  }
  addEventListener('scroll', function () { if (!antre) { antre = true; requestAnimationFrame(tandai); } }, { passive: true });
  tandai();

  /* ---------- Animasi saat digulir ---------- */
  const tenang = matchMedia('(prefers-reduced-motion: reduce)');
  function hitung(b) {
    const akhir = Number(b.dataset.angka);
    const ekor = b.textContent.replace(/^\d+/, '');
    const mulai = performance.now();
    (function langkah(t) {
      const p = Math.min(1, Math.max(0, t - mulai) / 1400);
      b.textContent = Math.round(akhir * (1 - Math.pow(1 - p, 3))) + ekor;
      if (p < 1) requestAnimationFrame(langkah);
    })(mulai);
  }
  if (!tenang.matches && 'IntersectionObserver' in window) {
    const pantau = new IntersectionObserver(function (entri) {
      entri.forEach(function (e) {
        if (!e.isIntersecting) return;
        pantau.unobserve(e.target);
        e.target.classList.add('tampil');
        const angka = e.target.querySelector('[data-angka]');
        if (angka) hitung(angka);
        // Setelah selesai, kelas dilepas supaya efek hover kembali normal.
        setTimeout(function () { e.target.classList.remove('anim', 'tampil'); e.target.style.removeProperty('--tunda'); }, 2600);
      });
    }, { threshold: 0.12 });
    semua('.judul-baris, .kartu, .founder-foto, .founder-teks > *, .angka > .judul, .angka li, .ajakan').forEach(function (el) {
      const urut = Array.from(el.parentElement.children).indexOf(el);
      el.style.setProperty('--tunda', (el.matches('.kartu, .angka li, .founder-teks > *') ? urut * 0.09 : 0) + 's');
      el.classList.add('anim');
      pantau.observe(el);
    });
  }

  /* ---------- Bintang di pembuka: berhenti saat tidak terlihat ---------- */
  const kanvas = document.querySelector('.bintang');
  const g = kanvas.getContext('2d');
  let titik = [];
  let lebar = 0;
  let tinggi = 0;
  let terlihat = true;
  let jalan = 0;
  function ukur() {
    const d = Math.min(devicePixelRatio || 1, 2);
    lebar = kanvas.clientWidth;
    tinggi = kanvas.clientHeight;
    kanvas.width = lebar * d;
    kanvas.height = tinggi * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    titik = Array.from({ length: Math.min(70, Math.round(lebar / 18)) }, function (_, i) {
      return { x: Math.random() * lebar, y: Math.random() * tinggi, r: 0.5 + Math.random() * 1.3, v: 4 + Math.random() * 10, f: Math.random() * 6.3, w: i % 5 ? '#BFE0FF' : '#FFB45C' };
    });
    gambar(0);
  }
  function gambar(t) {
    g.clearRect(0, 0, lebar, tinggi);
    titik.forEach(function (p) {
      const y = tinggi - (((tinggi - p.y) + t / 1000 * p.v) % tinggi);
      g.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t / 1400 + p.f));
      g.fillStyle = p.w;
      g.beginPath();
      g.arc(p.x, y, p.r, 0, 6.3);
      g.fill();
    });
  }
  function putar(t) { gambar(t); jalan = requestAnimationFrame(putar); }
  function atur() {
    cancelAnimationFrame(jalan);
    if (terlihat && !tenang.matches && !document.hidden) jalan = requestAnimationFrame(putar);
  }
  ukur();
  let ukuran;
  addEventListener('resize', function () { clearTimeout(ukuran); ukuran = setTimeout(function () { if (kanvas.clientWidth !== lebar || kanvas.clientHeight !== tinggi) ukur(); }, 150); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { terlihat = e[0].isIntersecting; atur(); }).observe(kanvas);
  document.addEventListener('visibilitychange', atur);
  tenang.addEventListener('change', atur);
  atur();
})();
