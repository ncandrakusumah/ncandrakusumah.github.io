/*
 * Kerangka Customizer: status data, navigasi, Preview, Simpan, Batal, dan Reset.
 *
 * working : yang sedang diedit (memori)      -> tampil di Preview
 * saved   : Draft terakhir di browser ini    -> tujuan Simpan, asal Batal
 * published: isi data/site-data.js           -> yang dilihat pengunjung
 */
(function (UPB) {
  'use strict';

  const U = UPB.utils;
  const el = U.el;
  const F = UPB.fields;
  const $ = function (id) { return document.getElementById(id); };

  let published = UPB.schema.normalize(window.UPB_SITE_DATA);
  let saved = published;
  let savedAt = '';
  let working = U.clone(published);
  let baseline = published;       // pembanding untuk mencatat proyek mana yang berubah
  let blobs = new Map();          // semua gambar lokal yang dikenal, termasuk yang belum disimpan
  let stored = new Set();         // ID gambar yang sudah ada di IndexedDB
  let current = null;
  let saving = false;
  let keepAlert = false;          // pesan Simpan tetap tampil saat pengguna diarahkan ke kolom yang salah
  const openItems = new Set();

  /* ---------- Bantuan data ---------- */
  function usedMedia(config) {
    const ids = new Set();
    JSON.stringify(config, function (key, value) { if (key === 'mediaId' && value) ids.add(value); return value; });
    return ids;
  }

  /* Bentuk baku untuk disimpan dan dibandingkan: rapi, lengkap, tanpa gambar yang tidak dipakai. */
  function finalize(config) {
    const clean = UPB.schema.normalize(config);
    const used = usedMedia(clean);
    Object.keys(clean.media).forEach(function (id) { if (!used.has(id)) delete clean.media[id]; });
    clean.updatedAt = '';
    return clean;
  }
  function same(a, b) { return JSON.stringify(finalize(a)) === JSON.stringify(finalize(b)); }
  // Perbandingan mentah: spasi yang baru diketik pun dianggap perubahan.
  function isDirty() { return JSON.stringify(working) !== JSON.stringify(saved); }

  function localBlobs(config) {
    const used = usedMedia(config);
    return new Map(Array.from(blobs).filter(function (entry) { return used.has(entry[0]); }));
  }

  /* ---------- Status dan tombol ---------- */
  function updateStatus() {
    const dirty = isDirty();
    const state = dirty ? ['dirty', 'Belum disimpan']
      : same(saved, published) ? ['same', 'Sama dengan website publik']
        : ['draft', 'Draft tersimpan, belum dipublikasikan'];
    $('status').dataset.state = state[0];
    $('status').textContent = state[1];
    $('save').disabled = saving;
    $('cancel').disabled = !dirty || saving;
    document.body.classList.toggle('is-dirty', dirty);
    // Dashboard ikut diam bila animasi website dimatikan.
    document.documentElement.classList.toggle('no-motion', !working.motion.enabled);
  }

  /* ---------- Preview ---------- */
  const frame = $('preview-frame');
  let previewReady = false;
  let previewTimer = 0;
  let pendingScroll = '';

  /* Proyek tanpa judul dibuang saat dirapikan, jadi Preview memberinya judul sementara. */
  function previewConfig() {
    const copy = U.clone(working);
    copy.projects.forEach(function (project) { if (!project.title.trim()) project.title = 'Tanpa judul'; });
    return copy;
  }

  function sendPreview() {
    if (!previewReady) return;
    frame.contentWindow.postMessage({
      type: 'upb-preview', config: previewConfig(), blobs: localBlobs(working), scrollTo: pendingScroll, detail: (current && current.detail) || ''
    }, location.protocol === 'file:' ? '*' : location.origin);
    pendingScroll = '';
  }
  function schedulePreview(scrollTo) {
    if (scrollTo) pendingScroll = scrollTo;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(sendPreview, 120);
  }

  window.addEventListener('message', function (event) {
    if (event.source !== frame.contentWindow || !event.data) return;
    if (event.data.type === 'upb-add-project') {
      const section = UPB.config.SECTIONS.find(function (item) { return item.id === event.data.section; });
      UPB.projectManager.add(ctx, section && section.categories && section.categories[0]);
      return;
    }
    if (event.data.type === 'upb-manage-projects') { ctx.go('projects'); showPreview(false); return; }
    if (event.data.type !== 'upb-preview-ready') return;
    previewReady = true;
    $('preview-problem').hidden = true;
    schedulePreview(current && current.target);
  });
  /* Preview bisa sudah selesai dimuat sebelum skrip ini berjalan dan sinyal siapnya terlewat, jadi Customizer menyapanya. */
  function greetPreview() {
    if (!previewReady && frame.contentWindow) frame.contentWindow.postMessage({ type: 'upb-preview-hello' }, location.protocol === 'file:' ? '*' : location.origin);
  }
  frame.addEventListener('load', greetPreview);
  greetPreview();
  setTimeout(function () { if (!previewReady) $('preview-problem').hidden = false; }, 8000);

  /* Website digambar pada lebar perangkat asli, lalu diperkecil agar muat. */
  const DEVICES = { desktop: 1280, tablet: 820, phone: 390 };
  let device = matchMedia('(min-width: 1180px)').matches ? 'desktop' : 'phone';
  function fitPreview() {
    const stage = $('preview-stage');
    if (!stage.clientWidth) return;
    const width = DEVICES[device];
    const scale = Math.min(1, stage.clientWidth / width);
    frame.style.width = width + 'px';
    frame.style.height = stage.clientHeight / scale + 'px';
    frame.style.transform = 'scale(' + scale + ')';
    frame.style.left = Math.max(0, (stage.clientWidth - width * scale) / 2) + 'px';
    document.querySelectorAll('[data-device]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.device === device)); });
  }
  new ResizeObserver(fitPreview).observe($('preview-stage'));
  document.querySelectorAll('[data-device]').forEach(function (button) {
    button.addEventListener('click', function () { device = button.dataset.device; fitPreview(); });
  });

  function showPreview(open) {
    document.body.classList.toggle('show-preview', open);
    $('preview-toggle').setAttribute('aria-expanded', String(open));
    // Di layar kecil hanya ikonnya yang terlihat; teksnya tetap dibaca pembaca layar.
    $('preview-toggle').replaceChildren(F.icon(open ? 'edit' : 'eye'), el('span', {}, open ? 'Edit' : 'Preview'));
    if (open) fitPreview();
  }
  $('preview-toggle').addEventListener('click', function () { showPreview(!document.body.classList.contains('show-preview')); });

  /* ---------- Yang bisa dipakai setiap panel ---------- */
  function storeImage(ready, ref, folder) {
    const id = U.uid('m_');
    blobs.set(id, ready.blob);
    // Nama file ini dipakai saat website dipublikasikan.
    working.media[id] = { file: 'assets/images/' + folder + '/' + id + '.' + ready.extension, width: ready.width, height: ready.height };
    ref.mediaId = id;
    UPB.media.setLocal(blobs);
    $('alerts').replaceChildren();
  }

  const ctx = {
    get config() { return working; },
    get savedAt() { return savedAt; },
    get saved() { return saved; },
    localBlob: function (id) { return blobs.get(id); },
    ensureSaved: ensureSaved,
    saveNow: async function () { return !isDirty() || await save(); },
    markPublished: function (config) { published = finalize(config); published.updatedAt = config.updatedAt; updateStatus(); },
    openPublish: openPublish,
    refreshPublish: function () { if (current.id === 'backup') renderPanel('#github-token input'); }, replaceAll: replaceAll, resetEverything: resetEverything,
    changed: function (scrollTo) { updateStatus(); schedulePreview(typeof scrollTo === 'string' ? scrollTo : ''); },
    refresh: function (focusSelector) { renderPanel(focusSelector); },
    go: function (route) { location.hash = route; },
    openPreview: function () { showPreview(true); $('preview-toggle').focus(); },
    announce: function (message) { $('live').textContent = ''; setTimeout(function () { $('live').textContent = message; }, 60); },
    isOpen: function (id) { return openItems.has(id); },
    setOpen: function (id, open) { if (open) openItems.add(id); else openItems.delete(id); },
    storeImage: storeImage,
    addImage: async function (file, ref, folder, maxSide) { storeImage(await UPB.media.process(file, maxSide), ref, folder); },
    imageUrl: function (id) {
      const media = id && UPB.media.resolve(working, { mediaId: id });
      return media ? media.file : '';
    },
    localImages: function () {
      const list = Array.from(localBlobs(working).values());
      const bytes = list.reduce(function (sum, blob) { return sum + blob.size; }, 0);
      return list.length ? list.length + ' gambar, ' + Math.max(1, Math.round(bytes / 1024)) + ' KB' : 'Tidak ada';
    }
  };

  /* ---------- Mode gelap dan terang dashboard ---------- */
  function showMode() {
    const light = document.documentElement.dataset.mode === 'light';
    $('mode-toggle').setAttribute('aria-checked', String(!light));
    $('mode-knob').replaceChildren(F.icon(light ? 'sun' : 'moon'));
  }
  $('mode-toggle').addEventListener('click', function () {
    const mode = document.documentElement.dataset.mode === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.mode = mode;
    try { localStorage.setItem('upb:dashboard-mode', mode); } catch (error) { /* pilihan hanya berlaku sampai halaman ditutup */ }
    showMode();
  });
  showMode();
  $('brand').prepend(UPB.icons.get('gear'));
  $('topbar-name').prepend(UPB.icons.get('gear'));
  $('back').append(F.icon('arrowBack'));
  $('menu-toggle').append(F.icon('menu'));
  // Di layar kecil sakelar gelap/terang pindah ke menu supaya bagian atas tetap lega.
  const wideScreen = matchMedia('(min-width: 900px)');
  function placeMode() {
    if (wideScreen.matches) $('menu-toggle').before($('mode-toggle'));
    else $('version').before($('mode-toggle'));
  }
  wideScreen.addEventListener('change', placeMode);
  placeMode();
  // Website memakai tanda ini untuk menghilangkan lencana Baru di menunya.
  try { localStorage.setItem('upb:customizer-seen', '1'); } catch (error) { /* hanya hiasan */ }
  $('public-link').append(F.icon('external'));
  $('save').prepend(F.icon('save'));
  $('publish').prepend(F.icon('publish'));
  $('publish').addEventListener('click', function () { UPB.publish.run(ctx); });

  /* ---------- Navigasi ---------- */
  const TABS = [['identity', 'Identitas'], ['theme', 'Tema'], ['layout', 'Layout'], ['motion', 'Animasi'], ['sections', 'Section'], ['projects', 'Proyek'], ['social', 'Sosial'], ['contact', 'Kontak'], ['seo', 'SEO'], ['backup', 'Backup']];
  function renderMenu() {
    $('tabs').replaceChildren.apply($('tabs'), TABS.map(function (tab) { return el('a', { href: '#' + tab[0] }, F.icon(tab[0]), tab[1]); }));
    $('menu').replaceChildren.apply($('menu'), UPB.panels.list.map(function (panel) {
      return el('li', {}, el('a', { href: '#' + panel.id }, F.icon(panel.id), panel.menu || panel.title));
    }));
  }

  /* Menggambar ulang panel yang sama tanpa kehilangan posisi gulir dan fokus. */
  function renderPanel(focusSelector) {
    current = UPB.panels.find(current.id, working);
    // Halaman yang dibuka bisa hilang, misalnya proyek baru yang dibatalkan.
    if (location.hash && location.hash !== '#' + current.id) history.replaceState(null, '', '#' + current.id);
    $('panel-title').textContent = current.title;
    $('panel-intro').textContent = current.intro;
    $('reset').hidden = !current.reset;
    $('reset').textContent = current.resetLabel || 'Reset';
    const body = $('panel-body');
    const top = $('editor').scrollTop;
    body.replaceChildren();
    U.append(body, [current.render(ctx)]);
    $('editor').scrollTop = top;
    if (focusSelector) {
      // Pilihan dipisahkan koma dan dicoba berurutan, bukan menurut letaknya di halaman.
      const target = focusSelector.split(', ').map(function (one) { return body.querySelector(one); }).find(Boolean);
      if (target) target.focus();
    }
  }

  /* Setelah Simpan, kolom diikat ke data baru tanpa memindahkan kursor pengguna. */
  function rebuildKeepingFocus() {
    const query = 'input, textarea, select, button, a, summary';
    const active = document.activeElement;
    const index = Array.from($('panel-body').querySelectorAll(query)).indexOf(active);
    const caret = index >= 0 && /^(text|url|tel|search|textarea)$/.test(active.type) ? active.selectionStart : null;
    renderPanel();
    const next = index >= 0 ? $('panel-body').querySelectorAll(query)[index] : $('panel-title');
    if (!next) return;
    next.focus({ preventScroll: true });
    if (caret !== null && next.setSelectionRange) next.setSelectionRange(caret, caret);
  }

  function navigate(moveFocus) {
    const route = location.hash.slice(1) || 'overview';
    UPB.projectManager.removeUntouched(working, route.replace(/^project-/, ''));
    current = UPB.panels.find(route, working);
    updateStatus();
    const owner = current.parent || current.id;
    document.querySelectorAll('#menu a, #tabs a').forEach(function (link) {
      // Foto Profil tidak punya tab sendiri; ia bagian dari Identitas.
      const here = link.hash === '#' + owner || (link.parentNode === $('tabs') && owner === 'photo' && link.hash === '#identity');
      if (here) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const tab = $('tabs').querySelector('[aria-current]');
    $('tabs').scrollLeft = tab ? tab.offsetLeft - ($('tabs').clientWidth - tab.offsetWidth) / 2 : 0;
    // Panah kembali: rincian ke daftarnya, panel ke Overview, Overview ke website.
    $('back').setAttribute('href', current.parent ? '#' + current.parent : current.id === 'photo' ? '#identity' : current.id === 'overview' ? 'index.html' : '#overview');
    document.body.classList.toggle('is-overview', current.id === 'overview');
    document.title = current.title + ' – Customizer';
    renderPanel();
    // Animasi masuk hanya saat berpindah menu, bukan saat panel digambar ulang karena diedit.
    const body = $('panel-body');
    body.classList.remove('is-entering');
    void body.offsetWidth;
    body.classList.add('is-entering');
    if (!keepAlert) $('alerts').replaceChildren();
    keepAlert = false;
    $('editor').scrollTop = 0;
    setDrawer(false);
    showPreview(false);
    if (current.target) schedulePreview(current.target);
    if (moveFocus) $('panel-title').focus();
  }
  window.addEventListener('hashchange', function () { navigate(true); });

  /* Membuka panel publikasi dan menaruh kursor di kolom yang masih kosong. Pesannya tetap tampil. */
  function openPublish(selector) {
    if (current.id === 'backup') { renderPanel(selector); return; }
    keepAlert = true;
    window.addEventListener('hashchange', function () { renderPanel(selector); }, { once: true });
    location.hash = 'backup';
  }

  function setDrawer(open, returnFocus) {
    document.body.classList.toggle('show-menu', open);
    $('menu-toggle').setAttribute('aria-expanded', String(open));
    $('workspace').inert = open;
    if (open) $('menu').querySelector('[aria-current]').focus();
    else if (returnFocus) $('menu-toggle').focus();
  }
  $('menu-toggle').addEventListener('click', function () { setDrawer(!document.body.classList.contains('show-menu'), true); });
  $('scrim').addEventListener('click', function () { setDrawer(false, true); });
  // Memilih menu yang sedang terbuka tidak mengubah alamat, jadi laci ditutup di sini.
  $('menu').addEventListener('click', function (event) { if (event.target.closest('a')) setDrawer(false); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && document.body.classList.contains('show-menu')) setDrawer(false, true);
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); save(); }
  });
  matchMedia('(min-width: 900px)').addEventListener('change', function () { setDrawer(false); });

  /* ---------- Simpan, Batal, Reset ---------- */
  /* Mengembalikan true bila benar-benar tersimpan. */
  async function save() {
    if (saving || !isDirty() || document.querySelector('dialog[open]')) return false;
    const problem = UPB.panels.firstProblem(working);
    if (problem) {
      if (problem.item) openItems.add(problem.item);
      F.toast('Belum disimpan. ' + problem.message, 'error');
      if (location.hash.slice(1) !== problem.route) { keepAlert = true; location.hash = problem.route; }
      else renderPanel(problem.item ? '[data-item="' + problem.item + '"] input, [data-item="' + problem.item + '"] textarea' : '');
      return false;
    }

    saving = true;
    updateStatus();
    try {
      // Draft bisa saja sudah diubah dari tab lain sejak halaman ini dibuka.
      let other = null;
      try { other = UPB.storage.readDraft(); } catch (ignored) { /* rusak: akan ditimpa, salinannya sudah disisihkan */ }
      if (other && other.savedAt !== savedAt) {
        const yes = await F.dialog({ title: 'Timpa Draft dari tab lain?', body: 'Customizer juga dibuka di tab lain dan menyimpan perubahan lebih baru. Melanjutkan akan menggantinya dengan isi tab ini.', confirm: 'Timpa', danger: true });
        if (!yes) return false;
      }
      const next = finalize(working);
      UPB.projectManager.stamp(next, baseline);
      const snapshot = JSON.stringify(working);
      const nextBlobs = localBlobs(next);
      const draft = await UPB.storage.saveDraft(next, nextBlobs, stored);
      saved = baseline = next;
      savedAt = draft.savedAt;
      stored = new Set(nextBlobs.keys());
      // Ketikan yang masuk selama proses simpan tidak boleh hilang.
      if (JSON.stringify(working) === snapshot) {
        working = U.clone(next);
        blobs = nextBlobs;
        UPB.media.setLocal(blobs);
        rebuildKeepingFocus();
      }
      UPB.storage.persist();
      F.toast('Tersimpan di browser ini. Pengunjung belum melihat perubahan ini.');
      $('alerts').replaceChildren();
      return true;
    } catch (error) {
      F.toast('Gagal menyimpan. ' + error.message + ' Perubahan Anda masih ada di halaman ini.', 'error');
      return false;
    } finally {
      saving = false;
      updateStatus();
    }
  }
  $('save').addEventListener('click', function () {
    if (isDirty()) save();
    else F.toast('Tidak ada perubahan baru. Semuanya sudah tersimpan.');
  });

  /* Backup dan Export selalu memakai Draft yang tersimpan, supaya isinya jelas. */
  async function ensureSaved() {
    if (!isDirty()) return true;
    const yes = await F.dialog({ title: 'Simpan perubahan dulu?', body: 'Ada perubahan yang belum disimpan. File yang dibuat selalu berisi data yang sudah tersimpan.', confirm: 'Simpan dan lanjutkan' });
    return yes && await save();
  }

  /* Mengganti seluruh isi yang sedang diedit. Draft tersimpan tidak disentuh sampai Simpan. */
  function replaceAll(config, images) {
    working = finalize(config);
    baseline = U.clone(working); // tanggal di dalam backup dipertahankan
    blobs = new Map([...localBlobs(saved), ...images]);
    images.forEach(function (blob, id) { stored.delete(id); }); // ditulis ulang saat Simpan
    UPB.media.setLocal(blobs);
    openItems.clear();
    renderPanel();
    updateStatus();
    schedulePreview('hero');
  }

  async function resetEverything() {
    const before = { working: working, blobs: blobs };
    replaceAll(UPB.config.defaults(), new Map());
    if (!isDirty() || await save()) return true;
    // Gagal menyimpan: isi yang sedang diedit dikembalikan, tidak ada yang hilang.
    working = before.working;
    blobs = before.blobs;
    UPB.media.setLocal(blobs);
    renderPanel();
    updateStatus();
    schedulePreview('hero');
    return false;
  }

  $('cancel').addEventListener('click', async function () {
    const yes = await F.dialog({ title: 'Buang perubahan?', body: 'Semua perubahan sejak simpanan terakhir dibuang, termasuk foto yang baru diunggah.', confirm: 'Buang perubahan', cancel: 'Lanjut mengedit', danger: true });
    if (!yes) return;
    working = U.clone(saved);
    baseline = saved;
    blobs = localBlobs(saved);
    UPB.media.setLocal(blobs);
    renderPanel();
    updateStatus();
    schedulePreview(current.target);
    $('alerts').replaceChildren();
    F.toast('Kembali ke simpanan terakhir.');
    $('panel-title').focus();
  });

  $('reset').addEventListener('click', async function () {
    const panel = current;
    const yes = await F.dialog({
      title: (panel.resetLabel || 'Reset ' + panel.title) + '?',
      body: (panel.resetText || 'Isi panel ini kembali ke pengaturan awal.') + ' Panel lain tidak berubah, dan tombol Batal masih bisa membatalkannya sebelum Anda menekan Simpan Perubahan.',
      confirm: panel.resetLabel || 'Reset', danger: true
    });
    if (!yes) return;
    panel.reset(working, UPB.config.defaults());
    renderPanel();
    updateStatus();
    schedulePreview(panel.target);
    F.toast('Panel dikembalikan ke pengaturan awal. Tekan Simpan Perubahan untuk menyimpannya.');
  });

  window.addEventListener('beforeunload', function (event) { if (isDirty()) event.preventDefault(); });

  /* ---------- Mulai ---------- */
  async function start() {
    renderMenu();
    $('version').textContent = UPB.config.APP_NAME + ' ' + UPB.config.VERSION;
    try {
      const draft = UPB.storage.readDraft();
      if (draft) {
        savedAt = String(draft.savedAt || '');
        const fromDraft = finalize(draft.config);
        const publicIsNewer = published.updatedAt && published.updatedAt > savedAt && !same(fromDraft, published);
        const usePublic = publicIsNewer && await F.dialog({
          title: 'Website publik lebih baru', cancel: 'Tetap pakai Draft', confirm: 'Pakai versi publik',
          body: 'Data website publik lebih baru daripada Draft di browser ini. Versi mana yang ingin Anda lanjutkan? Draft tetap tersimpan sampai Anda menekan Simpan Perubahan.'
        });
        if (usePublic) {
          saved = fromDraft;
          working = finalize(published);
        } else {
          saved = fromDraft;
          working = U.clone(saved);
        }
        blobs = await UPB.storage.readBlobs(Object.keys(saved.media));
        stored = new Set(blobs.keys());
      } else {
        saved = finalize(published);
        working = U.clone(saved);
      }
    } catch (error) {
      if (!Object.keys(saved.media).length) saved = finalize(published);
      working = U.clone(saved);
      keepAlert = true;
      F.toast(error.message, 'error');
    }
    baseline = saved;
    UPB.media.setLocal(blobs);
    navigate(false);
    updateStatus();
    schedulePreview(current.target);
    document.body.classList.remove('is-loading');
  }
  start();
})(window.UPB);
