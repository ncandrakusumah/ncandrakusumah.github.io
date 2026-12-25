/*
 * Sistem animasi website: SUBTLE CINEMATIC MOTION.
 *
 * Pembagian tugas:
 *   motion.css : semua gerak (keyframes), kekuatannya diatur variabel per intensitas dan tema.
 *   motion.js  : menandai <html> dengan pengaturan pemilik, memasang lapisan efek, dan memutuskan
 *                kapan sesuatu bergerak (IntersectionObserver). Tidak ada perulangan per frame di sini.
 *
 * Aturan yang dijaga: hanya transform, translate, scale, rotate, dan opacity yang dianimasikan, tidak ada
 * perubahan ukuran, dan halaman tetap utuh bila file ini gagal dimuat, karena keadaan awal
 * "tersembunyi" hanya dipasang oleh skrip ini.
 */
(function (UPB) {
  'use strict';

  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 639.98px), (hover: none)');
  const el = UPB.utils.el;

  let settings = null;
  let revealer = null;
  let sleeper = null;
  let played = ''; // pengaturan pada pemutaran terakhir

  /* ---------- Pengaturan ---------- */
  /* Intensitas yang benar-benar dipakai. HP dibatasi sampai Medium; mode hemat data dan perangkat lemah memakai Low. */
  function level(motion) {
    if (!motion.enabled || calm.matches) return 'off';
    const weak = (navigator.connection && navigator.connection.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
    if (weak) return 'low';
    return small.matches && motion.intensity === 'high' ? 'medium' : motion.intensity;
  }

  function apply(motion) {
    settings = motion;
    const now = level(motion);
    root.dataset.motion = now;
    ['reveal', 'heroFloat', 'background', 'cardHover'].forEach(function (key) {
      root.setAttribute('data-motion-' + key.toLowerCase(), now !== 'off' && motion[key] ? 'on' : 'off');
    });
    root.setAttribute('data-motion-herostyle', motion.heroStyle);
    return now;
  }

  /* ---------- Lapisan efek di Hero ---------- */
  const PARTICLES = { low: 7, medium: 15, high: 22 };

  /* Angka semu yang selalu sama, supaya letak partikel tidak melompat saat Preview digambar ulang. */
  function spread(index, salt) { return ((index * 73 + salt * 37) % 101) / 100; }

  function particles(now) {
    const total = Math.round(PARTICLES[now] * (small.matches ? 0.6 : 1));
    return Array.from({ length: total }, function (unused, i) {
      const dot = el('i', { class: 'fx__dot' });
      const seconds = 9 + spread(i, 3) * 8;
      dot.style.cssText = '--x:' + (4 + spread(i, 1) * 92) + '%;--y:' + (30 + spread(i, 2) * 66) + '%;--size:' + (2 + Math.round(spread(i, 5) * 3)) +
        'px;--drift:' + Math.round(spread(i, 7) * 60 - 30) + 'px;--time:' + seconds.toFixed(1) + 's;--wait:-' + (spread(i, 9) * seconds).toFixed(1) + 's';
      return dot;
    });
  }

  function mountHero(hero, now) {
    const visual = hero.querySelector('.hero__visual');
    if (settings.background) {
      hero.prepend(el('div', { class: 'fx', 'aria-hidden': 'true' },
        el('i', { class: 'fx__aurora' }), el('i', { class: 'fx__sweep' }), el('i', { class: 'fx__streak fx__streak--1' }), el('i', { class: 'fx__streak fx__streak--2' }),
        el('i', { class: 'fx__geo fx__geo--1' }), el('i', { class: 'fx__geo fx__geo--2' }), el('i', { class: 'fx__geo fx__geo--3' }),
        particles(now)));
      if (visual) visual.prepend(el('div', { class: 'fx-halo', 'aria-hidden': 'true' }, el('i', {}), el('b', {}), el('b', {}), el('b', {})));
      // Percikan besar yang lembut di depan foto, supaya ada jarak antara depan, orangnya, dan latar.
      if (visual) visual.append(el('div', { class: 'fx-front', 'aria-hidden': 'true' }, [0, 1, 2, 3].slice(0, now === 'low' ? 2 : 4).map(function () { return el('i', {}); })));
    }
    const frame = visual && visual.querySelector('.portrait');
    const photo = frame && frame.querySelector('img');
    const cutout = photo && frame.classList.contains('portrait--cutout');
    // Browser menolak foto sebagai masker bila halaman dibuka langsung dari folder; kilaunya dilewati saja.
    if (photo && settings.background && !(cutout && location.protocol === 'file:')) {
      // Kilau yang melintas. Pada foto tanpa latar, kilaunya dipotong mengikuti siluet orangnya.
      const glint = el('i', { class: 'fx-glint', 'aria-hidden': 'true' }, el('b', {}));
      if (cutout) glint.style.setProperty('--photo', 'url("' + photo.src.replace(/["\\]/g, '\\$&') + '")');
      glint.style.transform = photo.style.transform;
      glint.style.transformOrigin = photo.style.transformOrigin;
      frame.append(glint);
    }
    if (settings.background && !small.matches && matchMedia('(pointer: fine)').matches) followPointer(hero);
  }

  /* Paralaks ringan: latar bergeser beberapa piksel mengikuti kursor. Hanya untuk mouse. */
  function followPointer(hero) {
    let queued = false;
    hero.addEventListener('pointermove', function (event) {
      if (queued || event.pointerType !== 'mouse') return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        const box = hero.getBoundingClientRect();
        hero.style.setProperty('--px', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
        hero.style.setProperty('--py', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
      });
    }, { passive: true });
  }

  /* ---------- Muncul saat digulir ---------- */
  // Urutan penting: elemen memakai aturan pertama yang cocok.
  const REVEALS = [
    ['.section__head', 'side'], ['.about__photo', 'side'], ['.timeline__item', 'line'],
    ['.spotlight__media, .section__body .empty', 'fade'], ['.browser', 'fade'],
    ['.project, .service, .skills__group, .quotes > li, .article, .checks li, .contact__rows > div, .section--contact .section__body > .links', 'up'],
    ['.about > div:last-child > *', 'up'], ['.footer .wrap', 'fade']
  ];

  function finish(node) {
    node.removeAttribute('data-reveal');
    node.classList.remove('is-in');
    node.style.removeProperty('--wait');
  }

  function watchReveals() {
    const seen = new Set();
    REVEALS.forEach(function (rule) {
      document.querySelectorAll('#app ' + rule[0].split(', ').join(', #app ')).forEach(function (node) {
        // Anak dari elemen yang sudah punya animasi tidak ikut dianimasikan, supaya geraknya tidak bertumpuk.
        if (seen.has(node) || node.parentElement.closest('[data-reveal]')) return;
        seen.add(node);
        node.dataset.reveal = rule[1];
        revealer.observe(node);
      });
    });
  }

  function createRevealer() {
    return new IntersectionObserver(function (entries) {
      let order = 0;
      entries.forEach(function (entry) {
        const node = entry.target;
        const above = entry.boundingClientRect.bottom < 0;
        if (!entry.isIntersecting && !above) return;
        revealer.unobserve(node);
        // Bagian yang sudah terlewati, misalnya setelah lompat dari menu, langsung tampil.
        if (above) { finish(node); return; }
        node.style.setProperty('--wait', Math.min(order, 5) * 80 + 'ms');
        order += 1;
        node.classList.add('is-in');
        node.addEventListener('animationend', function done(event) {
          if (event.target !== node) return;
          node.removeEventListener('animationend', done);
          // Garis dan bar tingkat bisa selesai sedikit lebih lambat dari elemennya.
          setTimeout(finish, 700, node);
        });
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.01 });
  }

  /* Fokus keyboard tidak boleh mendarat di elemen yang belum terlihat. */
  document.addEventListener('focusin', function (event) {
    const hidden = event.target.closest && event.target.closest('[data-reveal]:not(.is-in)');
    if (hidden) { if (revealer) revealer.unobserve(hidden); finish(hidden); }
  });

  /* ---------- Dipanggil setelah halaman digambar ---------- */
  function mount(motion, options) {
    if (revealer) revealer.disconnect();
    if (sleeper) sleeper.disconnect();
    const now = apply(motion);
    const key = JSON.stringify(motion) + now;
    // Preview digambar ulang setiap ketikan; gerak masuk hanya diputar sekali per pengaturan.
    const entrance = key !== played && !(options && options.quiet);
    played = key;
    root.classList.toggle('motion-entrance', entrance && now !== 'off');
    if (now === 'off') return;

    const hero = document.getElementById('hero');
    if (hero) mountHero(hero, now);
    if (entrance && motion.reveal && 'IntersectionObserver' in window) { revealer = createRevealer(); watchReveals(); }

    // Gerak yang berulang dihentikan selama bagiannya tidak terlihat.
    sleeper = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { entry.target.classList.toggle('is-resting', !entry.isIntersecting); });
    });
    document.querySelectorAll('.hero, .footer').forEach(function (node) { sleeper.observe(node); });

    // Menyambung gerak berulang dari titik yang sama, sehingga Preview tidak tersentak saat diketik.
    if (!entrance && document.getAnimations) {
      document.getAnimations().forEach(function (animation) {
        const timing = animation.effect && animation.effect.getTiming();
        if (timing && timing.iterations === Infinity && animation.timeline === document.timeline) animation.startTime = 0;
      });
    }
  }

  /*
   * Pergantian halus antara dua keadaan halaman (tema, detail proyek) lewat View Transitions.
   * Browser yang belum mendukung langsung menjalankan perubahannya.
   */
  function transition(update, kind) {
    if (!document.startViewTransition || document.hidden || !settings || level(settings) === 'off') { update(); return; }
    root.dataset.transition = kind;
    const running = document.startViewTransition(update);
    running.ready.catch(function () { /* dilewati browser; perubahannya tetap dijalankan */ });
    // Pengunjung yang sudah menyentuh layar atau menekan tombol tidak perlu menunggu transisi selesai.
    const skip = function () { running.skipTransition(); };
    addEventListener('pointerdown', skip, true);
    addEventListener('keydown', skip, true);
    running.finished.finally(function () {
      removeEventListener('pointerdown', skip, true);
      removeEventListener('keydown', skip, true);
      if (root.dataset.transition === kind) delete root.dataset.transition;
    });
  }

  /* Hasil filter proyek muncul lembut. */
  function enter(node) {
    if (!settings || level(settings) === 'off' || !settings.reveal || !node.animate) return;
    node.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: 'ease-out' });
  }

  // Pengunjung mengubah setelan gerak di perangkatnya selagi halaman terbuka.
  calm.addEventListener('change', function () {
    if (!settings) return;
    document.querySelectorAll('[data-reveal]').forEach(finish);
    document.querySelectorAll('.fx, .fx-halo, .fx-front, .fx-glint').forEach(function (node) { node.remove(); });
    mount(settings, { quiet: true });
  });

  UPB.motion = { mount: mount, transition: transition, enter: enter };
})(window.UPB);
