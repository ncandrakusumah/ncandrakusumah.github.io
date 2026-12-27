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
    if (e.target.closest('nav a')) setMenu(false);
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
})();
