/*
 * Publikasi langsung ke GitHub lewat API resminya, tanpa server perantara.
 *
 * Token hanya ada di variabel di bawah: tidak masuk LocalStorage, Draft, Backup, maupun file website,
 * dan hilang saat halaman ditutup. Yang diingat browser hanya nama repository.
 * Semua file dikirim dalam satu commit, jadi website tidak pernah setengah jadi.
 */
(function (UPB) {
  'use strict';

  const U = UPB.utils;
  const el = U.el;
  const F = UPB.fields;
  const API = 'https://api.github.com';
  const REPO_KEY = UPB.storage.DRAFT_KEY + ':repo';
  const TOKEN_PAGE = 'https://github.com/settings/personal-access-tokens/new';
  // Nama file buatan Customizer. Hanya gambar seperti ini yang boleh dihapus otomatis.
  const OWN_IMAGE = /^assets\/images\/(profile|projects)\/m_[a-z0-9]+\.(webp|jpg|png)$/;

  const access = { token: '', repo: '' };
  let confirmedRepo = '';   // konfirmasi cukup sekali per repository selama halaman terbuka
  let busy = false;
  let watch = 0;            // penanda pemantauan terakhir; yang lama berhenti sendiri
  let message = null;       // { text, state, url } untuk panel

  /* ---------- Repository ---------- */
  /* Menerima "nama/repo" atau alamat lengkap github.com. */
  function parseRepo(value) {
    const text = String(value || '').trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
    const parts = text.split('/');
    if (parts.length < 2) return null;
    const owner = parts[0];
    const name = parts[1].replace(/\.git$/, '');
    return /^[A-Za-z\d-]+$/.test(owner) && /^[\w.-]+$/.test(name) && !/^\.+$/.test(name) ? { owner: owner, name: name } : null;
  }

  /* Di alamat nama.github.io/repo, nama repository bisa ditebak. */
  function guessRepo() {
    const host = /^([a-z\d-]+)\.github\.io$/i.exec(location.hostname);
    if (!host) return '';
    const folder = location.pathname.split('/').filter(Boolean)[0];
    return host[1] + '/' + (folder && !/\.html$/.test(folder) ? folder : host[1] + '.github.io');
  }
  try { access.repo = localStorage.getItem(REPO_KEY) || guessRepo(); } catch (error) { access.repo = guessRepo(); }

  /* ---------- GitHub API ---------- */
  function explain(status, limited) {
    if (status === 401) return 'Token salah atau sudah kedaluwarsa. Buat token baru, lalu tempel lagi.';
    if (limited || status === 429) return 'GitHub sedang membatasi permintaan. Coba lagi beberapa menit lagi.';
    if (status === 403) return 'Token ini tidak boleh mengubah repository. Pastikan izin Contents diatur ke Read and write.';
    if (status === 404) return 'Repository tidak ditemukan. Periksa namanya, dan pastikan token diberi akses ke repository itu.';
    if (status === 409) return 'Repository masih kosong. Upload file website sekali secara manual dulu.';
    if (status === 422) return 'Repository berubah saat pengiriman, atau branch-nya dikunci. Coba Publikasikan sekali lagi.';
    return 'GitHub sedang bermasalah (kode ' + status + '). Coba lagi nanti.';
  }

  async function api(method, path, body) {
    let response;
    try {
      response = await fetch(API + path, {
        method: method, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + access.token, 'X-GitHub-Api-Version': '2022-11-28' },
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (error) { throw new Error('Tidak bisa terhubung ke GitHub. Periksa koneksi internet Anda.'); }
    if (response.ok) return response.json();
    if (response.status === 401) access.token = '';
    throw new Error(explain(response.status, response.headers.get('x-ratelimit-remaining') === '0'));
  }

  function decode(base64) {
    return new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, '')), function (c) { return c.charCodeAt(0); }));
  }

  /* Folder website di dalam repository: akar, atau satu-satunya subfolder yang berisi website. */
  function findRoot(paths) {
    const roots = Array.from(paths.keys()).filter(function (path) { return /(^|\/)data\/site-data\.js$/.test(path); })
      .map(function (path) { return path.slice(0, -'data/site-data.js'.length); })
      .filter(function (root) { return paths.has(root + 'index.html'); });
    if (roots.indexOf('') >= 0) return '';
    if (roots.length === 1) return roots[0];
    if (roots.length) throw new Error('Ada lebih dari satu website di repository ini, jadi tujuannya tidak jelas.');
    throw new Error('File website belum ada di repository ini. Upload isi folder website sekali secara manual dulu.');
  }

  /* ---------- Pengiriman ---------- */
  async function send(ctx, repo, progress) {
    const base = '/repos/' + repo.owner + '/' + repo.name;
    progress('Memeriksa repository…');
    const branch = (await api('GET', base)).default_branch;
    const ref = '/heads/' + branch.split('/').map(encodeURIComponent).join('/');
    const parent = (await api('GET', base + '/git/ref' + ref)).object.sha;
    const baseTree = (await api('GET', base + '/git/commits/' + parent)).tree.sha;
    const listing = await api('GET', base + '/git/trees/' + baseTree + '?recursive=1');
    const paths = new Map(listing.tree.filter(function (item) { return item.type === 'blob'; }).map(function (item) { return [item.path, item.sha]; }));
    const root = findRoot(paths);
    // Data baru di atas kode lama bisa merusak tampilan, jadi versi website di repository harus lengkap.
    if (UPB.backupRestore.SITE_FILES.some(function (file) { return !paths.has(root + file); })) {
      throw new Error('File website di repository belum versi terbaru. Upload isi folder website terbaru sekali secara manual dulu.');
    }

    const now = new Date();
    const config = U.clone(ctx.saved);
    config.updatedAt = now.toISOString();
    if (!paths.has(root + 'customizer.html')) config.layout.customizeButton = false;

    const tree = [];
    function add(path, content) { tree.push({ path: root + path, mode: '100644', type: 'blob', content: content }); }

    // Nama gambar tidak pernah dipakai ulang untuk isi lain, jadi yang sudah ada tidak dikirim lagi.
    const fresh = Object.keys(config.media).filter(function (id) { return !paths.has(root + config.media[id].file); });
    for (let i = 0; i < fresh.length; i += 1) {
      progress('Mengirim gambar ' + (i + 1) + ' dari ' + fresh.length + '…');
      const media = config.media[fresh[i]];
      const image = ctx.localBlob(fresh[i]) || await UPB.backupRestore.fetchFile(media.file).catch(function () { return null; });
      if (!image) throw new Error('Gambar ' + media.file.split('/').pop() + ' tidak bisa dibaca. Unggah ulang gambarnya di Customizer.');
      const blob = await api('POST', base + '/git/blobs', { content: await UPB.backupRestore.toBase64(image), encoding: 'base64' });
      tree.push({ path: root + media.file, mode: '100644', type: 'blob', sha: blob.sha });
    }

    progress('Mengirim isi website…');
    async function text(path) { return decode((await api('GET', base + '/git/blobs/' + paths.get(root + path))).content); }
    add('data/site-data.js', UPB.backupRestore.siteDataText(config));
    add('index.html', UPB.backupRestore.bakeHtml(await text('index.html'), config, now.getTime()));
    if (paths.has(root + 'customizer.html')) add('customizer.html', UPB.backupRestore.withFreshData(await text('customizer.html'), now.getTime()));

    // Gambar yang sudah dilepas ikut dihapus supaya tidak tertinggal di website publik.
    const used = new Set(Object.keys(config.media).map(function (id) { return config.media[id].file; }));
    paths.forEach(function (sha, path) {
      const local = path.slice(root.length);
      if (path.indexOf(root) === 0 && OWN_IMAGE.test(local) && !used.has(local)) tree.push({ path: path, mode: '100644', type: 'blob', sha: null });
    });

    const newTree = await api('POST', base + '/git/trees', { base_tree: baseTree, tree: tree });
    const commit = await api('POST', base + '/git/commits', { message: 'Perbarui website dari Customizer', tree: newTree.sha, parents: [parent] });
    // force: false = ditolak bila ada perubahan lain yang masuk lebih dulu.
    await api('PATCH', base + '/git/refs' + ref, { sha: commit.sha, force: false });
    return { config: config, url: siteUrl(repo, root, config) };
  }

  function siteUrl(repo, root, config) {
    if (config.seo.siteUrl) return config.seo.siteUrl.replace(/\/?$/, '/');
    if (/\.github\.io$/i.test(location.hostname) && access.repo.toLowerCase() === guessRepo().toLowerCase()) return new URL('.', location.href).href;
    const home = repo.owner.toLowerCase() + '.github.io';
    return 'https://' + home + '/' + (repo.name.toLowerCase() === home ? '' : repo.name + '/') + (root === 'docs/' ? '' : root);
  }

  /* Menunggu sampai GitHub Pages benar-benar menyajikan data yang baru dikirim. */
  async function waitUntilLive(url, stamp) {
    const mine = watch += 1;
    for (let i = 0; i < 40 && mine === watch; i += 1) {
      await new Promise(function (resolve) { setTimeout(resolve, UPB.publish.POLL_MS); });
      try {
        const response = await fetch(url + 'data/site-data.js?cek=' + Date.now(), { cache: 'no-store', credentials: 'omit' });
        if (response.ok && (await response.text()).indexOf(stamp) >= 0) return mine === watch ? 'live' : 'replaced';
      } catch (error) { /* belum tersedia; dicoba lagi */ }
    }
    return mine === watch ? 'timeout' : 'replaced';
  }

  /* ---------- Tampilan ---------- */
  function show(text, state, url) {
    message = { text: text, state: state, url: url };
    const node = document.getElementById('publish-status');
    if (node) fill(node);
  }
  function fill(node) {
    node.hidden = !message;
    if (!message) return;
    node.dataset.state = message.state;
    node.replaceChildren(el('span', {}, message.text));
    if (message.url) node.append(' ', el('a', { href: message.url, target: '_blank', rel: 'noopener' }, 'Buka website'));
  }
  function setBusy(value) {
    busy = value;
    document.querySelectorAll('[data-action="github"]').forEach(function (button) {
      if (value) button.setAttribute('aria-busy', 'true');
      else button.removeAttribute('aria-busy');
    });
  }

  async function run(ctx) {
    if (busy) return;
    const repo = parseRepo(access.repo);
    if (!repo || !access.token) {
      F.toast(!repo ? 'Isi nama repository dulu, contoh: nama/portofolio.' : 'Tempel token GitHub dulu. Token diminta lagi setiap kali Customizer dibuka.', 'error');
      ctx.openPublish(repo ? '#github-token input' : '#github-repo input');
      return;
    }
    setBusy(true);
    document.getElementById('alerts').replaceChildren(); // pesan gagal sebelumnya sudah tidak berlaku
    let done = null;
    try {
      const name = repo.owner + '/' + repo.name;
      if (confirmedRepo !== name) {
        const yes = await F.dialog({
          title: 'Publikasikan ke ' + name + '?', confirm: 'Publikasikan',
          body: 'Isi Customizer disimpan, lalu menggantikan isi website di repository itu. Semua pengunjung akan melihatnya. Pertanyaan ini hanya muncul sekali selama Customizer terbuka.'
        });
        if (!yes) return;
        confirmedRepo = name;
      }
      if (!await ctx.saveNow()) return;
      watch += 1;
      done = await send(ctx, repo, function (text) { show(text, 'busy'); });
      try { localStorage.setItem(REPO_KEY, name); } catch (error) { /* hanya kemudahan */ }
      ctx.markPublished(done.config);
      F.toast('Terkirim ke GitHub. Website biasanya berubah dalam beberapa menit.');
    } catch (error) {
      show('Belum terpublikasi. ' + error.message, 'error');
      F.toast('Belum terpublikasi. ' + error.message, 'error');
      if (!access.token) ctx.refreshPublish();
    } finally {
      setBusy(false);
    }
    if (!done) return;
    show('Terkirim. Menunggu GitHub memperbarui website…', 'busy');
    const result = await waitUntilLive(done.url, done.config.updatedAt);
    if (result === 'live') {
      show('Website publik sudah diperbarui. Bila masih terlihat lama, tekan Ctrl + F5.', 'done', done.url);
      F.toast('Website publik sudah diperbarui.');
    } else if (result === 'timeout') {
      show('Sudah terkirim ke GitHub, tetapi perubahannya belum terlihat di ' + done.url + '. Periksa Settings → Pages di repository, dan Alamat website di SEO & Metadata.', 'error');
    }
  }

  function field(id, label, options, help) {
    const input = el('input', Object.assign({ id: id + '-input', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', 'aria-describedby': id + '-help' }, options.attrs));
    input.value = options.value;
    input.addEventListener('input', function () { options.set(input.value.trim()); });
    return el('div', { class: 'field', id: id }, el('label', { for: id + '-input' }, label), input, el('p', { class: 'field__help', id: id + '-help' }, help));
  }

  function panel(ctx) {
    const button = F.button('Publikasikan', function () { run(ctx); }, { kind: 'primary', icon: 'publish' });
    button.dataset.action = 'github';
    if (busy) button.setAttribute('aria-busy', 'true');
    const status = el('p', { id: 'publish-status', class: 'publish-status', role: 'status' });
    fill(status);
    return UPB.panels.group('Publikasikan langsung', [
      field('github-repo', 'Repository GitHub', { value: access.repo, attrs: { type: 'text', placeholder: 'nama/portofolio' }, set: function (value) { access.repo = value; } },
        'Nama akun, garis miring, nama repository. Alamat lengkapnya juga boleh.'),
      field('github-token', 'Token GitHub', { value: access.token, attrs: { type: 'password', placeholder: 'github_pat_…' }, set: function (value) { access.token = value; } },
        'Token adalah kunci ke repository Anda, jadi jangan dibagikan. Token tidak disimpan dan diminta lagi saat Customizer dibuka ulang.'),
      el('details', { class: 'item' }, el('summary', {}, 'Cara membuat token (sekali saja)'),
        el('div', { class: 'item__body' }, el('ol', { class: 'flow' },
          el('li', {}, 'Buka ', el('a', { href: TOKEN_PAGE, target: '_blank', rel: 'noopener noreferrer' }, 'halaman token GitHub'), '. Beri nama bebas dan pilih masa berlaku.'),
          el('li', {}, 'Di Repository access, pilih Only select repositories, lalu pilih repository website ini saja.'),
          el('li', {}, 'Di Permissions, tambahkan Contents dan ubah menjadi Read and write.'),
          el('li', {}, 'Tekan Generate token, salin, lalu tempel di sini. Simpan juga di pengelola kata sandi Anda.')))),
      button, status
    ], 'Sekali klik, isi Customizer dikirim ke GitHub dan dilihat semua pengunjung.');
  }

  UPB.publish = { panel: panel, run: run, parseRepo: parseRepo, POLL_MS: 8000 };
})(window.UPB);
