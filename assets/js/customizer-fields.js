/*
 * Komponen form dan dialog Customizer. Tidak tahu apa pun tentang isi panel.
 * Setiap kolom terikat ke satu properti objek: bind = { target, key }.
 */
(function (UPB) {
  'use strict';

  const U = UPB.utils;
  const el = U.el;
  let counter = 0;
  function nextId() { counter += 1; return 'f' + counter; }

  /* ---------- Ikon garis 24x24 ---------- */
  const ICONS = {
    overview: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
    identity: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1-4 4-6 8-6s7 2 8 6',
    photo: 'M4 7h4l2-3h4l2 3h4v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    theme: 'M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500S14 16 15.500 16H18c2 0 3-1.500 3-4 0-5-4-9-9-9zM8 11h.01M12 8h.01M16 11h.01',
    layout: 'M4 4h16v16H4zM4 9h16M10 9v11',
    motion: 'M3 8h9M2 12h6M3 16h9M14 5l7 7-7 7',
    sections: 'M4 5h16v4H4zM4 11h16v4H4zM4 17h16v3H4z',
    projects: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
    social: 'M7 12a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM21 6a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM21 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM7 11l9-4M7 13l9 4',
    contact: 'M3 6h18v13H3zM3 7l9 7 9-7',
    seo: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21',
    backup: 'M4 13v7h16v-7M12 3v12M8 11l4 4 4-4',
    moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5',
    publish: 'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5',
    external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
    preview: 'M3 4h18v12H3zM12 16v4M8 20h8',
    plus: 'M12 5v14M5 12h14', eye: 'M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7s-7.500-2.500-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', edit: 'M4 20h4L20 8l-4-4L4 16zM14 6l4 4', camera: 'M4 7h4l2-3h4l2 3h4v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', arrowBack: 'M20 12H5M11 5l-7 7 7 7',
    menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6L6 18',
    up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', back: 'M15 5l-7 7 7 7',
    drag: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
    check: 'M5 12l5 5 9-10', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', ICONS[name]);
    svg.appendChild(path);
    return svg;
  }

  function button(label, onClick, options) {
    const o = options || {};
    return el('button', {
      type: 'button', class: 'btn' + (o.kind ? ' btn--' + o.kind : ''), disabled: o.disabled,
      'aria-label': o.iconOnly ? label : null, title: o.iconOnly ? label : null, on: { click: onClick }
    }, o.icon && icon(o.icon), !o.iconOnly && label);
  }

  /* ---------- Pemeriksaan isi kolom: mengembalikan pesan, atau teks kosong bila benar ---------- */
  const CHECKS = {
    url: function (v) { return !v || /^https?:/.test(U.safeUrl(v)) ? '' : 'Alamat ini belum benar. Contoh: https://contoh.com'; },
    link: function (v) { return !v || U.safeUrl(v) ? '' : 'Tautan ini belum benar. Contoh: https://contoh.com'; },
    email: function (v) { return !v || U.isEmail(v.trim()) ? '' : 'Alamat email ini belum benar. Contoh: nama@domain.com'; },
    phone: function (v) { return !v || (/^[\d+()\s.-]+$/.test(v) && v.replace(/\D/g, '').length >= 6) ? '' : 'Gunakan angka, spasi, dan tanda +. Contoh: +62 812 3456 7890'; },
    slug: function (v) { return !v || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) ? '' : 'Gunakan huruf kecil, angka, dan tanda hubung. Contoh: kasir-warung'; },
    date: function (v) { return !v || /^\d{4}(-(0[1-9]|1[0-2])(-\d{2})?)?$/.test(v) ? '' : 'Tulis tahun dan bulan. Contoh: 2024-03'; }
  };
  function check(value, options) {
    const text = String(value === null || value === undefined ? '' : value);
    if (options.required && !text.trim()) return options.required;
    return options.check ? CHECKS[options.check](text) : '';
  }

  /*
   * Satu kolom teks. options: label, help, type, rows, max, required (pesan), check, placeholder, count.
   */
  function text(bind, options, onChange) {
    const id = nextId();
    const input = el(options.rows ? 'textarea' : 'input', {
      id: id, rows: options.rows, type: options.rows ? null : options.type || 'text', maxlength: options.max,
      placeholder: options.placeholder, autocomplete: 'off', inputmode: options.inputmode,
      'aria-describedby': id + '-help ' + id + '-error', 'aria-required': options.required ? 'true' : null
    });
    input.value = bind.target[bind.key] || '';
    const error = el('p', { id: id + '-error', class: 'field__error' });
    const counterNode = options.count && el('span', { class: 'field__count' });

    function validate() {
      const message = check(input.value, options);
      error.textContent = message;
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
    function updateCount() { if (counterNode) counterNode.textContent = input.value.length + ' dari ' + options.count + ' huruf yang disarankan'; }

    input.addEventListener('input', function () {
      bind.target[bind.key] = input.value;
      if (input.hasAttribute('aria-invalid')) validate();
      updateCount();
      onChange();
    });
    input.addEventListener('blur', validate);
    updateCount();
    // Nilai yang sudah salah langsung ditandai; kolom wajib yang baru dibuat tidak.
    if (input.value) validate();
    return el('div', { class: 'field' },
      el('label', { for: id }, options.label, options.required && el('span', { class: 'field__required' }, ' (wajib)')),
      input, error,
      el('p', { id: id + '-help', class: 'field__help' }, options.help, options.help && counterNode && ' ', counterNode));
  }

  function toggle(bind, options, onChange) {
    const id = nextId();
    const input = el('input', { id: id, type: 'checkbox', role: 'switch', class: 'switch', checked: Boolean(bind.target[bind.key]), 'aria-describedby': options.help ? id + '-help' : null });
    input.addEventListener('change', function () { bind.target[bind.key] = input.checked; onChange(input.checked); });
    return el('div', { class: 'field field--toggle' },
      el('label', { for: id }, options.label), input,
      options.help && el('p', { id: id + '-help', class: 'field__help' }, options.help));
  }

  function select(bind, options, onChange) {
    const id = nextId();
    const node = el('select', { id: id }, options.choices.map(function (choice) {
      return el('option', { value: choice[0], selected: String(bind.target[bind.key] || '') === String(choice[0]) }, choice[1]);
    }));
    node.addEventListener('change', function () {
      bind.target[bind.key] = options.number ? (Number(node.value) || null) : node.value;
      onChange(node.value);
    });
    return el('div', { class: 'field' }, el('label', { for: id }, options.label), node,
      options.help && el('p', { class: 'field__help' }, options.help));
  }

  function range(bind, options, onChange) {
    const id = nextId();
    const output = el('output', { for: id });
    const input = el('input', { id: id, type: 'range', min: options.min, max: options.max, step: options.step || 1 });
    function show() { output.textContent = options.format(Number(input.value)); }
    input.value = bind.target[bind.key];
    input.addEventListener('input', function () { bind.target[bind.key] = Number(input.value); show(); onChange(); });
    show();
    const node = el('div', { class: 'field field--range' }, el('label', { for: id }, options.label), output, input);
    node.refresh = function () { input.value = bind.target[bind.key]; show(); };
    return node;
  }

  /* Pilihan berupa kartu bergambar; tetap radio button asli, jadi tombol panah berfungsi. */
  function cards(bind, options, onChange) {
    const name = nextId();
    return el('fieldset', { class: 'choices' + (options.class ? ' ' + options.class : '') },
      el('legend', {}, options.label),
      el('div', { class: 'choices__grid' }, options.choices.map(function (choice) {
        const input = el('input', { type: 'radio', name: name, value: choice.value, checked: bind.target[bind.key] === choice.value, class: 'sr-only' });
        input.addEventListener('change', function () { bind.target[bind.key] = choice.value; onChange(choice.value); });
        return el('label', { class: 'choice' }, input, el('span', { class: 'choice__card' },
          choice.picture, el('span', { class: 'choice__name' }, choice.label),
          choice.help && el('span', { class: 'choice__help' }, choice.help)));
      })));
  }

  /* Tombol pilih file yang juga menerima file yang diseret. */
  function filePicker(label, onFile, options) {
    const multiple = Boolean(options && options.multiple);
    // Dengan multiple, onFile menerima array berisi semua file.
    function deliver(files) { if (files.length) onFile(multiple ? files : files[0]); }
    const input = el('input', { type: 'file', multiple: multiple, accept: (options && options.accept) || '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp', class: 'sr-only' });
    input.addEventListener('change', function () {
      const files = Array.from(input.files);
      input.value = ''; // file yang sama bisa dipilih lagi
      deliver(files);
    });
    const node = el('label', { class: 'picker' }, input,
      el('strong', {}, label), el('span', {}, (options && options.hint) || 'JPG, PNG, atau WebP. Maksimal 10 MB.'));
    ['dragenter', 'dragover'].forEach(function (type) {
      node.addEventListener(type, function (event) { event.preventDefault(); node.classList.add('is-over'); });
    });
    ['dragleave', 'drop'].forEach(function (type) {
      node.addEventListener(type, function (event) { event.preventDefault(); node.classList.remove('is-over'); });
    });
    node.addEventListener('drop', function (event) { deliver(Array.from(event.dataTransfer.files)); });
    return node;
  }

  /* Tombol kecil yang langsung membuka pemilih file, tanpa area seret. */
  function fileButton(label, iconName, onFile, options) {
    const o = options || {};
    const input = el('input', { type: 'file', accept: '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp', class: 'sr-only', 'aria-label': label });
    input.addEventListener('change', function () { const file = input.files[0]; input.value = ''; if (file) onFile(file); });
    return el('label', { class: o.class || 'btn file-button', title: o.iconOnly ? label : null }, input, icon(iconName), !o.iconOnly && label);
  }

  /*
   * Mengurutkan baris dengan mouse atau sentuhan (Pointer Events).
   * options: handle, rows (semua baris), index, min, max (batas urutan), onDrop(urutanBaru).
   */
  function sortable(options) {
    const rows = options.rows;
    const from = options.index;
    const row = rows[from];
    const handle = options.handle;
    let to = null;
    let startY = 0;
    let scroller = null;
    let startScroll = 0;

    function stop() {
      to = null;
      row.classList.remove('is-dragging');
      row.style.transform = '';
      rows.forEach(function (other) { other.classList.remove('is-drop-before', 'is-drop-after'); });
    }
    handle.addEventListener('pointerdown', function (event) {
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      scroller = row.closest('.editor');
      startScroll = scroller.scrollTop;
      startY = event.clientY;
      to = from;
      row.classList.add('is-dragging');
    });
    handle.addEventListener('pointermove', function (event) {
      if (to === null) return;
      // Daftar panjang ikut bergulir saat penunjuk mendekati tepi.
      const box = scroller.getBoundingClientRect();
      if (event.clientY < box.top + 48) scroller.scrollTop -= 14;
      else if (event.clientY > box.bottom - 48) scroller.scrollTop += 14;
      row.style.transform = 'translateY(' + (event.clientY - startY + scroller.scrollTop - startScroll) + 'px)';
      // Urutan baru = jumlah baris lain yang titik tengahnya berada di atas penunjuk.
      const above = rows.filter(function (other) {
        const rect = other.getBoundingClientRect();
        return other !== row && rect.top + rect.height / 2 < event.clientY;
      }).length;
      to = Math.min(options.max, Math.max(options.min, above));
      rows.forEach(function (other, i) {
        other.classList.toggle('is-drop-before', to < from && i === to);
        other.classList.toggle('is-drop-after', to > from && i === to);
      });
    });
    handle.addEventListener('pointerup', function () {
      const target = to;
      stop();
      if (target !== null && target !== from) options.onDrop(target);
    });
    handle.addEventListener('pointercancel', stop);
  }

  /* ---------- Dialog dan notifikasi ---------- */
  /* Mengembalikan Promise<boolean>. Escape dan tombol batal berarti tidak. */
  function dialog(options) {
    return new Promise(function (resolve) {
      const opener = document.activeElement;
      document.getElementById('alerts').replaceChildren(); // pesan lama sudah tidak relevan
      const title = nextId();
      const node = el('dialog', { class: 'dialog', 'aria-labelledby': title },
        el('h2', { id: title }, options.title),
        typeof options.body === 'string' ? el('p', {}, options.body) : options.body,
        el('div', { class: 'dialog__actions' },
          button(options.cancel || 'Batal', function () { node.close('no'); }),
          button(options.confirm, function () { node.close('yes'); }, { kind: options.danger ? 'danger' : 'primary' })));
      node.addEventListener('close', function () {
        node.remove();
        if (opener && opener.isConnected) opener.focus();
        resolve(node.returnValue === 'yes');
      });
      document.body.appendChild(node);
      node.showModal();
    });
  }

  function toast(message, kind) {
    const region = document.getElementById(kind === 'error' ? 'alerts' : 'toasts');
    const node = el('div', { class: 'toast' + (kind === 'error' ? ' toast--error' : '') }, el('span', {}, message),
      button('Tutup notifikasi', function () { node.remove(); }, { icon: 'close', iconOnly: true, kind: 'bare' }));
    region.replaceChildren(node);
    // Pesan kesalahan tetap tampil sampai ditutup atau diganti.
    if (kind !== 'error') {
      setTimeout(function () { node.classList.add('is-leaving'); }, 3800);
      setTimeout(function () { node.remove(); }, 4000);
    }
    else document.getElementById('toasts').replaceChildren();
  }

  UPB.fields = {
    icon: icon, button: button, text: text, toggle: toggle, select: select, range: range, cards: cards,
    filePicker: filePicker, fileButton: fileButton, sortable: sortable, dialog: dialog, toast: toast, check: check
  };
})(window.UPB);
