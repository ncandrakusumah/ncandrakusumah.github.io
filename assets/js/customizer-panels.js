/*
 * Isi setiap menu Customizer. Setiap panel: { id, title, intro, target, render(ctx), reset?(config, defaults) }
 * target = bagian website yang ditampilkan Preview saat panel dibuka.
 * ctx disediakan customizer.js: config, changed(scrollTo), refresh(), go(route), addImage(), imageUrl().
 */
(function (UPB) {
  'use strict';

  const U = UPB.utils;
  const el = U.el;
  const F = UPB.fields;
  const C = UPB.config;

  function bind(target, key) { return { target: target, key: key }; }
  function group(title, children, help) {
    return el('section', { class: 'card' }, el('h2', {}, title), help && el('p', { class: 'card__help' }, help), children);
  }
  function notice(children) { return el('div', { class: 'notice' }, children); }

  /* ---------- Unggah gambar umum: logo, latar Hero, gambar SEO, foto testimoni ---------- */
  function imageField(ctx, options) {
    const ref = options.ref;
    const url = ctx.imageUrl(ref.mediaId);
    async function pick(file) {
      try {
        await ctx.addImage(file, ref, options.folder, options.maxSide);
        ctx.changed(options.scrollTo);
        ctx.refresh();
      } catch (error) { F.toast(error.message, 'error'); }
    }
    return el('div', { class: 'image-field' },
      el(options.heading || 'h3', {}, options.label),
      options.help && el('p', { class: 'field__help' }, options.help),
      url && el('img', { class: 'image-field__preview', src: url, alt: 'Gambar yang dipakai sekarang' }),
      F.filePicker(url ? 'Ganti gambar' : 'Pilih gambar', pick),
      url && options.alt && F.text(bind(ref, 'alt'), { label: 'Teks alternatif', max: 200, help: 'Dibacakan untuk pengunjung yang tidak bisa melihat gambar.' }, ctx.changed),
      url && F.button('Hapus gambar', async function () {
        const yes = await F.dialog({ title: 'Hapus gambar ini?', body: 'Gambar dilepas dari website. Tombol Batal masih bisa mengembalikannya sebelum Anda menekan Simpan Perubahan.', confirm: 'Hapus gambar', danger: true });
        if (!yes) return;
        ref.mediaId = null;
        ctx.changed(options.scrollTo);
        ctx.refresh();
      }, { icon: 'trash' }));
  }

  /* ---------- Daftar item yang bisa ditambah, dihapus, dan diurutkan ---------- */
  function itemList(ctx, options) {
    const items = options.items;
    function move(index, step) {
      const moved = items.splice(index, 1)[0];
      items.splice(index + step, 0, moved);
      ctx.changed(options.scrollTo);
      ctx.refresh('[data-item="' + moved.id + '"] [data-move="' + step + '"]:not(:disabled), [data-item="' + moved.id + '"] summary');
    }
    return el('div', { class: 'items' },
      !items.length && el('p', { class: 'items__empty' }, options.empty),
      items.map(function (item, index) {
        const summary = el('span', { class: 'item__name' });
        function rename() { summary.textContent = options.name(item) || options.noun + ' ' + (index + 1); }
        rename();
        const details = el('details', { class: 'item', 'data-item': item.id, open: ctx.isOpen(item.id) },
          el('summary', {}, summary),
          el('div', { class: 'item__body' }, options.fields(item, function (target) { rename(); ctx.changed(target || options.scrollTo); }),
            el('div', { class: 'row' },
              el('button', { type: 'button', class: 'btn', 'data-move': '-1', disabled: index === 0, on: { click: function () { move(index, -1); } } }, F.icon('up'), 'Naikkan'),
              el('button', { type: 'button', class: 'btn', 'data-move': '1', disabled: index === items.length - 1, on: { click: function () { move(index, 1); } } }, F.icon('down'), 'Turunkan'),
              F.button('Hapus', async function () {
                const label = options.name(item) || options.noun + ' ' + (index + 1);
                const yes = await F.dialog({ title: 'Hapus “' + label + '”?', body: 'Tombol Batal masih bisa mengembalikannya sebelum Anda menekan Simpan Perubahan.', confirm: 'Hapus', danger: true });
                if (!yes) return;
                items.splice(items.indexOf(item), 1);
                ctx.changed(options.scrollTo);
                ctx.refresh('[data-add]');
              }, { icon: 'trash' }))));
        details.addEventListener('toggle', function () { ctx.setOpen(item.id, details.open); });
        return details;
      }),
      el('button', {
        type: 'button', class: 'btn btn--primary', 'data-add': '', on: {
          click: function () {
            const item = Object.assign({ id: U.uid('i_') }, options.create());
            items.push(item);
            ctx.setOpen(item.id, true);
            ctx.changed(options.scrollTo);
            ctx.refresh('[data-item="' + item.id + '"] input, [data-item="' + item.id + '"] textarea, [data-item="' + item.id + '"] select');
          }
        }
      }, 'Tambah ' + options.noun.toLowerCase()));
  }

  /* ---------- 1. Overview ---------- */
  function overview(ctx) {
    const c = ctx.config;
    const d = C.defaults();
    const steps = [
      ['Isi nama dan jabatan', c.identity.fullName !== d.identity.fullName && c.identity.jobTitle !== d.identity.jobTitle, 'identity'],
      ['Ceritakan tentang diri Anda', c.identity.fullBio !== d.identity.fullBio && Boolean(c.identity.fullBio), 'identity'],
      ['Unggah foto profil', Boolean(c.identity.photo.mediaId), 'photo'],
      ['Isi kontak yang benar', c.contact.email !== d.contact.email && Boolean(c.contact.email || c.contact.phone), 'contact'],
      ['Tambahkan proyek pertama', c.projects.length > 0, 'projects'],
      // Alamat tanpa nama akun, seperti https://www.youtube.com/, belum dihitung selesai.
      ['Isi alamat media sosial Anda', c.social.length > 0 && c.social.every(function (s) { try { return new URL(U.safeUrl(s.url)).pathname.length > 1; } catch (error) { return false; } }), 'social'],
      ['Isi pengalaman, keahlian, atau layanan', c.sections.some(function (s) { return s.items.length > 0; }), 'sections']
    ];
    const done = steps.filter(function (s) { return s[1]; }).length;
    // Kartu pintasan. Kartu Pratinjau membuka Preview; yang lain membuka panelnya.
    const shortcuts = [
      ['identity', 'Identitas & Profil', 'Atur nama, gelar, tagline, dan deskripsi.'], ['theme', 'Tema & Warna', 'Pilih tema, ubah warna utama, dan gaya tampilan.'],
      ['sections', 'Kelola Section', 'Aktifkan, nonaktifkan, dan urutkan bagian website.'], ['projects', 'Manajemen Proyek', 'Tambah, edit, dan kelola semua proyek portofolio.'],
      ['backup', 'Backup & Restore', 'Ekspor, impor, atau reset konfigurasi website.'], ['preview', 'Pratinjau Website', 'Lihat hasil perubahan secara langsung.']
    ];
    return [
      el('ul', { class: 'shortcuts' }, shortcuts.map(function (item) {
        const inside = [F.icon(item[0]), el('strong', {}, item[1]), el('span', {}, item[2])];
        return el('li', {}, item[0] === 'preview'
          ? el('button', { type: 'button', class: 'shortcut', on: { click: ctx.openPreview } }, inside)
          : el('a', { class: 'shortcut', href: '#' + item[0] }, inside));
      })),
      group('Kelengkapan website', [
        el('p', {}, done + ' dari ' + steps.length + ' langkah selesai'),
        el('ul', { class: 'steps' }, steps.map(function (step) {
          return el('li', { class: step[1] ? 'is-done' : '' },
            el('span', { class: 'steps__mark' }, step[1] && F.icon('check')),
            el('a', { href: '#' + step[2] }, step[0]), el('span', { class: 'sr-only' }, step[1] ? ' (selesai)' : ' (belum)'));
        }))
      ]),
      group('Cara perubahan sampai ke pengunjung', el('ol', { class: 'flow' },
        el('li', {}, el('strong', {}, 'Ubah.'), ' Hasilnya langsung terlihat di Preview.'),
        el('li', {}, el('strong', {}, 'Simpan.'), ' Draft tersimpan di browser ini saja. Perangkat lain dan pengunjung belum melihatnya.'),
        el('li', {}, el('strong', {}, 'Publikasikan.'), ' Kirim langsung ke GitHub, atau export dan unggah sendiri lewat ', el('a', { href: '#backup' }, 'Backup & Restore'), '.'))),
      group('Informasi', el('dl', { class: 'facts' },
        el('div', {}, el('dt', {}, 'Versi'), el('dd', {}, C.APP_NAME + ' ' + C.VERSION)),
        el('div', {}, el('dt', {}, 'Tema'), el('dd', {}, THEME_NAMES[c.theme.id][0])),
        el('div', {}, el('dt', {}, 'Bagian aktif'), el('dd', {}, c.sections.filter(function (s) { return s.enabled; }).length + ' dari ' + c.sections.length)),
        el('div', {}, el('dt', {}, 'Proyek'), el('dd', {}, String(c.projects.length))),
        el('div', {}, el('dt', {}, 'Backup terakhir'), el('dd', {}, UPB.backupRestore.when(UPB.backupRestore.lastBackup())))))
    ];
  }

  /* ---------- Foto profil: dipakai panel Identitas dan panel Foto Profil ---------- */
  async function usePhoto(ctx, file, done) {
    const p = ctx.config.identity.photo;
    let ready;
    try { ready = await UPB.media.process(file, 1200); } catch (error) { F.toast(error.message, 'error'); return; }
    const temp = URL.createObjectURL(ready.blob);
    const yes = await F.dialog({
      title: 'Gunakan foto ini?', confirm: 'Gunakan foto', cancel: 'Batal',
      body: el('div', {}, el('img', { class: 'dialog__photo', src: temp, alt: 'Foto yang dipilih' }),
        el('p', {}, ready.width + ' × ' + ready.height + ' px, ' + Math.max(1, Math.round(ready.blob.size / 1024)) + ' KB setelah dikompres'))
    });
    URL.revokeObjectURL(temp);
    if (!yes) return;
    ctx.storeImage(ready, p, 'profile');
    Object.assign(p, { focusX: 50, focusY: 50, zoom: 1, cutout: ready.transparent });
    ctx.changed('hero');
    done();
  }
  async function removePhoto(ctx, focusSelector) {
    const yes = await F.dialog({ title: 'Hapus foto profil?', body: 'Website kembali menampilkan inisial nama. Tombol Batal masih bisa mengembalikan foto sebelum Anda menekan Simpan Perubahan.', confirm: 'Hapus foto', danger: true });
    if (!yes) return;
    ctx.config.identity.photo.mediaId = null;
    ctx.changed('hero');
    ctx.refresh(focusSelector);
  }
  function photoRow(ctx) {
    const url = ctx.imageUrl(ctx.config.identity.photo.mediaId);
    const pick = function (file) { return usePhoto(ctx, file, function () { ctx.refresh('.photo-row .file-button input'); }); };
    return el('div', { class: 'photo-row', role: 'group', 'aria-labelledby': 'photo-row-label' },
      el('p', { id: 'photo-row-label', class: 'photo-row__label' }, 'Foto Profil'),
      el('div', { class: 'photo-row__frame' },
        url ? el('span', { class: 'photo-row__image' }, el('img', { class: ctx.config.identity.photo.cutout ? 'is-cutout' : null, src: url, alt: 'Foto profil yang dipakai sekarang' })) : el('span', { 'aria-hidden': 'true' }, U.initials(ctx.config.identity.fullName)),
        el('a', { class: 'photo-row__camera', href: '#photo', 'aria-label': 'Atur posisi dan potongan foto' }, F.icon('camera'))),
      el('div', { class: 'photo-row__actions' },
        F.fileButton(url ? 'Ganti Foto' : 'Pilih Foto', 'publish', pick),
        url && F.button('Hapus', function () { return removePhoto(ctx, '.photo-row .file-button input'); }, { icon: 'trash', kind: 'remove' })));
  }

  /* ---------- 2. Identitas & Profil ---------- */
  function identity(ctx) {
    const i = ctx.config.identity;
    const ch = function () { ctx.changed(); };
    return [
      group('Profil utama', [
        photoRow(ctx),
        F.text(bind(i, 'fullName'), { label: 'Nama lengkap', max: 120, required: 'Nama lengkap wajib diisi.' }, ch),
        F.text(bind(i, 'jobTitle'), { label: 'Gelar atau jabatan', max: 160 }, ch),
        F.text(bind(i, 'tagline'), { label: 'Tagline', rows: 3, max: 240, help: 'Satu kalimat di bawah judul utama.' }, ch),
        F.text(bind(i, 'shortBio'), { label: 'Deskripsi singkat', rows: 3, max: 600, help: 'Pembuka bagian About.' }, ch)
      ]),
      group('Tampilan di website', [
        F.text(bind(i, 'headline'), { label: 'Judul utama', rows: 3, max: 160, help: 'Tekan Enter untuk baris baru. Baris terakhir memakai warna aksen. Kosongkan untuk menampilkan nama lengkap.' }, ch),
        F.text(bind(i, 'profession'), { label: 'Profesi', max: 120, help: 'Tampil sebagai label di atas judul utama.' }, ch),
        F.text(bind(i, 'brandName'), { label: 'Nama profesional atau brand', max: 120, help: 'Tampil di bagian atas dan bawah website. Kosongkan untuk memakai nama lengkap.' }, ch),
        F.text(bind(i, 'monogram'), { label: 'Inisial logo', max: 6, placeholder: 'Contoh: NC.', help: 'Tampil di depan nama selama logo belum diunggah.' }, ch)
      ]),
      group('Cerita dan info lain', [
        F.text(bind(i, 'fullBio'), { label: 'Deskripsi lengkap', rows: 8, max: 8000, help: 'Beri baris kosong untuk memulai paragraf baru.' }, ch),
        F.text(bind(i, 'nickname'), { label: 'Nama panggilan', max: 60 }, ch),
        F.text(bind(i, 'location'), { label: 'Lokasi', max: 160, placeholder: 'Kota, negara' }, ch)
      ]),
      group('Logo', imageField(ctx, { label: 'Logo pribadi atau brand', ref: i.logo, folder: 'profile', maxSide: 600, scrollTo: 'hero', help: 'Menggantikan inisial dan nama di bagian atas website. PNG transparan paling cocok.' })),
      notice([el('p', {}, 'Email dan telepon diatur di ', el('a', { href: '#contact' }, 'Kontak'), '. Posisi dan rasio foto diatur di ', el('a', { href: '#photo' }, 'Foto Profil'), '.')])
    ];
  }

  /* ---------- 3. Foto Profil ---------- */
  function photo(ctx) {
    const p = ctx.config.identity.photo;
    const url = ctx.imageUrl(p.mediaId);

    const pick = function (file) {
      return usePhoto(ctx, file, function () {
        ctx.refresh('input[type="radio"]:checked');
        document.querySelector('.crop').scrollIntoView({ block: 'start' });
      });
    };

    if (!url) {
      return group('Unggah foto', [
        el('div', { class: 'crop crop--empty', 'aria-hidden': 'true' }, U.initials(ctx.config.identity.fullName)),
        el('p', { class: 'field__help' }, 'Selama belum ada foto, website menampilkan inisial nama Anda.'),
        F.filePicker('Pilih foto', pick)
      ]);
    }

    const img = el('img', { src: url, alt: '', draggable: 'false' });
    const frame = el('div', { class: 'crop' }, img);
    const x = F.range(bind(p, 'focusX'), { label: 'Posisi mendatar', min: 0, max: 100, format: function (v) { return Math.round(v) + '%'; } }, update);
    const y = F.range(bind(p, 'focusY'), { label: 'Posisi tegak', min: 0, max: 100, format: function (v) { return Math.round(v) + '%'; } }, update);
    function show() {
      frame.style.aspectRatio = p.ratio.replace(':', ' / ');
      img.style.transform = '';
      UPB.media.applyCrop(img, p);
    }
    function update() { show(); ctx.changed('hero'); }
    show();

    // Foto digeser langsung dengan mouse atau jari; slider tersedia untuk keyboard.
    let last = null;
    frame.addEventListener('pointerdown', function (event) { last = event; frame.setPointerCapture(event.pointerId); });
    frame.addEventListener('pointermove', function (event) {
      if (!last) return;
      const move = function (key, delta, size) { p[key] = Math.min(100, Math.max(0, p[key] - delta / size * 130)); };
      move('focusX', event.clientX - last.clientX, frame.clientWidth);
      move('focusY', event.clientY - last.clientY, frame.clientHeight);
      last = event;
      x.refresh(); y.refresh();
      update();
    });
    ['pointerup', 'pointercancel'].forEach(function (type) { frame.addEventListener(type, function () { last = null; }); });

    return [
      group('Posisi dan potongan', [
        frame,
        el('p', { class: 'field__help' }, 'Geser foto langsung di atas. Jika foto tidak bergerak ke satu arah, perbesar dulu.'),
        F.cards(bind(p, 'ratio'), {
          label: 'Rasio tampilan', class: 'choices--small', choices: [
            { value: '4:5', label: '4:5 potret' }, { value: '1:1', label: '1:1 persegi' }, { value: '3:4', label: '3:4 potret tinggi' }]
        }, update),
        F.range(bind(p, 'zoom'), { label: 'Perbesaran', min: 1, max: 3, step: 0.05, format: function (v) { return v.toFixed(2).replace('.', ',') + '×'; } }, update),
        x, y,
        F.toggle(bind(p, 'cutout'), { label: 'Foto tanpa latar', help: 'Untuk PNG atau WebP transparan: potret berdiri langsung di atas tema, utuh tanpa bingkai. Dinyalakan otomatis bila foto Anda transparan.' }, function () { ctx.changed('hero'); }),
        F.text(bind(p, 'alt'), { label: 'Teks alternatif', max: 200, help: 'Dibacakan untuk pengunjung yang tidak bisa melihat foto. Contoh: Nadia tersenyum di studionya.' }, function () { ctx.changed(); })
      ]),
      group('Ganti atau hapus', [
        F.filePicker('Ganti foto', pick),
        F.button('Hapus foto', function () { return removePhoto(ctx, '.picker input'); }, { icon: 'trash' })
      ])
    ];
  }

  /* ---------- 4. Tema & Warna ---------- */
  const THEME_NAMES = {
    executive: ['Dark Premium Executive', 'Profesional dan berwibawa'],
    creative: ['Creative Experimental', 'Berani dan ekspresif'],
    minimal: ['Minimal Modern', 'Bersih dan mudah dibaca']
  };
  /* Kartu memakai variabel warna asli dari themes.css lewat atribut data-theme. */
  function themeCard(ctx, id, overrides) {
    const identity = ctx.config.identity;
    const lines = (identity.headline || identity.fullName).split('\n').filter(Boolean).slice(0, 4);
    const photo = ctx.imageUrl(identity.photo.mediaId);
    const node = el('span', { class: 'theme-card', 'data-theme': id, 'aria-hidden': 'true' },
      el('span', { class: 'theme-card__glow' }),
      el('span', { class: 'theme-card__text' }, lines.map(function (line, index) {
        return el('span', { class: lines.length > 1 && index === lines.length - 1 ? 'theme-card__accent' : null }, line);
      }), el('span', { class: 'theme-card__line' }), el('span', { class: 'theme-card__line' }),
      el('span', { class: 'theme-card__button' })),
      photo ? el('img', { class: identity.photo.cutout ? 'theme-card__photo' : 'theme-card__photo theme-card__photo--framed', src: photo, alt: '' }) : el('span', { class: 'theme-card__initials' }, U.initials(identity.fullName)),
      el('span', { class: 'theme-card__stats' }));
    ['primary', 'secondary'].forEach(function (name) { if (overrides[name]) node.style.setProperty('--' + name, overrides[name]); });
    if (overrides.primary) node.style.setProperty('--highlight', overrides.primary);
    return node;
  }

  function theme(ctx) {
    const t = ctx.config.theme;
    const colors = t.overrides[t.id];
    const probe = el('span', { 'data-theme': t.id, hidden: true });
    document.body.appendChild(probe);
    const original = function (name) { return getComputedStyle(probe).getPropertyValue('--' + name).trim(); };
    const base = { primary: original('primary'), secondary: original('secondary'), bg: original('bg') };
    probe.remove();

    function colorField(name, label) {
      const id = 'color-' + name;
      const picker = el('input', { id: id, type: 'color', value: (colors[name] || base[name]).toLowerCase() });
      const hex = el('input', { type: 'text', value: colors[name] || base[name], maxlength: 7, 'aria-label': 'Kode ' + label.toLowerCase(), spellcheck: 'false', autocomplete: 'off' });
      const message = el('p', { class: 'field__help', role: 'status' });
      function judge(value) {
        const weak = UPB.theme.contrast(value, base.bg) < UPB.theme.MIN_CONTRAST;
        message.textContent = colors[name] && weak
          ? 'Warna ini sulit dibaca sebagai teks di latar tema. Tombol memakai warna persisnya; teks memakai versi yang lebih jelas.' : '';
      }
      function set(value) {
        colors[name] = value.toUpperCase() === base[name].toUpperCase() ? null : value;
        judge(value);
        ctx.changed();
      }
      picker.addEventListener('input', function () { hex.value = picker.value.toUpperCase(); hex.removeAttribute('aria-invalid'); set(picker.value.toUpperCase()); });
      hex.addEventListener('input', function () {
        const value = hex.value.trim();
        if (/^#[0-9a-f]{6}$/i.test(value)) { hex.removeAttribute('aria-invalid'); picker.value = value.toLowerCase(); set(value.toUpperCase()); }
        else { hex.setAttribute('aria-invalid', 'true'); message.textContent = 'Tulis kode seperti #F28C28.'; }
      });
      // Kode yang belum lengkap tidak pernah dipakai; saat kolom ditinggalkan, kembali ke warna terakhir.
      hex.addEventListener('blur', function () {
        if (hex.hasAttribute('aria-invalid')) { hex.value = picker.value.toUpperCase(); hex.removeAttribute('aria-invalid'); judge(picker.value); }
      });
      judge(colors[name] || base[name]);
      return el('div', { class: 'field field--color' }, el('label', { for: id }, label), picker, hex, message);
    }

    return [
      group('Tema', F.cards(bind(t, 'id'), {
        label: 'Pilih tema', class: 'choices--themes', choices: C.THEMES.map(function (id) {
          return { value: id, label: 'Tema ' + 'ABC'[C.THEMES.indexOf(id)], help: THEME_NAMES[id][0], picture: themeCard(ctx, id, t.overrides[id]) };
        })
      }, function (id) { ctx.changed('hero'); ctx.refresh('input[value="' + id + '"]'); }), 'Preview langsung berubah. Tema baru dipakai setelah Anda menekan Simpan Perubahan.'),
      group('Warna ' + THEME_NAMES[t.id][0], [colorField('primary', 'Warna utama'), colorField('secondary', 'Warna sekunder')], 'Setiap tema mengingat warnanya sendiri. Reset Theme mengembalikan warna asli.')
    ];
  }

  /* ---------- 5. Layout ---------- */
  // Gambar skema: "x y lebar tinggi jenis", t = teks, p = warna utama, s = gambar atau permukaan.
  const LAYOUT_TEXT = {
    hero: ['Hero', {
      split: ['Split', '6 12 22 5 t;6 20 16 2 t;6 28 10 4 p;34 6 20 28 s'], centered: ['Centered', '16 6 28 5 t;20 14 20 2 t;25 19 10 4 p;22 26 16 14 s'],
      background: ['Full Background Image', '0 0 60 40 s;6 20 26 5 t;6 28 18 2 t;6 33 10 4 p'], editorial: ['Editorial', '4 5 52 10 t;4 19 18 21 s;28 24 26 2 t;28 30 10 4 p']
    }],
    nav: ['Navigasi', {
      inline: ['Inline', '4 6 12 4 t;30 7 7 2 t;40 7 7 2 t;50 7 6 2 t;0 15 60 25 s'], centered: ['Centered', '23 4 14 4 t;17 11 7 2 t;27 11 7 2 t;37 11 7 2 t;0 17 60 23 s'],
      minimal: ['Minimal', '4 6 12 4 t;48 5 8 2 t;48 9 8 2 t;0 15 60 25 s']
    }],
    projects: ['Project Grid', {
      'grid-4': ['4 kolom', '3 5 12 13 s;17 5 12 13 s;31 5 12 13 s;45 5 12 13 s;3 22 12 13 s;17 22 12 13 s;31 22 12 13 s;45 22 12 13 s'],
      'grid-3': ['3 kolom', '4 5 16 12 s;22 5 16 12 s;40 5 16 12 s;4 22 16 12 s;22 22 16 12 s;40 22 16 12 s'], 'grid-2': ['2 kolom', '4 5 25 13 s;31 5 25 13 s;4 22 25 13 s;31 22 25 13 s'],
      masonry: ['Masonry', '4 5 16 18 s;22 5 16 10 s;40 5 16 14 s;4 25 16 10 s;22 17 16 18 s;40 21 16 14 s'], list: ['List', '4 5 20 13 s;28 7 22 3 t;28 13 16 2 t;4 22 20 13 s;28 24 22 3 t;28 30 16 2 t']
    }],
    about: ['About', {
      'photo-side': ['Foto di samping', '4 6 16 22 s;24 8 32 2 t;24 13 32 2 t;24 18 26 2 t'], 'photo-top': ['Foto di atas', '4 4 52 17 s;4 25 52 2 t;4 30 44 2 t'],
      'text-only': ['Teks saja', '4 8 52 3 t;4 16 48 2 t;4 21 50 2 t;4 26 40 2 t']
    }],
    skills: ['Skills', {
      grouped: ['Berkelompok', '4 6 14 3 t;4 13 24 1 t;4 19 24 1 t;4 25 24 1 t;32 6 14 3 t;32 13 24 1 t;32 19 24 1 t'], tags: ['Tag', '4 7 16 6 s;22 7 12 6 s;36 7 18 6 s;4 17 12 6 s;18 17 20 6 s;4 27 18 6 s'],
      bars: ['Bar tingkat', '4 8 14 2 t;24 7 30 4 p;4 18 14 2 t;24 17 20 4 p;4 28 14 2 t;24 27 26 4 p']
    }],
    experience: ['Experience', { horizontal: ['Garis waktu mendatar', '4 14 52 1 t;4 12 5 5 p;18 12 5 5 p;32 12 5 5 p;46 12 5 5 p;4 21 10 3 t;18 21 10 3 t;32 21 10 3 t;46 21 10 3 t;4 27 9 1 t;18 27 9 1 t;32 27 9 1 t;46 27 9 1 t'], timeline: ['Timeline', '8 4 1 32 t;6 6 5 5 p;16 6 24 3 t;16 12 32 2 t;6 22 5 5 t;16 22 24 3 t;16 28 32 2 t'], list: ['List', '4 6 10 2 t;20 6 28 3 t;4 13 52 1 t;4 18 10 2 t;20 18 28 3 t;4 25 52 1 t;4 30 10 2 t;20 30 28 3 t'] }],
    services: ['Services', { cards: ['Kartu', '4 5 25 14 s;31 5 25 14 s;4 22 25 14 s;31 22 25 14 s'], list: ['List', '4 6 26 3 t;4 12 52 1 t;4 18 26 3 t;4 24 52 1 t;4 30 26 3 t'] }],
    contact: ['Contact', { split: ['Split', '4 10 16 5 t;28 10 28 3 t;28 18 28 3 t;28 26 12 5 p'], centered: ['Centered', '20 7 20 5 t;16 17 28 3 t;24 27 12 5 p'] }],
    footer: ['Footer', { columns: ['Kolom', '4 12 18 4 t;30 12 10 2 t;30 17 10 2 t;30 22 10 2 t;46 12 10 2 t;46 17 10 2 t;4 32 52 1 t'], simple: ['Sederhana', '4 26 52 1 t;4 31 16 2 t;26 31 12 2 t;46 31 10 2 t'] }]
  };
  function schema(shapes) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 60 40');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'schema');
    shapes.split(';').forEach(function (shape) {
      const v = shape.split(' ');
      const rect = document.createElementNS(NS, 'rect');
      ['x', 'y', 'width', 'height'].forEach(function (name, i) { rect.setAttribute(name, v[i]); });
      rect.setAttribute('class', 'schema--' + v[4]);
      svg.appendChild(rect);
    });
    return svg;
  }

  function layout(ctx) {
    const l = ctx.config.layout;
    return Object.keys(LAYOUT_TEXT).map(function (area) {
      const label = LAYOUT_TEXT[area][0];
      const target = { nav: 'hero', projects: 'portfolio' }[area] || area;
      const extra = [];
      if (area === 'nav') {
        extra.push(F.toggle(bind(l, 'customizeButton'), { label: 'Tombol Customize di menu website', help: 'Jalan pintas ke dashboard ini. Pengunjung ikut melihatnya, tetapi perubahan mereka hanya tersimpan di browser mereka sendiri.' }, function () { ctx.changed('hero'); }));
        extra.push(F.toggle(bind(l, 'themePicker'), { label: 'Pilih Tema Cepat di menu HP', help: 'Pengunjung bisa mencoba tiga tema dari menu. Pilihannya hanya berlaku di perangkat mereka, sampai tab ditutup.' }, function () { ctx.changed('hero'); }));
      }
      if (area === 'hero' && (l.hero === 'background' || l.hero === 'split')) {
        extra.push(imageField(ctx, { label: 'Gambar latar Hero', heading: 'h2', ref: l.heroBackground, folder: 'profile', maxSide: 1600, scrollTo: 'hero', help: l.hero === 'split' ? 'Opsional, tampil samar di belakang teks dan foto pada Tema A.' : 'Kosongkan untuk memakai foto profil.' }));
        extra.push(F.range(bind(l.heroBackground, 'overlay'), { label: 'Lapisan penutup gambar', min: 40, max: 95, format: function (v) { return v + '%'; } }, function () { ctx.changed('hero'); }));
      }
      if (area === 'about' && !ctx.config.identity.photo.mediaId) extra.push(el('p', { class: 'field__help' }, 'Perbedaannya terlihat setelah foto profil diunggah.'));
      return el('section', { class: 'card' }, F.cards(bind(l, area), {
        label: label, choices: C.LAYOUTS[area].map(function (value) {
          return { value: value, label: LAYOUT_TEXT[area][1][value][0], picture: schema(LAYOUT_TEXT[area][1][value][1]) };
        })
      }, function (value) {
        ctx.changed(target);
        if (area === 'hero') ctx.refresh('input[value="' + value + '"]');
      }), extra);
    });
  }

  /* ---------- 6. Kelola Section ---------- */
  /* ---------- Animasi ---------- */
  function motion(ctx) {
    const m = ctx.config.motion;
    const ch = function () { ctx.changed('hero'); };
    const parts = [
      ['heroFloat', 'Foto Hero bergerak', 'Foto terasa hidup tanpa berubah bentuk. Gayanya dipilih di atas.', 'hero'],
      ['background', 'Efek latar', 'Cahaya bergerak, kilau, dan partikel di Hero, serta cahaya halus di Footer. Tema C tetap bersih tanpa efek ini.', 'hero'],
      ['reveal', 'Muncul saat digulir', 'Bagian dan kartu muncul bertahap ketika masuk layar.', 'featured'],
      ['cardHover', 'Efek kartu', 'Kartu terangkat dan menyala saat disorot mouse, dan memberi respons saat disentuh.', 'featured']
    ];
    return [
      group('Animasi website', [
        F.toggle(bind(m, 'enabled'), { label: 'Animasi', help: 'Matikan untuk menghentikan semua gerakan, termasuk di dashboard ini.' }, function () { ch(); ctx.refresh('.field--toggle input'); }),
        F.cards(bind(m, 'intensity'), { label: 'Intensitas', class: 'choices--three', choices: [
          { value: 'low', label: 'Rendah', help: 'Hampir tidak terasa' }, { value: 'medium', label: 'Sedang', help: 'Disarankan' }, { value: 'high', label: 'Tinggi', help: 'Paling hidup' }
        ] }, ch),
        F.cards(bind(m, 'heroStyle'), { label: 'Gaya gerak foto Hero', class: 'choices--three', choices: [
          { value: 'cinematic', label: 'Sinematik', help: 'Mengambang, zoom, dan condong tipis' }, { value: 'float', label: 'Mengambang', help: 'Naik turun saja' }, { value: 'zoom', label: 'Zoom', help: 'Mendekat dan menjauh' }
        ] }, ch)
      ], 'Di HP, intensitas Tinggi otomatis diturunkan ke Sedang supaya gulir tetap lancar. Pengunjung yang mematikan animasi di perangkatnya selalu melihat halaman diam.'),
      el('fieldset', { class: 'motion-parts', disabled: !m.enabled }, el('legend', { class: 'sr-only' }, 'Bagian animasi'),
        group('Bagian yang bergerak', parts.map(function (part) {
          return F.toggle(bind(m, part[0]), { label: part[1], help: part[2] }, function () { ctx.changed(part[3]); });
        })))
    ];
  }

  function sectionName(section) {
    if (section.id === 'hero') return 'Hero';
    if (section.id === 'footer') return 'Footer';
    return section.title || C.SECTIONS.find(function (s) { return s.id === section.id; }).title;
  }

  function sections(ctx) {
    const list = ctx.config.sections;
    const locked = function (s) { return s.id === 'hero' || s.id === 'footer'; };

    function moveTo(from, to, focus) {
      const target = Math.min(list.length - 2, Math.max(1, to));
      if (target === from) return;
      const moved = list.splice(from, 1)[0];
      list.splice(target, 0, moved);
      ctx.changed();
      ctx.refresh(focus);
      ctx.announce(sectionName(moved) + ' sekarang di urutan ' + (target + 1) + ' dari ' + list.length);
    }

    const rows = list.map(function (section, index) {
      const status = el('span', { class: 'section-row__status' });
      function describe() {
        status.textContent = !section.enabled ? 'Dinonaktifkan'
          : UPB.sections.hasContent(section, ctx.config) ? 'Tampil' : 'Kosong, belum tampil';
      }
      describe();
      const name = sectionName(section);
      const arrow = function (step, icon, label) {
        const target = '[data-section="' + section.id + '"] [data-step="' + step + '"]:not(:disabled), [data-section="' + section.id + '"] a';
        return el('button', {
          type: 'button', class: 'btn btn--bare', 'data-step': step, 'aria-label': label + ' ' + name, title: label,
          disabled: index + step < 1 || index + step > list.length - 2, on: { click: function () { moveTo(index, index + step, target); } }
        }, F.icon(icon));
      };
      const toggle = el('input', { type: 'checkbox', role: 'switch', class: 'switch', checked: section.enabled, 'aria-label': 'Tampilkan ' + name });
      toggle.addEventListener('change', function () { section.enabled = toggle.checked; describe(); ctx.changed(); });
      const handle = !locked(section) && el('span', { class: 'section-row__handle', title: 'Seret untuk mengurutkan' }, F.icon('drag'));
      return el('li', { class: 'section-row' + (locked(section) ? ' is-locked' : ''), 'data-section': section.id },
        handle || el('span', { class: 'section-row__handle is-empty' }),
        el('div', { class: 'section-row__name' }, el('a', { href: '#section-' + section.id }, name), status),
        !locked(section) && el('div', { class: 'section-row__move' }, arrow(-1, 'up', 'Naikkan'), arrow(1, 'down', 'Turunkan')),
        toggle);
    });

    rows.forEach(function (row, index) {
      if (locked(list[index])) return;
      F.sortable({
        handle: row.querySelector('.section-row__handle'), rows: rows, index: index, min: 1, max: list.length - 2,
        onDrop: function (to) { moveTo(index, to, '[data-section="' + list[index].id + '"] a'); }
      });
    });

    return [el('div', { class: 'card' }, el('ul', { class: 'section-list' }, rows),
      el('p', { class: 'card__help' }, 'Pilih nama bagian untuk mengubah judul dan isinya. Hero selalu di atas dan Footer selalu di bawah.'))];
  }

  /* Isi item untuk bagian yang berupa daftar. */
  const STAT_ICON_NAMES = { graduation: 'Topi wisuda', layers: 'Lapisan', monitor: 'Layar', users: 'Orang', star: 'Bintang', trophy: 'Piala', briefcase: 'Tas kerja', eye: 'Mata', heart: 'Hati', clock: 'Jam' };
  const ITEM_EDITORS = {
    hero: {
      title: 'Statistik di bawah Hero', noun: 'Statistik', empty: 'Belum ada statistik.', name: function (i) { return [i.value, i.label].filter(Boolean).join(' '); },
      create: function () { return { value: '', label: '', icon: C.STAT_ICONS[0] }; },
      fields: function (i, ch) {
        return [
          F.text(bind(i, 'value'), { label: 'Angka', max: 20, required: 'Angka wajib diisi.', placeholder: 'Contoh: 20+' }, ch),
          F.text(bind(i, 'label'), { label: 'Keterangan', max: 60, placeholder: 'Contoh: Tahun Mengajar' }, ch),
          F.select(bind(i, 'icon'), { label: 'Ikon', choices: C.STAT_ICONS.map(function (id) { return [id, STAT_ICON_NAMES[id]]; }) }, function () { ch(); })
        ];
      }
    },
    education: {
      title: 'Daftar unggulan', noun: 'Poin', empty: 'Belum ada poin unggulan.', name: function (i) { return i.text; },
      create: function () { return { text: '' }; },
      fields: function (i, ch) { return [F.text(bind(i, 'text'), { label: 'Teks', max: 120, required: 'Teks wajib diisi.' }, ch)]; }
    },
    experience: {
      noun: 'Pengalaman', empty: 'Belum ada pengalaman.', name: function (i) { return i.role; },
      create: function () { return { role: '', organization: '', location: '', start: '', end: '', current: false, description: '' }; },
      fields: function (i, ch, ctx) {
        return [
          F.text(bind(i, 'role'), { label: 'Jabatan atau peran', max: 120, required: 'Jabatan wajib diisi.' }, ch),
          F.text(bind(i, 'organization'), { label: 'Perusahaan atau organisasi', max: 120 }, ch),
          F.text(bind(i, 'location'), { label: 'Lokasi', max: 120 }, ch),
          F.text(bind(i, 'start'), { label: 'Mulai', placeholder: '2024 atau 2024-03', check: 'date', help: 'Tahun saja sudah cukup.' }, ch),
          F.toggle(bind(i, 'current'), { label: 'Masih berjalan' }, function () { ch(); ctx.refresh('[data-item="' + i.id + '"] .switch'); }),
          !i.current && F.text(bind(i, 'end'), { label: 'Selesai', placeholder: '2025 atau 2025-08', check: 'date', help: 'Kosongkan bila tidak perlu ditampilkan.' }, ch),
          F.text(bind(i, 'description'), { label: 'Deskripsi', rows: 4, max: 3000 }, ch)
        ];
      }
    },
    skills: {
      noun: 'Keahlian', empty: 'Belum ada keahlian.', name: function (i) { return i.name; },
      create: function () { return { name: '', group: '', level: null }; },
      fields: function (i, ch) {
        return [
          F.text(bind(i, 'name'), { label: 'Nama keahlian', max: 80, required: 'Nama keahlian wajib diisi.' }, ch),
          F.text(bind(i, 'group'), { label: 'Kelompok', max: 80, placeholder: 'Contoh: Desain', help: 'Keahlian dengan kelompok yang sama ditampilkan bersama.' }, ch),
          F.select(bind(i, 'level'), { label: 'Tingkat', number: true, choices: [['', 'Tidak ditampilkan'], [1, '1, dasar'], [2, '2'], [3, '3, menengah'], [4, '4'], [5, '5, ahli']], help: 'Hanya terlihat pada layout Bar tingkat.' }, function () { ch(); })
        ];
      }
    },
    services: {
      noun: 'Layanan', empty: 'Belum ada layanan.', name: function (i) { return i.name; },
      create: function () { return { name: '', description: '', note: '', url: '' }; },
      fields: function (i, ch) {
        return [
          F.text(bind(i, 'name'), { label: 'Nama layanan', max: 120, required: 'Nama layanan wajib diisi.' }, ch),
          F.text(bind(i, 'description'), { label: 'Deskripsi', rows: 4, max: 1500 }, ch),
          F.text(bind(i, 'note'), { label: 'Harga atau keterangan', max: 120, placeholder: 'Contoh: Mulai 2 minggu' }, ch),
          F.text(bind(i, 'url'), { label: 'Tautan', type: 'url', check: 'link' }, ch)
        ];
      }
    },
    testimonials: {
      noun: 'Testimoni', empty: 'Belum ada testimoni.', name: function (i) { return i.name; },
      create: function () { return { quote: '', name: '', role: '', photo: { mediaId: null, alt: '' } }; },
      fields: function (i, ch, ctx) {
        return [
          F.text(bind(i, 'quote'), { label: 'Kutipan', rows: 4, max: 1500, required: 'Kutipan wajib diisi.', help: 'Gunakan kutipan asli dengan izin pemberinya.' }, ch),
          F.text(bind(i, 'name'), { label: 'Nama', max: 120 }, ch),
          F.text(bind(i, 'role'), { label: 'Jabatan dan perusahaan', max: 160 }, ch),
          imageField(ctx, { label: 'Foto', ref: i.photo, folder: 'profile', maxSide: 400, scrollTo: 'testimonials', alt: true })
        ];
      }
    },
    articles: {
      noun: 'Artikel', empty: 'Belum ada artikel.', name: function (i) { return i.title; },
      create: function () { return { title: '', date: '', summary: '', body: '', url: '' }; },
      fields: function (i, ch) {
        return [
          F.text(bind(i, 'title'), { label: 'Judul', max: 200, required: 'Judul artikel wajib diisi.' }, ch),
          F.text(bind(i, 'date'), { label: 'Tanggal', type: 'date', placeholder: '2024-03-21', check: 'date' }, ch),
          F.text(bind(i, 'summary'), { label: 'Ringkasan', rows: 3, max: 600 }, ch),
          F.text(bind(i, 'body'), { label: 'Isi artikel', rows: 8, max: 20000, help: 'Pengunjung membukanya langsung di halaman.' }, ch),
          F.text(bind(i, 'url'), { label: 'Tautan ke artikel di tempat lain', type: 'url', check: 'link' }, ch)
        ];
      }
    }
  };

  function sectionDetail(ctx, section) {
    const def = C.SECTIONS.find(function (s) { return s.id === section.id; });
    const ch = function () { ctx.changed(section.id); };
    const editor = ITEM_EDITORS[section.id];
    const isProjects = ['featured', 'portfolio', 'digital-products', 'education', 'ai-studio'].indexOf(section.id) >= 0;
    const elsewhere = {
      hero: ['Isi Hero berasal dari ', ['identity', 'Identitas & Profil'], ' dan ', ['photo', 'Foto Profil'], '. Susunannya ada di ', ['layout', 'Layout'], '.'],
      footer: ['Footer memakai nama, menu, dan tautan dari ', ['identity', 'Identitas & Profil'], ' dan ', ['social', 'Media Sosial'], '.'],
      about: ['Teksnya berasal dari ', ['identity', 'Identitas & Profil'], '.'],
      contact: ['Isinya berasal dari ', ['contact', 'Kontak'], ' dan ', ['social', 'Media Sosial'], '.']
    }[section.id];
    return [
      el('p', {}, el('a', { class: 'back', href: '#sections' }, F.icon('back'), 'Semua bagian')),
      group('Tampilan', [
        F.toggle(bind(section, 'enabled'), { label: 'Tampilkan bagian ini' }, ch),
        !def.lock && F.text(bind(section, 'title'), { label: 'Judul', max: 120, required: 'Judul bagian wajib diisi.' }, ch),
        !def.lock && F.text(bind(section, 'description'), { label: 'Deskripsi', rows: 3, max: 600 }, ch),
        section.id !== 'footer' && F.toggle(bind(section, 'showInNav'), { label: 'Tampilkan di menu website' }, ch),
        section.id !== 'footer' && F.text(bind(section, 'navLabel'), { label: 'Nama di menu', max: 40, help: 'Pilih kata yang pendek.' }, ch)
      ]),
      section.id === 'education' && group('Gambar dan video', [
        imageField(ctx, { label: 'Gambar', ref: section.image, folder: 'projects', maxSide: 1400, scrollTo: section.id, alt: true, help: 'Tampil di samping judul. Ukuran mendatar paling cocok.' }),
        F.text(bind(section, 'videoUrl'), { label: 'Tautan video', type: 'url', check: 'url', placeholder: 'https://www.youtube.com/watch?v=...', help: 'Tombol putar muncul di atas gambar setelah tautan diisi.' }, ch)
      ]),
      editor && group(editor.title || 'Isi', itemList(ctx, {
        items: section.items, noun: editor.noun, empty: editor.empty, name: editor.name, create: editor.create, scrollTo: section.id,
        fields: function (item, change) { return editor.fields(item, function () { change(); }, ctx); }
      })),
      isProjects && notice(el('p', {}, 'Bagian ini ' + (section.id === 'education' ? 'juga ' : '') + 'menampilkan proyek' + (def.categories ? ' berkategori ' + def.categories.map(function (id) {
        return C.CATEGORIES.find(function (c) { return c.id === id; }).label;
      }).join(' dan ') : section.id === 'featured' ? ' yang ditandai featured' : ' dari semua kategori') + ', yang dikelola di ', el('a', { href: '#projects' }, 'Manajemen Proyek'), '.')),
      elsewhere && notice(el('p', {}, elsewhere.map(function (part) { return Array.isArray(part) ? el('a', { href: '#' + part[0] }, part[1]) : part; })))
    ];
  }

  /* ---------- 8. Media Sosial ---------- */
  const PLATFORMS = ['Instagram', 'LinkedIn', 'GitHub', 'YouTube', 'TikTok', 'Facebook', 'X', 'Threads', 'Behance', 'Dribbble', 'ArtStation', 'WhatsApp', 'Telegram', 'Lainnya'];
  function social(ctx) {
    return group('Tautan media sosial', itemList(ctx, {
      items: ctx.config.social, noun: 'Tautan', empty: 'Belum ada media sosial.', scrollTo: 'contact',
      name: function (i) { return i.label || i.platform; },
      create: function () { return { platform: 'Instagram', label: '', url: '', visible: true }; },
      fields: function (i, ch) {
        const known = PLATFORMS.indexOf(i.platform) >= 0 ? PLATFORMS : [i.platform].concat(PLATFORMS);
        return [
          F.select(bind(i, 'platform'), { label: 'Platform', choices: known.map(function (p) { return [p, p]; }) }, function () { ch(); }),
          F.text(bind(i, 'url'), { label: 'Alamat profil', type: 'url', check: 'url', required: 'Alamat profil wajib diisi.', placeholder: 'https://' }, function () { ch(); }),
          F.text(bind(i, 'label'), { label: 'Teks tautan', max: 60, help: 'Kosongkan untuk memakai nama platform.' }, function () { ch(); }),
          F.toggle(bind(i, 'visible'), { label: 'Tampilkan di website' }, function () { ch(); })
        ];
      }
    }));
  }

  /* ---------- 9. Kontak ---------- */
  function contact(ctx) {
    const c = ctx.config.contact;
    const ch = function () { ctx.changed('contact'); };
    return [
      group('Email', [
        F.text(bind(c, 'email'), { label: 'Alamat email', type: 'email', max: 200, check: 'email' }, ch),
        F.toggle(bind(c, 'showEmail'), { label: 'Tampilkan email di website' }, ch)
      ]),
      group('Telepon', [
        F.text(bind(c, 'phone'), { label: 'Nomor telepon (opsional)', type: 'tel', max: 40, check: 'phone', placeholder: '+62 812 3456 7890' }, ch),
        F.toggle(bind(c, 'showPhone'), { label: 'Tampilkan telepon di website', help: 'Siapa pun di internet bisa melihat nomor yang ditampilkan. Nomor yang tidak ditampilkan pun ikut tersimpan di file website, jadi kosongkan bila bersifat pribadi.' }, ch)
      ]),
      group('Tombol tambahan', [
        F.text(bind(c, 'ctaLabel'), { label: 'Teks tombol', max: 60, placeholder: 'Contoh: Atur jadwal' }, ch),
        F.text(bind(c, 'ctaUrl'), { label: 'Tautan tombol', type: 'url', check: 'link', placeholder: 'https://' }, ch)
      ], 'Tombol muncul setelah teks dan tautannya terisi.')
    ];
  }

  /* ---------- 10. SEO & Metadata ---------- */
  function seo(ctx) {
    const s = ctx.config.seo;
    const i = ctx.config.identity;
    const title = el('p', { class: 'serp__title' });
    const address = el('p', { class: 'serp__url' });
    const description = el('p', { class: 'serp__text' });
    function show() {
      title.textContent = s.title || [i.brandName || i.fullName, i.jobTitle].filter(Boolean).join(' – ');
      address.textContent = s.siteUrl || 'https://nama.github.io';
      description.textContent = s.description || i.shortBio || i.tagline;
    }
    const ch = function () { show(); ctx.changed(); };
    show();
    return [
      group('Hasil pencarian', [
        el('div', { class: 'serp' }, title, address, description),
        F.text(bind(s, 'title'), { label: 'Judul halaman', max: 120, count: 60, help: 'Kosongkan untuk memakai nama dan jabatan.' }, ch),
        F.text(bind(s, 'description'), { label: 'Deskripsi halaman', rows: 3, max: 320, count: 155, help: 'Kosongkan untuk memakai deskripsi singkat.' }, ch),
        F.text(bind(s, 'siteUrl'), { label: 'Alamat website', type: 'url', check: 'url', placeholder: 'https://nama.github.io/portofolio/', help: 'Diperlukan agar gambar muncul saat tautan dibagikan.' }, ch)
      ], 'Perkiraan tampilan; mesin pencari dapat menampilkannya berbeda.'),
      group('Saat dibagikan', imageField(ctx, { label: 'Gambar tautan', ref: s.ogImage, folder: 'profile', maxSide: 1200, help: 'Ukuran yang disarankan 1200 × 630 px. Kosongkan untuk memakai foto profil.' })),
      group('Lainnya', [
        F.select(bind(s, 'language'), { label: 'Bahasa tombol dan tanggal di website', choices: [['id', 'Bahasa Indonesia'], ['en', 'English']] }, ch),
        F.toggle(bind(s, 'allowIndexing'), { label: 'Izinkan mesin pencari', help: 'Bila dimatikan, mesin pencari diminta tidak menampilkan website ini. Alamatnya tetap bisa dibuka siapa pun.' }, ch)
      ])
    ];
  }

  const PANELS = [
    { id: 'overview', title: 'Pengaturan Website', menu: 'Overview', intro: 'Kelola identitas, tampilan, konten, dan proyek website Anda.', render: overview },
    { id: 'identity', title: 'Identitas & Profil', intro: 'Atur informasi utama website Anda.', target: 'hero', render: identity,
      reset: function (c, d) {
        const keep = c.identity.photo;
        c.identity = d.identity;
        c.identity.photo = keep;
      } },
    { id: 'photo', title: 'Foto Profil', intro: 'Foto yang tampil di Hero dan About.', target: 'hero', render: photo, reset: function (c, d) { c.identity.photo = d.identity.photo; } },
    { id: 'theme', title: 'Tema & Warna', intro: 'Gaya visual dan warna website.', target: 'hero', render: theme, resetLabel: 'Reset Theme', resetText: 'Warna asli tema yang sedang dipakai dikembalikan. Pilihan tema tidak berubah.',
      reset: function (c) { c.theme = UPB.theme.reset(c).theme; } },
    { id: 'layout', title: 'Layout', intro: 'Susunan setiap bagian website.', target: 'hero', render: layout, reset: function (c, d) { c.layout = d.layout; } },
    { id: 'motion', title: 'Animasi', intro: 'Gerakan dan cahaya di website.', target: 'hero', render: motion, reset: function (c, d) { c.motion = d.motion; } },
    { id: 'sections', title: 'Kelola Section', intro: 'Aktifkan, urutkan, dan isi bagian website.', render: sections, resetText: 'Urutan, judul, dan status bagian kembali ke awal. Isi seperti pengalaman dan layanan tetap disimpan.',
      reset: function (c, d) {
        const items = {};
        const education = c.sections.find(function (s) { return s.id === 'education'; });
        c.sections.forEach(function (s) { items[s.id] = s.items; });
        c.sections = d.sections;
        c.sections.forEach(function (s) { s.items = items[s.id] || []; if (s.id === 'education') { s.image = education.image; s.videoUrl = education.videoUrl; } });
      } },
    { id: 'projects', title: 'Manajemen Proyek', intro: 'Karya yang Anda tampilkan.', target: 'portfolio', render: function (ctx) { return UPB.projectManager.list(ctx); } },
    { id: 'social', title: 'Media Sosial', intro: 'Tampil di bagian Contact dan Footer.', target: 'contact', render: social, reset: function (c, d) { c.social = d.social; } },
    { id: 'contact', title: 'Kontak', intro: 'Cara pengunjung menghubungi Anda.', target: 'contact', render: contact, reset: function (c, d) { c.contact = d.contact; } },
    { id: 'seo', title: 'SEO & Metadata', intro: 'Tampilan di mesin pencari dan saat tautan dibagikan.', render: seo, reset: function (c, d) { c.seo = d.seo; } },
    { id: 'backup', title: 'Backup & Restore', intro: 'Publikasikan, cadangkan, dan pulihkan website.', render: function (ctx) { return UPB.backupRestore.panel(ctx); } }
  ];

  /* Rute "section-xxx" membuka isi satu bagian dari Kelola Section. */
  function find(route, config) {
    const panel = PANELS.find(function (p) { return p.id === route; });
    if (panel) return panel;
    if (/^project-/.test(route)) return UPB.projectManager.panelFor(route, config) || find('projects', config);
    const section = config.sections.find(function (s) { return 'section-' + s.id === route; });
    if (!section) return PANELS[0];
    return {
      id: route, parent: 'sections', title: sectionName(section), intro: '', target: section.id,
      render: function (ctx) { return sectionDetail(ctx, ctx.config.sections.find(function (s) { return s.id === section.id; })); }
    };
  }

  /* Memeriksa seluruh konfigurasi sebelum Simpan. Mengembalikan masalah pertama, atau null. */
  function firstProblem(c) {
    const problems = [];
    function add(route, message, item) { if (message) problems.push({ route: route, message: message, item: item }); }
    if (!c.identity.fullName.trim()) add('identity', 'Nama lengkap wajib diisi.');
    c.sections.forEach(function (s) {
      if (s.id !== 'hero' && s.id !== 'footer' && !s.title.trim()) add('section-' + s.id, 'Judul bagian wajib diisi.');
      if (s.videoUrl !== undefined && F.check(s.videoUrl, { check: 'url' })) add('section-' + s.id, 'Tautan video belum benar.');
      const required = { hero: ['value', 'Angka'], education: ['text', 'Teks'], experience: ['role', 'Jabatan'], skills: ['name', 'Nama keahlian'], services: ['name', 'Nama layanan'], testimonials: ['quote', 'Kutipan'], articles: ['title', 'Judul artikel'] }[s.id];
      s.items.forEach(function (item, index) {
        const where = ' (' + sectionName(s) + ' nomor ' + (index + 1) + ')';
        if (!item[required[0]].trim()) add('section-' + s.id, required[1] + ' wajib diisi' + where + '.', item.id);
        if (item.url !== undefined && F.check(item.url, { check: 'link' })) add('section-' + s.id, 'Tautan belum benar' + where + '.', item.id);
        ['start', 'end', 'date'].forEach(function (key) { if (item[key] && F.check(item[key], { check: 'date' })) add('section-' + s.id, 'Tanggal belum benar' + where + '.', item.id); });
      });
    });
    UPB.projectManager.problems(c, add);
    c.social.forEach(function (item, index) {
      add('social', F.check(item.url, { check: 'url', required: 'Alamat profil wajib diisi.' }) && 'Alamat media sosial nomor ' + (index + 1) + ' belum benar atau kosong.', item.id);
    });
    add('contact', F.check(c.contact.email, { check: 'email' }));
    add('contact', F.check(c.contact.phone, { check: 'phone' }));
    add('contact', F.check(c.contact.ctaUrl, { check: 'link' }));
    add('seo', F.check(c.seo.siteUrl, { check: 'url' }));
    return problems[0] || null;
  }

  UPB.panels = { list: PANELS, find: find, firstProblem: firstProblem, imageField: imageField, group: group };
})(window.UPB);
