/*
 * Backup JSON, Restore, Export Publish Package, dan Reset to Default.
 *
 * Backup JSON     : cadangan lengkap (teks dan gambar) untuk dipulihkan di Customizer.
 * Publish Package : file website siap unggah; yang dilihat pengunjung berubah setelah diunggah.
 */
(function (UPB) {
  'use strict';

  const U = UPB.utils;
  const el = U.el;
  const F = UPB.fields;
  const C = UPB.config;

  const FORMAT = 'universal-portfolio-builder-backup';
  const MAX_BACKUP_BYTES = 300 * 1024 * 1024;
  const LAST_BACKUP_KEY = UPB.storage.DRAFT_KEY + ':backup';

  /* Semua file website. Diperbarui bila ada file baru di proyek ini. */
  const FONTS = ['bricolage-grotesque-latin-ext-wght', 'bricolage-grotesque-latin-wght',
    'dm-sans-latin-ext-wght', 'dm-sans-latin-wght', 'instrument-sans-latin-ext-wght', 'instrument-sans-latin-wght', 'plus-jakarta-sans-latin-ext-wght', 'plus-jakarta-sans-latin-wght'];
  const SITE_FILES = ['favicon.ico', 'assets/icons/icon.svg']
    .concat(['style', 'responsive', 'layouts', 'themes', 'mobile', 'motion'].map(function (n) { return 'assets/css/' + n + '.css'; }))
    .concat(['config', 'theme', 'utils', 'icons', 'schema', 'media', 'seo', 'portfolio', 'sections', 'motion', 'app'].map(function (n) { return 'assets/js/' + n + '.js'; }))
    .concat(FONTS.map(function (n) { return 'assets/fonts/' + n + '-normal.woff2'; }))
    .concat(['bricolage-grotesque', 'dm-sans', 'instrument-sans', 'plus-jakarta-sans'].map(function (n) { return 'assets/fonts/LICENSE-' + n + '.txt'; }));
  const CUSTOMIZER_FILES = ['assets/css/customizer.css', 'assets/icons/folder-plus.svg']
    .concat(['storage', 'zip', 'customizer-fields', 'customizer-panels', 'project-manager', 'backup-restore', 'publish', 'customizer'].map(function (n) { return 'assets/js/' + n + '.js'; }));

  /* ---------- Bantuan ---------- */
  function today() {
    const d = new Date();
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(function (n) { return String(n).padStart(2, '0'); }).join('-');
  }
  function size(bytes) {
    return bytes < 1048576 ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : (bytes / 1048576).toFixed(1).replace('.', ',') + ' MB';
  }
  function when(iso) { return iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Belum pernah'; }

  function lastBackup() { try { return localStorage.getItem(LAST_BACKUP_KEY) || ''; } catch (error) { return ''; } }

  /* Mengunduh lewat tautan sementara. Mengembalikan false bila pengunduhan ditolak. */
  async function download(name, blob) {
    const url = URL.createObjectURL(blob);
    const link = el('a', { href: url, download: name });
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    return true;
  }

  async function fetchFile(path) {
    const response = await fetch(path, { cache: 'no-cache' });
    if (!response.ok) throw new Error(path);
    return response.blob();
  }

  /* Gambar dari browser ini, atau dari file website bila Draft berasal dari versi publik. */
  async function collectImages(ctx) {
    const images = new Map();
    const missing = [];
    for (const id of Object.keys(ctx.saved.media)) {
      let blob = ctx.localBlob(id);
      if (!blob) { try { blob = await fetchFile(ctx.saved.media[id].file); } catch (error) { missing.push(id); continue; } }
      images.set(id, blob);
    }
    return { images: images, missing: missing };
  }

  async function acceptMissing(missing) {
    return !missing.length || F.dialog({
      title: missing.length + ' gambar tidak bisa dibaca', confirm: 'Lanjutkan tanpa gambar itu', danger: true,
      body: 'Gambar ini ada di folder website, tetapi browser tidak bisa mengambilnya. Biasanya karena Customizer dibuka langsung dari folder. Buka lewat server lokal atau GitHub Pages agar lengkap.'
    });
  }

  /* ---------- Backup ---------- */
  function toBase64(blob) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(reader.result.slice(reader.result.indexOf(',') + 1)); };
      reader.onerror = function () { reject(reader.error); };
      reader.readAsDataURL(blob);
    });
  }

  async function backup(ctx) {
    if (!await ctx.ensureSaved()) return;
    const found = await collectImages(ctx);
    if (!await acceptMissing(found.missing)) return;
    const head = {
      format: FORMAT, schemaVersion: C.SCHEMA_VERSION, appVersion: C.VERSION, exportedAt: new Date().toISOString(),
      missingImages: found.missing, config: ctx.saved
    };
    // Ditulis per bagian supaya banyak gambar tidak menjadi satu teks raksasa di memori.
    const parts = [JSON.stringify(head).slice(0, -1), ',"images":{'];
    let first = true;
    for (const entry of found.images) {
      parts.push((first ? '' : ',') + JSON.stringify(entry[0]) + ':{"type":' + JSON.stringify(entry[1].type) + ',"data":"', await toBase64(entry[1]), '"}');
      first = false;
    }
    parts.push('}}');
    const file = new Blob(parts, { type: 'application/json' });
    if (!await UPB.backupRestore.download('portofolio-backup-' + today() + '.json', file)) return;
    try { localStorage.setItem(LAST_BACKUP_KEY, head.exportedAt); } catch (error) { /* hanya catatan waktu */ }
    ctx.refresh('[data-action="backup"]');
    F.toast('Backup dibuat (' + size(file.size) + '). Simpan filenya di tempat lain, misalnya Google Drive.');
  }

  /* ---------- Restore ---------- */
  function fromBase64(text) {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function isObject(value) { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }

  /*
   * Memeriksa seluruh isi backup tanpa mengubah apa pun. Melempar Error berisi alasan penolakan.
   * Belum ada versi data yang lebih lama; bila SCHEMA_VERSION naik, konversinya ditempatkan di sini.
   */
  async function readBackup(file) {
    if (file.size > MAX_BACKUP_BYTES) throw new Error('File ini terlalu besar untuk sebuah backup.');
    let data;
    try { data = JSON.parse(await file.text()); } catch (error) { throw new Error('File ini rusak atau terpotong, jadi tidak bisa dibaca.'); }
    if (!isObject(data) || data.format !== FORMAT) throw new Error('File ini bukan backup dari ' + C.APP_NAME + '.');
    if (!Number.isInteger(data.schemaVersion) || data.schemaVersion < 1) throw new Error('Versi backup ini tidak dikenal.');
    if (data.schemaVersion > C.SCHEMA_VERSION) throw new Error('Backup ini dibuat dengan versi yang lebih baru. Perbarui file website Anda dulu.');
    const raw = data.config;
    if (!isObject(raw) || !isObject(raw.identity) || !Array.isArray(raw.sections) || !Array.isArray(raw.projects) || !isObject(raw.media) || !isObject(data.images)) {
      throw new Error('Isi backup ini tidak lengkap.');
    }

    const config = UPB.schema.normalize(raw);
    const declared = Array.isArray(data.missingImages) ? data.missingImages : [];
    const blobs = new Map();
    for (const id of Object.keys(config.media)) {
      const image = data.images[id];
      if (!isObject(image)) {
        if (declared.indexOf(id) >= 0) continue;
        throw new Error('Ada gambar yang hilang dari backup ini.');
      }
      let blob;
      try { blob = new Blob([fromBase64(image.data)]); } catch (error) { throw new Error('Ada gambar yang rusak di backup ini.'); }
      const type = await UPB.media.verify(blob);
      if (!type) throw new Error('Ada gambar yang rusak di backup ini.');
      blobs.set(id, new Blob([blob], { type: type }));
    }
    return { config: config, blobs: blobs, exportedAt: data.exportedAt, missing: declared.length, skipped: raw.projects.length - config.projects.length };
  }

  async function restore(ctx, file) {
    let result;
    F.toast('Memeriksa backup…');
    try { result = await readBackup(file); } catch (error) {
      F.toast('Backup tidak dipulihkan. ' + error.message + ' Data Anda tidak berubah.', 'error');
      return;
    }
    const c = result.config;
    const notes = [
      result.skipped > 0 && result.skipped + ' proyek tidak valid akan dilewati.',
      result.missing > 0 && result.missing + ' gambar memang tidak ada di backup ini.'
    ].filter(Boolean);
    const date = new Date(result.exportedAt);
    const yes = await F.dialog({
      title: 'Pulihkan backup ini?', confirm: 'Pulihkan', danger: true,
      body: el('div', {},
        facts([['Nama', c.identity.fullName], ['Dibuat', isNaN(date) ? 'Tidak diketahui' : when(date.toISOString())], ['Proyek', String(c.projects.length)], ['Gambar', String(result.blobs.size)]]),
        notes.map(function (note) { return el('p', {}, note); }),
        el('p', {}, 'Isi Customizer sekarang diganti seluruhnya. Periksa hasilnya di Preview, lalu tekan Simpan Perubahan. Sebelum disimpan, tombol Batal masih bisa mengembalikannya.'))
    });
    if (!yes) return;
    ctx.replaceAll(c, result.blobs);
    F.toast('Backup dimuat. Periksa Preview, lalu tekan Simpan Perubahan untuk menyimpannya.');
  }

  /* ---------- Publish Package ---------- */
  function siteDataText(config) {
    // "<" ditulis sebagai kode supaya isi pengguna tidak pernah bisa menutup atau membuka tag.
    const json = JSON.stringify(config, null, 2).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return '/* Dihasilkan oleh ' + C.APP_NAME + ' ' + C.VERSION + '. Ubah lewat Customizer. */\nwindow.UPB_SITE_DATA = ' + json + ';\n';
  }

  /* Alamat dengan penanda waktu membuat browser pengunjung tidak memakai data lama. */
  function withFreshData(html, stamp) { return html.replace(/src="data\/site-data\.js(\?v=\d+)?"/, 'src="data/site-data.js?v=' + stamp + '"'); }

  /* SEO ditulis langsung ke HTML karena WhatsApp, LinkedIn, dan sejenisnya tidak menjalankan JavaScript. */
  function bakeHtml(html, config, stamp) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (!doc.getElementById('app')) throw new Error('index.html');
    UPB.seo.apply(doc, config);
    doc.documentElement.dataset.theme = config.theme.id;
    return withFreshData('<!DOCTYPE html>\n' + doc.documentElement.outerHTML + '\n', stamp);
  }
  // Halaman website yang sama dengan yang dipakai Preview.
  function ctxPage() { return document.getElementById('preview-frame').getAttribute('src'); }

  async function publish(ctx, includeCustomizer) {
    if (!await ctx.ensureSaved()) return;
    F.toast('Menyiapkan file website…');
    const found = await collectImages(ctx);
    if (!await acceptMissing(found.missing)) return;

    const now = new Date();
    const config = U.clone(ctx.saved);
    found.missing.forEach(function (id) { delete config.media[id]; });
    config.updatedAt = now.toISOString();
    // Tanpa dashboard di paketnya, tombol Customize akan menuju halaman yang tidak ada.
    if (!includeCustomizer) config.layout.customizeButton = false;
    const files = [{ name: 'data/site-data.js', data: new Blob([siteDataText(config)], { type: 'text/javascript' }) }];
    found.images.forEach(function (blob, id) { files.push({ name: config.media[id].file, data: blob }); });

    let complete = true;
    try {
      files.unshift({ name: 'index.html', data: new Blob([bakeHtml(await (await fetchFile(ctxPage())).text(), config, now.getTime())], { type: 'text/html' }) });
      for (const path of SITE_FILES.concat(includeCustomizer ? CUSTOMIZER_FILES : [])) files.push({ name: path, data: await fetchFile(path) });
      if (includeCustomizer) {
        const html = await (await fetchFile('customizer.html')).text();
        files.push({ name: 'customizer.html', data: new Blob([withFreshData(html, now.getTime())], { type: 'text/html' }) });
      }
      files.push({ name: '.nojekyll', data: new Blob([]) });
    } catch (error) {
      complete = false;
      const yes = await F.dialog({
        title: 'Buat paket pembaruan saja?', confirm: 'Buat paket pembaruan',
        body: 'Browser tidak bisa membaca file website lain, biasanya karena Customizer dibuka langsung dari folder. Paket pembaruan hanya berisi data dan gambar: salin ke folder website Anda dan timpa file lama. Judul dan gambar untuk pratinjau tautan tidak ikut diperbarui. Untuk paket lengkap, buka Customizer lewat server lokal atau GitHub Pages.'
      });
      if (!yes) return;
      files.splice(0, files.length, ...files.filter(function (file) { return /^(data\/|assets\/images\/)/.test(file.name); }));
    }
    const zip = await UPB.zip.create(files);
    if (!await UPB.backupRestore.download((complete ? 'website-portofolio-' : 'pembaruan-portofolio-') + today() + '.zip', zip)) return;
    F.toast('Paket dibuat: ' + files.length + ' file, ' + size(zip.size) + '. Website publik berubah setelah Anda mengunggahnya.'
      + (files.length > 100 ? ' GitHub menerima paling banyak 100 file sekali unggah, jadi unggah bertahap.' : ''));
  }

  /* ---------- Reset to Default ---------- */
  async function resetAll(ctx) {
    const yes = await F.dialog({
      title: 'Hapus semua data dan mulai dari awal?', confirm: 'Reset to Default', danger: true,
      body: el('div', {},
        el('p', {}, 'Yang terjadi di browser ini:'),
        el('ul', { class: 'bullets' }, ['Identitas, kontak, media sosial, dan SEO kembali ke contoh awal.', 'Foto profil dan semua gambar dihapus.', 'Tema kembali ke Dark Premium Executive, layout ke susunan awal.', 'Semua proyek dan isi bagian website dihapus.']
          .map(function (text) { return el('li', {}, text); })),
        el('p', {}, el('strong', {}, 'Langsung disimpan dan tidak bisa dibatalkan.'), ' Backup terakhir: ' + when(lastBackup()) + '. Website publik tidak berubah.'))
    });
    if (!yes) return;
    if (await ctx.resetEverything()) F.toast('Semua kembali ke pengaturan awal.');
  }

  /* ---------- Panel ---------- */
  function facts(rows) {
    return el('dl', { class: 'facts' }, rows.map(function (row) { return el('div', {}, el('dt', {}, row[0]), el('dd', {}, row[1])); }));
  }
  /* Tombol yang tidak bisa ditekan dua kali selama pekerjaannya berjalan. */
  function task(label, name, work, kind) {
    const button = F.button(label, async function () {
      if (button.getAttribute('aria-busy')) return;
      button.setAttribute('aria-busy', 'true');
      try { await work(); } catch (error) { F.toast('Tidak berhasil. ' + (error.message || 'Coba lagi.') , 'error'); } finally { button.removeAttribute('aria-busy'); }
    }, { kind: kind });
    button.dataset.action = name;
    return button;
  }

  const options = { includeCustomizer: true };
  function panel(ctx) {
    const group = UPB.panels.group;
    return [
      UPB.publish.panel(ctx),
      group('Publikasikan manual', [
        el('ol', { class: 'flow' },
          el('li', {}, 'Export file website di bawah ini, lalu ekstrak ZIP-nya.'),
          el('li', {}, 'Unggah semua isinya ke repository GitHub Anda dan timpa file lama.'),
          el('li', {}, 'Tunggu beberapa menit sampai GitHub Pages memperbarui website.')),
        !ctx.config.seo.siteUrl && el('p', { class: 'field__help' }, 'Alamat website belum diisi di ', el('a', { href: '#seo' }, 'SEO & Metadata'), ', jadi gambar tidak akan muncul saat tautan dibagikan.'),
        F.toggle({ target: options, key: 'includeCustomizer' }, { label: 'Sertakan Customizer', help: 'Supaya Anda bisa mengedit dari alamat website. Orang lain juga bisa membukanya, tetapi hanya mengubah browser mereka sendiri.' }, function () {}),
        task('Export Publish Package', 'publish', function () { return publish(ctx, options.includeCustomizer); }, 'primary')
      ], 'Tanpa token: unduh file website, lalu unggah sendiri ke GitHub.'),
      group('Backup', [
        facts([['Terakhir disimpan', when(ctx.savedAt)], ['Backup terakhir', when(lastBackup())], ['Gambar di browser ini', ctx.localImages()]]),
        task('Download Backup', 'backup', function () { return backup(ctx); }, 'primary')
      ], 'Satu file JSON berisi semua teks, pengaturan, proyek, dan gambar.'),
      group('Restore', F.filePicker('Pilih file backup', function (file) { return restore(ctx, file); }, { accept: '.json,application/json', hint: 'File .json dari Download Backup' }),
        'Pulihkan backup, atau pindahkan pekerjaan Anda dari perangkat lain.'),
      group('Tempat data disimpan', [
        el('p', {}, 'Draft hanya ada di browser dan perangkat ini. Data hilang bila data situs dihapus, dan tidak ikut pindah ke perangkat lain.'),
        el('p', {}, 'Safari di iPhone, iPad, dan Mac dapat menghapusnya bila Customizer lama tidak dibuka. Buat backup secara rutin.')
      ]),
      group('Reset to Default', task('Reset to Default', 'reset', function () { return resetAll(ctx); }, 'danger'), 'Menghapus semua data di browser ini dan memulai dari awal.')
    ];
  }

  UPB.backupRestore = {
    siteDataText: siteDataText, bakeHtml: bakeHtml, withFreshData: withFreshData, fetchFile: fetchFile, toBase64: toBase64,
    panel: panel, download: download, readBackup: readBackup, lastBackup: lastBackup, when: when, SITE_FILES: SITE_FILES, CUSTOMIZER_FILES: CUSTOMIZER_FILES
  };
})(window.UPB);
