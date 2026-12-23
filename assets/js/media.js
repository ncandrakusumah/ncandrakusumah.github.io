/*
 * Gambar: menampilkan referensi gambar, serta memeriksa dan mengompres file yang diunggah.
 */
(function (UPB) {
  'use strict';

  const el = UPB.utils.el;

  /*
   * Alamat sementara (blob:) untuk gambar yang masih berada di browser pemilik.
   * Kosong di website publik, sehingga gambar dibaca dari file aslinya.
   */
  const localUrls = new Map();

  function setLocal(blobs) {
    localUrls.forEach(function (url, id) {
      if (!blobs.has(id)) { URL.revokeObjectURL(url); localUrls.delete(id); }
    });
    blobs.forEach(function (blob, id) {
      if (!localUrls.has(id)) localUrls.set(id, URL.createObjectURL(blob));
    });
  }

  function resolve(config, ref) {
    const known = ref && ref.mediaId && Object.prototype.hasOwnProperty.call(config.media, ref.mediaId);
    if (!known) return null;
    const media = config.media[ref.mediaId];
    return localUrls.has(ref.mediaId) ? Object.assign({}, media, { file: localUrls.get(ref.mediaId) }) : media;
  }

  /*
   * Membuat <img>, atau elemen pengganti bila gambar belum ada.
   * Pengganti yang sama dipakai jika file gambar gagal dimuat.
   */
  function image(config, ref, options) {
    const media = resolve(config, ref);
    if (!media) return options.fallback ? options.fallback() : null;
    const img = el('img', {
      src: media.file, alt: ref.alt || options.alt || '', width: media.width, height: media.height,
      class: options.class, loading: options.eager ? 'eager' : 'lazy', decoding: 'async',
      fetchpriority: options.eager ? 'high' : null
    });
    img.addEventListener('error', function () {
      const replacement = options.fallback && options.fallback();
      if (replacement) img.replaceWith.apply(img, [].concat(replacement).filter(Boolean));
      else img.remove();
    }, { once: true });
    return img;
  }

  /* Titik fokus dan zoom diterapkan lewat CSS, sehingga gambar asli tidak pernah dipotong. */
  function applyCrop(node, photo) {
    if (!node || node.tagName !== 'IMG') return node;
    const position = photo.focusX + '% ' + photo.focusY + '%';
    node.style.objectPosition = position;
    node.style.transformOrigin = position;
    if (photo.zoom !== 1) node.style.transform = 'scale(' + photo.zoom + ')';
    return node;
  }

  /* ---------- Upload ---------- */
  const MAX_BYTES = 10 * 1024 * 1024;
  const EXTENSIONS = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

  /* Jenis file ditentukan dari isinya, karena ekstensi dan MIME bisa dipalsukan atau salah. */
  async function sniff(file) {
    const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const ascii = String.fromCharCode.apply(null, b);
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
    if (ascii.slice(1, 4) === 'PNG' && b[0] === 0x89) return 'image/png';
    if (ascii.slice(0, 4) === 'RIFF' && ascii.slice(8, 12) === 'WEBP') return 'image/webp';
    return '';
  }

  /* Jenis gambar bila isinya benar-benar bisa dibuka, atau teks kosong. */
  async function verify(blob) {
    const type = await sniff(blob);
    if (!type) return '';
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    try { await img.decode(); return type; } catch (error) { return ''; } finally { URL.revokeObjectURL(url); }
  }

  function toBlob(canvas, type, quality) {
    return new Promise(function (resolveBlob) { canvas.toBlob(resolveBlob, type, quality); });
  }

  function hasTransparency(canvas) {
    const small = document.createElement('canvas');
    small.width = small.height = 64;
    const ctx = small.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(canvas, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
    return false;
  }

  /*
   * Memeriksa lalu mengompres gambar. Gambar selalu dibuat ulang, sehingga data
   * tersembunyi di foto (misalnya lokasi GPS) tidak ikut terpublikasi.
   * Melempar Error dengan pesan yang siap ditampilkan.
   */
  async function process(file, maxSide) {
    if (file.size > MAX_BYTES) throw new Error('Ukuran file ' + (file.size / 1048576).toFixed(1) + ' MB. Batasnya 10 MB per gambar.');
    const type = await sniff(file);
    if (!type) throw new Error('File ini bukan gambar JPG, PNG, atau WebP.');

    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      try { await img.decode(); } catch (error) { throw new Error('Gambar tidak bisa dibuka. File mungkin rusak.'); }
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      let blob = await toBlob(canvas, 'image/webp', 0.86);
      // Browser tanpa pembuat WebP mengembalikan PNG; foto biasa lebih kecil sebagai JPEG.
      if (blob && blob.type !== 'image/webp' && !hasTransparency(canvas)) blob = await toBlob(canvas, 'image/jpeg', 0.88);
      if (!blob) throw new Error('Gambar tidak bisa diproses di browser ini.');
      return { blob: blob, width: canvas.width, height: canvas.height, extension: EXTENSIONS[blob.type], transparent: hasTransparency(canvas) };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  UPB.media = { resolve: resolve, image: image, applyCrop: applyCrop, setLocal: setLocal, process: process, verify: verify };
})(window.UPB);
