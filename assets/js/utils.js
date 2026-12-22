/* Fungsi bantu tanpa ketergantungan pada modul lain. */
(function (UPB) {
  'use strict';

  /*
   * Membuat elemen dengan aman. Teks selalu masuk sebagai text node, tidak pernah
   * sebagai HTML, sehingga konten pengguna tidak bisa menjalankan skrip.
   */
  function el(tag, attrs) {
    const node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      const value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key === 'class') node.className = value;
      else if (key === 'on') Object.keys(value).forEach(function (type) { node.addEventListener(type, value[type]); });
      else node.setAttribute(key, value === true ? '' : String(value));
    });
    append(node, Array.prototype.slice.call(arguments, 2));
    return node;
  }

  function append(node, children) {
    children.forEach(function (child) {
      if (Array.isArray(child)) append(node, child);
      else if (child instanceof Node) node.appendChild(child);
      else if (child !== null && child !== undefined && child !== false && child !== '') {
        node.appendChild(document.createTextNode(String(child)));
      }
    });
  }

  /* Baris kosong memisahkan paragraf; satu baris baru tetap menjadi baris baru (lewat CSS). */
  function paragraphs(text) {
    return String(text || '').split(/\n\s*\n/).map(function (part) { return part.trim(); })
      .filter(Boolean).map(function (part) { return el('p', {}, part); });
  }

  /* Mengembalikan URL yang aman, atau teks kosong. "contoh.com" dianggap https://contoh.com. */
  function safeUrl(value) {
    let text = String(value || '').trim();
    if (!text) return '';
    if (/^[\w-]+(\.[\w-]+)+([/?#:].*)?$/.test(text)) text = 'https://' + text;
    try {
      const url = new URL(text);
      return ['https:', 'http:', 'mailto:', 'tel:'].indexOf(url.protocol) >= 0 ? url.href : '';
    } catch (error) {
      return '';
    }
  }

  function isEmail(value) {
    return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value);
  }

  /* Menerima YYYY, YYYY-MM, atau YYYY-MM-DD. Hari tidak ditampilkan kecuali diminta. */
  function formatDate(value, language, withDay) {
    const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(value || '');
    if (!match) return '';
    if (!match[2]) return match[1];
    const options = { year: 'numeric', month: 'short' };
    if (withDay && match[3]) options.day = 'numeric';
    // Dibuat sebagai waktu lokal agar tanggal tidak bergeser karena zona waktu.
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3] || 1));
    return new Intl.DateTimeFormat(language, options).format(date);
  }

  function initials(name) {
    const words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    const picked = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]];
    return picked.map(function (word) { return Array.from(word)[0]; }).join('').toUpperCase();
  }

  function uid(prefix) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    return prefix + Array.from(bytes, function (b) { return b.toString(36).padStart(2, '0'); }).join('');
  }

  /* "Kasir Warung #2" menjadi "kasir-warung-2". Kosong bila tidak ada huruf Latin atau angka. */
  function slugify(text) {
    return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  UPB.utils = {
    uid: uid, clone: clone, slugify: slugify,
    el: el, append: append, paragraphs: paragraphs, safeUrl: safeUrl,
    isEmail: isEmail, formatDate: formatDate, initials: initials
  };
})(window.UPB);
