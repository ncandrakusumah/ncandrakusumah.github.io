/*
 * Menjalankan website publik: membaca data, menggambar bagian, navigasi, dan meta SEO.
 * Tambahkan ?preview=1 pada alamat untuk melihat juga bagian yang masih kosong.
 */
(function (UPB) {
  'use strict';

  const el = UPB.utils.el;

  const inPreview = window.name === 'upb-preview' && window.parent !== window;
  /* Lencana Baru hilang setelah Customizer pernah dibuka di browser ini. */
  function isNewHere() {
    try { return !localStorage.getItem('upb:customizer-seen'); } catch (error) { return false; }
  }
  let navObserver = null;
  let rendered = false;
  let current = null; // hasil gambar terakhir, dipakai halaman detail

  const NAV_ICONS = {
    hero: 'home', featured: 'layers', portfolio: 'image', services: 'briefcase', about: 'user', articles: 'article', contact: 'mail',
    education: 'graduation', experience: 'clock', skills: 'trophy', testimonials: 'star', 'digital-products': 'monitor', 'ai-studio': 'star'
  };
  const THEME_LABELS = { executive: ['A', 'Dark Premium'], creative: ['B', 'Creative'], minimal: ['C', 'Minimal'] };

  /* Website tetap berjalan bila modul animasi tidak termuat. */
  function smooth(update, kind) {
    if (UPB.motion) UPB.motion.transition(update, kind);
    else update();
  }

  /* Satu baris menu. Di layar kecil: ikon, nama Indonesia, dan daftar proyek yang bisa dibuka. */
  function navItem(section, config, t) {
    const compactName = t.navNames[section.navLabel] || section.navLabel;
    const same = compactName === section.navLabel;
    const row = el('a', { href: '#' + section.id }, UPB.icons.get(NAV_ICONS[section.id]),
      same ? section.navLabel : [el('span', { class: 'only-wide' }, section.navLabel), el('span', { class: 'only-compact' }, compactName)]);
    const projects = section.id === 'featured' ? UPB.portfolio.select(config, section).slice(0, 6) : [];
    if (!projects.length) return el('li', {}, row);
    const list = el('ul', { id: 'nav-projects', class: 'nav__sub', hidden: true }, projects.map(function (project) {
      return el('li', {}, el('a', { href: '#project-' + project.slug }, project.title));
    }));
    const expand = el('button', {
      type: 'button', class: 'nav__expand', 'aria-expanded': 'false', 'aria-controls': 'nav-projects', 'aria-label': t.showProjects,
      on: { click: function () { list.hidden = !list.hidden; expand.setAttribute('aria-expanded', String(!list.hidden)); } }
    }, UPB.icons.get('chevron'));
    return el('li', { class: 'has-sub' }, row, expand, list);
  }

  /* Pilih Tema Cepat: hanya mengubah tampilan untuk pengunjung ini. */
  function themePicker(config, t) {
    const active = UPB.theme.visitorTheme(config) || config.theme.id;
    const buttons = UPB.config.THEMES.map(function (id) {
      return el('button', {
        type: 'button', class: 'quick-theme', 'aria-pressed': String(id === active), on: {
          click: function () {
            UPB.theme.chooseVisitorTheme(id);
            smooth(function () { UPB.theme.apply(config, id); }, 'theme');
            buttons.forEach(function (button) { button.setAttribute('aria-pressed', String(button === buttons[UPB.config.THEMES.indexOf(id)])); });
          }
        }
      }, el('span', { class: 'quick-theme__art', 'data-art': id }), el('strong', {}, t.themeName + ' ' + THEME_LABELS[id][0]), el('span', {}, THEME_LABELS[id][1]));
    });
    return el('div', { class: 'quick-themes', role: 'group', 'aria-labelledby': 'quick-themes-title' },
      el('p', { id: 'quick-themes-title', class: 'quick-themes__title' }, t.quickTheme),
      el('div', { class: 'quick-themes__grid' }, buttons), el('p', { class: 'quick-themes__note' }, t.quickThemeNote));
  }

  function renderHeader(config, items, t) {
    const identity = config.identity;
    const name = identity.brandName || identity.fullName;

    // Tombol ke dashboard, hanya bila diaktifkan di Layout.
    const customize = config.layout.customizeButton && el('a', { class: 'button button--small nav__customize', href: 'customizer.html' }, UPB.icons.get('gear'),
      el('span', { class: 'only-wide' }, t.customize), el('span', { class: 'only-compact' }, t.customizeFull),
      isNewHere() && el('span', { class: 'only-compact nav__badge' }, t.badgeNew));
    if (customize && inPreview) customize.addEventListener('click', function (event) { event.preventDefault(); });
    const hasNav = items.length > 0 || Boolean(customize);

    const nav = el('nav', { id: 'site-nav', class: 'nav', 'aria-label': t.mainNav },
      el('ul', { class: 'nav__list' }, items.map(function (section) { return navItem(section, config, t); }),
        customize && el('li', { class: 'nav__tool' }, customize)),
      config.layout.themePicker && themePicker(config, t));
    const toggle = el('button', { type: 'button', class: 'nav-toggle nav-toggle--icon', 'aria-expanded': 'false', 'aria-controls': 'site-nav', 'aria-label': t.menu }, UPB.icons.get('menu'));
    // Logo persegi tidak memuat nama, jadi di layar kecil nama tampil di sampingnya.
    const logo = UPB.media.resolve(config, identity.logo);
    const square = logo && logo.width && logo.width / logo.height < 1.4;

    const header = el('header', { class: 'site-header' },
      el('div', { class: 'site-header__bar' },
        el('a', { class: 'brand', href: '#top' },
          UPB.media.image(config, identity.logo, { alt: name, eager: true, class: 'brand__logo', fallback: function () { return [identity.monogram && el('span', { class: 'brand__mark', 'aria-hidden': 'true' }, identity.monogram), el('span', {}, name)]; } }),
          square && el('span', { class: 'only-compact', 'aria-hidden': 'true' }, name)),
        hasNav && toggle, hasNav && nav));
    return { header: header, nav: nav, toggle: toggle, hasNav: hasNav };
  }

  function setupNavigation(parts, t, alwaysCompact) {
    const header = parts.header;
    // Tinggi header berbeda per layout dan tema; CSS memakainya untuk posisi menu dan gulir.
    function syncHeight() {
      document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
    }
    if (navObserver) navObserver.disconnect();
    navObserver = new ResizeObserver(function () { fit(); syncHeight(); });
    document.documentElement.classList.remove('nav-open');
    if (!parts.hasNav) { navObserver.observe(header); return; }
    const nav = parts.nav;
    const toggle = parts.toggle;
    const links = Array.from(nav.querySelectorAll('a[href^="#"]'));

    function setOpen(open, returnFocus) {
      header.classList.toggle('is-open', open);
      document.documentElement.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? t.close : t.menu);
      toggle.replaceChildren(UPB.icons.get(open ? 'close' : 'menu'));
      // Konten di belakang menu tidak bisa dijangkau keyboard selama menu terbuka.
      document.querySelectorAll('main, .footer').forEach(function (node) { node.inert = open; });
      if (!open && returnFocus) toggle.focus();
    }

    /*
     * Menu menjadi tombol ketika tautannya tidak muat, bukan pada lebar layar tertentu.
     * Dengan begitu nama panjang atau banyak bagian tidak pernah merusak header.
     */
    let lastWidth = 0;
    function fit() {
      const bar = header.firstElementChild;
      if (!parts.hasNav || bar.clientWidth === lastWidth) return;
      lastWidth = bar.clientWidth;
      setOpen(false);
      header.classList.remove('is-compact');
      header.classList.toggle('is-compact', alwaysCompact || bar.scrollWidth > bar.clientWidth);
    }

    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (event) { if (event.target.closest('a')) setOpen(false); });
    header.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && header.classList.contains('is-open')) setOpen(false, true);
    });

    navObserver.observe(header);
    if (document.fonts) document.fonts.ready.then(function () { lastWidth = 0; fit(); syncHeight(); });

    // Menandai bagian yang sedang dibaca di menu.
    const reading = new Set();
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        const target = links.find(function (a) { return a.hash === '#' + entry.target.id; });
        if (!target) return;
        if (entry.isIntersecting) reading.add(target);
        else reading.delete(target);
      });
      // Di perbatasan dua bagian, hanya bagian yang paling bawah yang ditandai.
      const active = links.filter(function (a) { return reading.has(a); }).pop();
      links.forEach(function (a) {
        if (a === active) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    document.querySelectorAll('main > section').forEach(function (node) { observer.observe(node); });
  }

  function render(input, options) {
    const config = UPB.schema.normalize(input);
    const t = UPB.strings(config.seo.language);
    const preview = Boolean(options && options.preview);

    const shown = config.sections.filter(function (section) {
      return section.enabled && (preview || UPB.sections.hasContent(section, config));
    });
    const ctx = {
      config: config, t: t,
      onAddProject: options && options.onAddProject,
      onManageProjects: options && options.onManageProjects,
      navItems: shown.filter(function (section) { return section.showInNav && section.navLabel; }),
      isShown: function (id) { return shown.some(function (section) { return section.id === id; }); }
    };

    UPB.theme.apply(config, UPB.theme.visitorTheme(config));
    UPB.seo.apply(document, config);

    const parts = renderHeader(config, ctx.navItems, t);
    const main = el('main', { id: 'main', tabindex: '-1' },
      // Halaman tetap punya H1 walaupun Hero dinonaktifkan.
      !ctx.isShown('hero') && el('h1', { class: 'sr-only' }, config.identity.fullName),
      shown.filter(function (s) { return s.id !== 'footer'; }).map(function (s) { return UPB.sections.render(s, ctx); }));
    const footer = shown.find(function (s) { return s.id === 'footer'; });

    const app = document.getElementById('app');
    app.replaceChildren(
      el('a', { class: 'skip-link', href: '#main' }, t.skip), parts.header, main);
    if (footer) app.appendChild(UPB.sections.render(footer, ctx));
    setupNavigation(parts, t, config.layout.nav === 'minimal');

    if (UPB.motion) UPB.motion.mount(config.motion);

    current = { config: config, preview: preview, forced: (options && options.detail) || '' };
    syncDetail(false);

    // Konten dibuat oleh skrip, jadi tautan #bagian dari alamat digulir ulang pada gambar pertama saja.
    const first = !rendered;
    rendered = true;
    if (first && location.hash.length > 1) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  /*
   * Halaman detail mengikuti alamat #project-<slug>, sehingga bisa dibagikan dan tombol Back menutupnya.
   * Di Customizer, proyek yang sedang diedit dibuka paksa tanpa mengubah alamat.
   */
  function syncDetail(fromNavigation) {
    const config = current.config;
    const forced = config.projects.find(function (project) { return project.id === current.forced; });
    if (forced) {
      UPB.portfolio.openDetail(config, forced, { modal: false, onClose: function () { current.forced = ''; UPB.portfolio.closeDetail(); } });
      return;
    }
    const match = /^#project-(.+)$/.exec(location.hash);
    const project = match && config.projects.find(function (item) { return item.slug === match[1] && (item.visible || current.preview); });
    if (!project) { UPB.portfolio.closeDetail(); return; }
    const title = document.title;
    UPB.portfolio.openDetail(config, project, {
      modal: true,
      onClose: function () {
        document.title = title;
        if (fromNavigation) { history.back(); return; }
        // Pengunjung datang langsung ke alamat proyek: tidak ada halaman sebelumnya untuk dituju.
        history.replaceState(null, '', location.pathname + location.search);
        UPB.portfolio.closeDetail();
      }
    });
    document.title = project.title + ' – ' + (config.identity.brandName || config.identity.fullName);
  }
  /* Gambar di kartu yang dibuka berpindah menjadi sampul halaman detail, dan kembali saat ditutup. */
  function moveToDetail() {
    const opening = /^#project-/.test(location.hash);
    if (!opening && !document.querySelector('dialog.detail')) { syncDetail(true); return; }
    const slug = opening ? location.hash : '#project-' + shownSlug;
    if (opening) shownSlug = location.hash.slice(9);
    const card = Array.from(document.querySelectorAll('.project__title a')).map(function (a) {
      return a.getAttribute('href') === slug ? a.closest('.project').querySelector('.project__media img') : null;
    }).find(function (img) {
      const box = img && img.getBoundingClientRect();
      return box && box.bottom > 0 && box.top < innerHeight;
    });
    const cover = function () { return document.querySelector('dialog.detail .detail__cover img'); };
    const name = function (node, on) { if (node) node.style.viewTransitionName = on ? 'upb-cover' : ''; };
    if (card) name(opening ? card : cover(), true);
    smooth(function () {
      if (card) name(opening ? card : cover(), false);
      syncDetail(true);
      if (card) name(opening ? cover() : card, true);
      // Nama dilepas lagi supaya transisi berikutnya, misalnya ganti tema, tidak ikut memindahkannya.
      setTimeout(function () { name(card, false); name(cover(), false); }, 600);
    }, 'detail');
  }
  let shownSlug = '';

  window.addEventListener('hashchange', function () {
    if (!current) return;
    if (!/^#project-/.test(location.hash)) UPB.seo.apply(document, current.config);
    moveToDetail();
  });

  /*
   * Preview di dalam Customizer: konten dikirim lewat pesan, bukan dibaca dari site-data.js.
   * Hanya halaman induk dari website yang sama yang boleh mengirim.
   */
  function startPreview() {
    window.addEventListener('message', function (event) {
      const trusted = event.source === window.parent && (event.origin === location.origin || location.protocol === 'file:');
      const data = event.data;
      if (!trusted || !data) return;
      // Customizer bisa siap belakangan (misalnya bila halaman ini dimuat dari cache), jadi ia menyapa lebih dulu.
      if (data.type === 'upb-preview-hello') { window.parent.postMessage({ type: 'upb-preview-ready' }, '*'); return; }
      if (data.type !== 'upb-preview') return;
      UPB.media.setLocal(data.blobs);
      const show = function () { draw(data); };
      // Hanya pergantian tema dan layout yang dibuat halus; ketikan biasa harus langsung terlihat.
      const look = JSON.stringify([data.config.theme && data.config.theme.id, data.config.layout]);
      if (lastLook && look !== lastLook) smooth(show, 'theme');
      else show();
      lastLook = look;
    });
    let lastLook = '';
    function draw(data) {
      render(data.config, {
        preview: true, detail: data.detail,
        onAddProject: function (section) { window.parent.postMessage({ type: 'upb-add-project', section: section.id }, '*'); },
        onManageProjects: function () { window.parent.postMessage({ type: 'upb-manage-projects' }, '*'); }
      });
      if (data.scrollTo) {
        const target = document.getElementById(data.scrollTo);
        if (data.scrollTo === 'hero') window.scrollTo({ top: 0, behavior: 'instant' });
        else if (target) target.scrollIntoView({ behavior: 'instant' });
      }
    }
    window.parent.postMessage({ type: 'upb-preview-ready' }, '*');
  }

  UPB.app = { render: render };
  if (inPreview) startPreview();
  else render(window.UPB_SITE_DATA, { preview: new URLSearchParams(location.search).get('preview') === '1' });
})(window.UPB);
