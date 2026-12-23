/*
 * Project Manager: daftar proyek dan formulir satu proyek di dalam Customizer.
 * Rute: "projects" untuk daftar, "project-<id>" untuk satu proyek.
 */
(function (UPB) {
  'use strict';

  const U = UPB.utils;
  const el = U.el;
  const F = UPB.fields;
  const C = UPB.config;
  const P = UPB.portfolio;

  const view = { query: '', category: '' };
  let previewAs = 'detail';

  function bind(target, key) { return { target: target, key: key }; }

  /* Template kosong. Kategori adalah satu-satunya kolom yang sudah terisi. */
  function template(category) {
    return {
      id: U.uid('p_'), slug: '', title: '', category: category, summary: '', description: '',
      thumbnail: { mediaId: null, alt: '' }, gallery: [], date: '', technologies: [], status: 'completed',
      links: { website: '', demo: '', github: '', video: '' }, featured: false, visible: true, createdAt: '', updatedAt: ''
    };
  }

  function add(ctx, category) {
    const project = template(category || view.category || C.CATEGORIES[0].id);
    ctx.config.projects.unshift(project);
    view.query = view.category = '';
    ctx.changed();
    ctx.go('project-' + project.id);
  }

  /* Formulir yang dibuka lalu ditinggalkan tanpa diisi tidak menjadi proyek kosong. */
  function removeUntouched(config, exceptId) {
    config.projects = config.projects.filter(function (project) {
      if (project.id === exceptId || project.title) return true;
      const blank = Object.assign(template(project.category), { id: project.id });
      return JSON.stringify(project) !== JSON.stringify(blank);
    });
  }

  /* Dipanggil saat Simpan: mencatat waktu hanya pada proyek yang berubah. */
  function stamp(config, previous) {
    const now = new Date().toISOString();
    config.projects.forEach(function (project) {
      const before = previous.projects.find(function (item) { return item.id === project.id; });
      if (before && JSON.stringify(before) === JSON.stringify(project)) return;
      project.createdAt = project.createdAt || now;
      project.updatedAt = now;
    });
  }

  function problems(config, report) {
    const slugs = {};
    config.projects.forEach(function (project) {
      const route = 'project-' + project.id;
      const name = project.title.trim() ? ' (' + project.title.trim() + ')' : '';
      if (!project.title.trim()) report(route, 'Judul proyek wajib diisi.');
      if (F.check(project.slug, { check: 'slug' })) report(route, 'Alamat halaman belum benar' + name + '.');
      if (project.slug && slugs[project.slug]) report(route, 'Alamat halaman sudah dipakai proyek lain' + name + '.');
      slugs[project.slug] = true;
      if (F.check(project.date, { check: 'date' })) report(route, 'Tanggal belum benar' + name + '.');
      Object.keys(project.links).forEach(function (key) {
        if (F.check(project.links[key], { check: 'url' })) report(route, 'Tautan belum benar' + name + '.');
      });
    });
  }

  /* ---------- Tindakan pada satu proyek ---------- */
  function duplicate(ctx, project) {
    const copy = U.clone(project);
    // Gambar tidak digandakan: kedua proyek menunjuk gambar yang sama, dan gambar baru dihapus
    // dari penyimpanan setelah tidak ada satu pun yang memakainya.
    Object.assign(copy, {
      id: U.uid('p_'), slug: '', title: (project.title + ' (salinan)').slice(0, 160), visible: false, featured: false, createdAt: '', updatedAt: ''
    });
    ctx.config.projects.splice(ctx.config.projects.indexOf(project) + 1, 0, copy);
    ctx.changed();
    ctx.go('project-' + copy.id);
    F.toast('Salinan dibuat dan disembunyikan dulu dari website.');
  }

  async function remove(ctx, project) {
    const yes = await F.dialog({
      title: 'Hapus “' + (project.title || 'Tanpa judul') + '”?', confirm: 'Hapus proyek', danger: true,
      body: 'Proyek dan gambarnya dihapus. Tombol Batal masih bisa mengembalikannya sebelum Anda menekan Simpan Perubahan.'
    });
    if (!yes) return false;
    ctx.config.projects.splice(ctx.config.projects.indexOf(project), 1);
    ctx.changed();
    return true;
  }

  /* ---------- Daftar ---------- */
  function categoryGrid(ctx) {
    return el('ul', { class: 'categories' }, C.CATEGORIES.map(function (category) {
      const count = ctx.config.projects.filter(function (project) { return project.category === category.id; }).length;
      return el('li', {}, el('button', {
        type: 'button', class: 'btn', 'data-new': category.id,
        on: { click: function () { add(ctx, category.id); } }
      }, el('span', {}, category.label), el('span', { class: 'categories__count' }, String(count), el('span', { class: 'sr-only' }, ' proyek, tambah baru'))));
    }));
  }

  function list(ctx) {
    const projects = ctx.config.projects;
    if (!projects.length) {
      return [
        el('div', { class: 'card first-project' },
          el('img', { class: 'first-project__art', src: 'assets/icons/folder-plus.svg', alt: '', width: 128, height: 104 }),
          el('h2', {}, 'Belum Ada Proyek'),
          el('p', { class: 'field__help' }, 'Tambahkan proyek pertama Anda untuk ditampilkan di portofolio. Cukup judul dan kategori untuk memulai. Gambar, cerita, dan tautan bisa menyusul.'),
          F.button('Tambah Proyek', function () { add(ctx); }, { kind: 'primary', icon: 'plus' })),
        el('div', { class: 'card' }, el('h2', {}, 'Mulai dari kategori'), categoryGrid(ctx))
      ];
    }

    const rows = el('div', {});
    const count = el('p', { class: 'field__help', role: 'status' });
    const search = el('input', { type: 'search', id: 'pm-search', autocomplete: 'off', class: 'text-input' });
    search.value = view.query;
    const filter = F.select(bind(view, 'category'), {
      label: 'Kategori', choices: [['', 'Semua kategori']].concat(C.CATEGORIES.map(function (category) { return [category.id, category.label]; }))
    }, show);
    search.addEventListener('input', function () { view.query = search.value; show(); });

    function show() {
      const filtered = Boolean(view.query.trim() || view.category);
      const found = projects.filter(function (project) { return P.matches(project, view.query, view.category); });
      count.textContent = found.length + ' dari ' + projects.length + ' proyek.' + (filtered ? ' Kosongkan filter untuk mengubah urutan.' : '');
      const items = found.map(function (project) { return row(ctx, project, filtered); });
      if (!filtered) items.forEach(function (item, index) {
        F.sortable({
          handle: item.querySelector('.project-row__handle'), rows: items, index: index, min: 0, max: items.length - 1,
          onDrop: function (to) { move(ctx, index, to, 'a'); }
        });
      });
      rows.replaceChildren(found.length ? el('ul', { class: 'project-list' }, items) : el('div', { class: 'items__empty' },
        el('p', {}, 'Tidak ada proyek yang cocok.'),
        F.button('Kosongkan filter', function () { view.query = view.category = ''; ctx.refresh('#pm-search'); })));
    }
    show();

    return [
      el('div', { class: 'card' },
        F.button('Add Project', function () { add(ctx); }, { kind: 'primary' }),
        el('div', { class: 'project-tools' },
          el('div', { class: 'field' }, el('label', { for: 'pm-search' }, 'Cari proyek'), search), filter),
        count, rows),
      el('div', { class: 'card' }, el('h2', {}, 'Tambah dari kategori'), categoryGrid(ctx))
    ];
  }

  function move(ctx, from, to, focus) {
    const list = ctx.config.projects;
    const target = Math.min(list.length - 1, Math.max(0, to));
    if (target === from) return;
    const moved = list.splice(from, 1)[0];
    list.splice(target, 0, moved);
    ctx.changed('portfolio');
    const scope = '[data-project="' + moved.id + '"] ';
    ctx.refresh(scope + focus + ':not(:disabled), ' + scope + 'a');
    ctx.announce(moved.title + ' sekarang di urutan ' + (target + 1) + ' dari ' + list.length);
  }

  function row(ctx, project, filtered) {
    const projects = ctx.config.projects;
    const index = projects.indexOf(project);
    const name = project.title || 'Tanpa judul';
    const url = ctx.imageUrl(P.cover(ctx.config, project).mediaId);
    const badges = el('span', { class: 'project-row__badges' });
    function describe() {
      badges.textContent = [P.categoryLabel(project.category), project.featured && 'Featured', !project.visible && 'Disembunyikan'].filter(Boolean).join(', ');
    }
    describe();
    const visible = el('input', { type: 'checkbox', role: 'switch', class: 'switch', checked: project.visible, 'aria-label': 'Tampilkan ' + name });
    visible.addEventListener('change', function () { project.visible = visible.checked; describe(); ctx.changed('portfolio'); });
    function action(label, icon, onClick, options) {
      return el('button', Object.assign({ type: 'button', class: 'btn btn--bare', 'aria-label': label + ' ' + name, title: label, on: { click: onClick } }, options), F.icon(icon));
    }
    return el('li', { class: 'project-row', 'data-project': project.id },
      el('span', { class: 'project-row__handle' + (filtered ? ' is-empty' : ''), title: filtered ? null : 'Seret untuk mengurutkan' }, !filtered && F.icon('drag')),
      el('span', { class: 'project-row__thumb' }, url ? el('img', { src: url, alt: '', loading: 'lazy' }) : U.initials(name)),
      el('div', { class: 'project-row__name' }, el('a', { href: '#project-' + project.id }, name), badges),
      visible,
      el('div', { class: 'project-row__actions' },
        action('Naikkan', 'up', function () { move(ctx, index, index - 1, '[data-step="-1"]'); }, { 'data-step': '-1', disabled: filtered || index === 0 }),
        action('Turunkan', 'down', function () { move(ctx, index, index + 1, '[data-step="1"]'); }, { 'data-step': '1', disabled: filtered || index === projects.length - 1 }),
        action('Duplikasi', 'copy', function () { duplicate(ctx, project); }),
        action('Hapus', 'trash', async function () { if (await remove(ctx, project)) ctx.refresh('#pm-search, .btn--primary'); })));
  }

  /* ---------- Formulir satu proyek ---------- */
  function editor(ctx, project) {
    const ch = function () { ctx.changed(); };
    // Teknologi disimpan sebagai daftar, tetapi diketik sebagai teks yang dipisahkan koma.
    let typed = project.technologies.join(', ');
    const technologies = {
      get text() { return typed; },
      set text(value) {
        typed = value;
        project.technologies = value.split(',').map(function (part) { return part.trim(); }).filter(Boolean);
      }
    };
    const image = UPB.panels.imageField;
    const group = UPB.panels.group;

    return [
      el('p', {}, el('a', { class: 'back', href: '#projects' }, F.icon('back'), 'Semua proyek')),
      el('div', { class: 'card' }, F.cards({ target: { value: previewAs }, key: 'value' }, {
        label: 'Preview proyek sebagai', class: 'choices--small', choices: [{ value: 'detail', label: 'Halaman detail' }, { value: 'card', label: 'Kartu' }]
      }, function (value) { previewAs = value; ctx.changed('portfolio'); })),
      group('Informasi utama', [
        F.text(bind(project, 'title'), { label: 'Judul proyek', max: 160, required: 'Judul proyek wajib diisi.' }, ch),
        F.select(bind(project, 'category'), { label: 'Kategori', choices: C.CATEGORIES.map(function (c) { return [c.id, c.label]; }) }, ch),
        F.text(bind(project, 'summary'), { label: 'Deskripsi singkat', rows: 2, max: 400, help: 'Tampil di kartu proyek.' }, ch),
        F.text(bind(project, 'description'), { label: 'Deskripsi lengkap', rows: 8, max: 10000, help: 'Tampil di halaman detail. Beri baris kosong untuk memulai paragraf baru.' }, ch)
      ]),
      group('Gambar', [
        image(ctx, { label: 'Thumbnail', ref: project.thumbnail, folder: 'projects', maxSide: 1200, alt: true, help: 'Gambar di kartu proyek. Bila kosong, gambar galeri pertama dipakai.' }),
        gallery(ctx, project)
      ]),
      group('Rincian', [
        F.text(bind(project, 'date'), { label: 'Tanggal proyek', type: 'month', placeholder: '2024-03', check: 'date' }, ch),
        F.text(bind(technologies, 'text'), { label: 'Teknologi yang digunakan', max: 1000, placeholder: 'Contoh: Blender, Figma, JavaScript', help: 'Pisahkan dengan koma.' }, ch),
        F.select(bind(project, 'status'), { label: 'Status proyek', choices: [['completed', 'Selesai'], ['in-progress', 'Sedang dikerjakan'], ['planned', 'Direncanakan'], ['archived', 'Diarsipkan']] }, ch)
      ]),
      group('Tautan', [['website', 'Website'], ['demo', 'Demo'], ['github', 'GitHub'], ['video', 'Video']].map(function (link) {
        return F.text(bind(project.links, link[0]), { label: link[1], type: 'url', check: 'url', placeholder: 'https://' }, ch);
      })),
      group('Penayangan', [
        F.toggle(bind(project, 'visible'), { label: 'Tampilkan di website', help: 'Proyek yang disembunyikan tidak tampil, tetapi isinya tetap ada di file website. Jangan simpan hal rahasia di sini.' }, ch),
        F.toggle(bind(project, 'featured'), { label: 'Jadikan featured', help: 'Tampil juga di bagian Featured Projects.' }, ch),
        F.text(bind(project, 'slug'), { label: 'Alamat halaman', max: 60, check: 'slug', placeholder: 'contoh-proyek', help: 'Terisi otomatis dari judul saat Simpan. Mengubahnya membuat tautan lama tidak berfungsi.' }, ch)
      ]),
      el('div', { class: 'row' },
        F.button('Duplikasi', function () { duplicate(ctx, project); }, { icon: 'copy' }),
        F.button('Hapus proyek', async function () { if (await remove(ctx, project)) ctx.go('projects'); }, { icon: 'trash' }))
    ];
  }

  function gallery(ctx, project) {
    const items = project.gallery;
    async function pick(files) {
      const room = C.MAX_GALLERY - items.length;
      const failed = files.slice(room).map(function (file) { return file.name + ': galeri sudah penuh.'; });
      F.toast('Memproses gambar…');
      for (const file of files.slice(0, room)) {
        const ref = { mediaId: null, alt: '' };
        try { await ctx.addImage(file, ref, 'projects', 1600); items.push(ref); } catch (error) { failed.push(file.name + ': ' + error.message); }
      }
      ctx.changed();
      ctx.refresh('.gallery ~ .picker input');
      if (failed.length) F.toast(failed.length + ' gambar tidak ditambahkan. ' + failed.slice(0, 3).join(' '), 'error');
      else F.toast('Gambar ditambahkan ke galeri.');
    }
    function shift(index, step) {
      items.splice(index + step, 0, items.splice(index, 1)[0]);
      ctx.changed();
      const at = '.gallery li:nth-child(' + (index + step + 1) + ') ';
      ctx.refresh(at + '[data-step="' + step + '"]:not(:disabled), ' + at + 'input');
      ctx.announce('Gambar sekarang di urutan ' + (index + step + 1) + ' dari ' + items.length);
    }
    return el('div', { class: 'image-field' },
      el('h3', {}, 'Galeri'),
      el('p', { class: 'field__help' }, items.length + ' dari ' + C.MAX_GALLERY + ' gambar. Tampil di halaman detail.'),
      el('ul', { class: 'gallery' }, items.map(function (ref, index) {
        const label = 'gambar ' + (index + 1);
        const button = function (text, icon, onClick, options) {
          return el('button', Object.assign({ type: 'button', class: 'btn btn--bare', 'aria-label': text + ' ' + label, title: text, on: { click: onClick } }, options), F.icon(icon));
        };
        return el('li', {},
          el('img', { src: ctx.imageUrl(ref.mediaId), alt: ref.alt || 'Gambar galeri ' + (index + 1), loading: 'lazy' }),
          F.text(bind(ref, 'alt'), { label: 'Teks alternatif ' + label, max: 200 }, function () { ctx.changed(); }),
          el('div', { class: 'row' },
            button('Majukan', 'up', function () { shift(index, -1); }, { 'data-step': '-1', disabled: index === 0 }),
            button('Mundurkan', 'down', function () { shift(index, 1); }, { 'data-step': '1', disabled: index === items.length - 1 }),
            button('Hapus', 'trash', async function () {
              const yes = await F.dialog({ title: 'Hapus ' + label + ' dari galeri?', body: 'Tombol Batal masih bisa mengembalikannya sebelum Anda menekan Simpan Perubahan.', confirm: 'Hapus gambar', danger: true });
              if (!yes) return;
              items.splice(index, 1);
              ctx.changed();
              ctx.refresh('.gallery ~ .picker input');
            })));
      })),
      items.length < C.MAX_GALLERY && F.filePicker('Tambah gambar galeri', pick, { multiple: true }));
  }

  /* Panel untuk rute "project-<id>", atau null bila proyeknya tidak ada. */
  function panelFor(route, config) {
    const project = config.projects.find(function (item) { return 'project-' + item.id === route; });
    if (!project) return null;
    return {
      id: route, parent: 'projects', title: project.title || 'Proyek baru', intro: '', target: 'portfolio',
      get detail() { return previewAs === 'detail' ? project.id : ''; },
      render: function (ctx) { return editor(ctx, ctx.config.projects.find(function (item) { return item.id === project.id; })); }
    };
  }

  UPB.projectManager = { list: list, panelFor: panelFor, add: add, removeUntouched: removeUntouched, stamp: stamp, problems: problems };
})(window.UPB);
