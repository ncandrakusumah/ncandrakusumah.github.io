/*
 * Penyimpanan Draft di browser ini: teks di LocalStorage, gambar di IndexedDB.
 * Tidak ada data yang dikirim ke mana pun, dan pengunjung website tidak bisa melihatnya.
 */
(function (UPB) {
  'use strict';

  // Semua website di nama.github.io berbagi satu penyimpanan, jadi kuncinya memuat folder website.
  const scope = location.pathname.replace(/[^/]*$/, '');
  const DRAFT_KEY = 'upb:' + scope + ':draft';
  const DB_NAME = 'upb-media:' + scope;
  const STORE = 'images';

  function friendly(error) {
    if (error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
      return new Error('Penyimpanan browser penuh. Hapus beberapa gambar, lalu coba Simpan lagi.');
    }
    return new Error('Browser ini menolak penyimpanan. Matikan mode privat atau izinkan data situs, lalu coba lagi.');
  }

  /* ---------- LocalStorage ---------- */
  function readDraft() {
    let raw;
    try { raw = localStorage.getItem(DRAFT_KEY); } catch (error) { throw friendly(error); }
    if (!raw) return null;
    try {
      const draft = JSON.parse(raw);
      if (!draft || typeof draft.config !== 'object' || !draft.config) throw new Error('bentuk salah');
      return draft;
    } catch (error) {
      // Data rusak disisihkan, tidak langsung ditimpa.
      try { localStorage.setItem(DRAFT_KEY + ':rusak', raw); } catch (ignored) { /* penyimpanan penuh */ }
      throw new Error('Draft di browser ini rusak dan tidak bisa dibaca. Customizer memuat data website publik.');
    }
  }

  /* ---------- IndexedDB ---------- */
  function open() {
    return new Promise(function (resolve, reject) {
      let request;
      try { request = indexedDB.open(DB_NAME, 1); } catch (error) { reject(error); return; }
      request.onupgradeneeded = function () { request.result.createObjectStore(STORE); };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  /* Menjalankan work(store) dalam satu transaksi: semua berhasil, atau tidak ada yang berubah. */
  async function transaction(mode, work) {
    let db;
    try {
      db = await open();
      return await new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE, mode);
        const request = work(tx.objectStore(STORE));
        tx.oncomplete = function () { resolve(request && request.result); };
        tx.onerror = tx.onabort = function () { reject(tx.error); };
      });
    } catch (error) {
      throw friendly(error);
    } finally {
      if (db) db.close();
    }
  }

  // Disimpan sebagai ArrayBuffer karena sebagian versi Safari bermasalah menyimpan Blob.
  async function writeBlobs(entries) {
    const rows = await Promise.all(entries.map(async function (entry) {
      return [entry[0], { type: entry[1].type, data: await entry[1].arrayBuffer() }];
    }));
    await transaction('readwrite', function (store) {
      rows.forEach(function (row) { store.put(row[1], row[0]); });
    });
  }

  async function readBlobs(ids) {
    const result = new Map();
    if (!ids.length) return result;
    const rows = await transaction('readonly', function (store) {
      const found = {};
      ids.forEach(function (id) {
        store.get(id).onsuccess = function (event) { if (event.target.result) found[id] = event.target.result; };
      });
      return { result: found };
    });
    Object.keys(rows).forEach(function (id) { result.set(id, new Blob([rows[id].data], { type: rows[id].type })); });
    return result;
  }

  /*
   * Gambar ditulis lebih dulu, lalu teks. Bila teks gagal disimpan, Draft lama tetap utuh;
   * gambar yang terlanjur tersimpan dibersihkan pada Simpan berikutnya.
   */
  async function saveDraft(config, blobs, alreadyStored) {
    const fresh = Array.from(blobs).filter(function (entry) { return !alreadyStored.has(entry[0]); });
    if (fresh.length) await writeBlobs(fresh);
    const draft = { savedAt: new Date().toISOString(), config: config };
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (error) { throw friendly(error); }
    await cleanUp(Object.keys(config.media)).catch(function () { /* sisa gambar tidak mengganggu; dicoba lagi nanti */ });
    return draft;
  }

  async function cleanUp(usedIds) {
    const keys = await transaction('readonly', function (store) { return store.getAllKeys(); });
    const unused = keys.filter(function (key) { return usedIds.indexOf(key) < 0; });
    if (unused.length) await transaction('readwrite', function (store) { unused.forEach(function (key) { store.delete(key); }); });
  }

  /* Meminta browser tidak menghapus data otomatis. Browser boleh menolak. */
  function persist() {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  }

  UPB.storage = { readDraft: readDraft, saveDraft: saveDraft, readBlobs: readBlobs, persist: persist, DRAFT_KEY: DRAFT_KEY };
})(window.UPB);
