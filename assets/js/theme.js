/*
 * Mesin tema. Menandai <html> dengan tema dan layout yang dipilih, lalu menerapkan warna
 * pilihan pengguna. Warna asli tiap tema hanya ditulis di themes.css.
 */
(function (UPB) {
  'use strict';

  const root = document.documentElement;
  const MIN_CONTRAST = 4.5; // WCAG AA untuk teks biasa
  const CUSTOM = ['--primary', '--on-primary', '--primary-text', '--highlight', '--secondary', '--on-secondary', '--secondary-text', '--muted-on-surface'];

  /* ---------- Perhitungan warna (format #RRGGBB) ---------- */
  function channels(hex) {
    return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); });
  }

  function luminance(hex) {
    const c = channels(hex).map(function (value) {
      const v = value / 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function contrast(a, b) {
    const x = luminance(a);
    const y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  function mix(a, b, amount) {
    const x = channels(a);
    const y = channels(b);
    return '#' + x.map(function (value, i) {
      return Math.round(value + (y[i] - value) * amount).toString(16).padStart(2, '0');
    }).join('');
  }

  /* Warna teks di atas sebuah bidang: pilih yang paling kontras dari dua warna tema. */
  function textOn(field, light, dark) {
    const best = contrast(light, field) >= contrast(dark, field) ? light : dark;
    if (contrast(best, field) >= MIN_CONTRAST) return best;
    return contrast('#ffffff', field) >= contrast('#000000', field) ? '#ffffff' : '#000000';
  }

  /* Menggeser warna sedikit demi sedikit ke arah target sampai cukup terbaca di atas latar. */
  function readable(color, background, target) {
    for (let step = 0; step <= 20; step += 1) {
      const candidate = mix(color, target, step / 20);
      if (contrast(candidate, background) >= MIN_CONTRAST) return candidate;
    }
    return target;
  }

  function token(name) {
    return getComputedStyle(root).getPropertyValue(name).trim();
  }

  /* ---------- Penerapan ---------- */
  function applyColors(overrides) {
    CUSTOM.forEach(function (name) { root.style.removeProperty(name); });
    const bg = token('--bg');
    const text = token('--text');

    ['primary', 'secondary'].forEach(function (name) {
      const color = overrides[name];
      if (!color) return;
      root.style.setProperty('--' + name, color);
      root.style.setProperty('--on-' + name, textOn(color, text, bg));
      // Bidang memakai warna persis pilihan pengguna; teks memakai versi yang terbaca.
      root.style.setProperty('--' + name + '-text', readable(color, bg, text));
      if (name === 'primary') root.style.setProperty('--highlight', readable(color, bg, text));
    });
    // Pada Tema A warna sekunder menjadi permukaan kartu, sehingga teks redupnya ikut menyesuaikan.
    if (overrides.secondary) {
      root.style.setProperty('--muted-on-surface', readable(token('--muted'), token('--surface'), token('--on-surface')));
    }
  }

  /*
   * Tema yang dipilih pengunjung lewat menu HP. Hanya berlaku di tab ini (sessionStorage),
   * jadi website pemilik tidak berubah dan pilihan baru pemilik tetap terlihat pada kunjungan berikutnya.
   */
  const VISITOR_KEY = 'upb:visitor-theme:' + location.pathname.replace(/[^/]*$/, '');
  const inPreview = window.name === 'upb-preview';
  function visitorTheme(config) {
    if (inPreview || (config.layout && config.layout.themePicker === false)) return '';
    try {
      const id = sessionStorage.getItem(VISITOR_KEY);
      return UPB.config.THEMES.indexOf(id) >= 0 ? id : '';
    } catch (error) { return ''; }
  }
  function chooseVisitorTheme(id) {
    if (!inPreview) try { sessionStorage.setItem(VISITOR_KEY, id); } catch (error) { /* pilihan berlaku sampai halaman dimuat ulang */ }
  }

  function apply(config, themeId) {
    const id = themeId || config.theme.id;
    root.dataset.theme = id;
    Object.keys(UPB.config.LAYOUTS).forEach(function (area) {
      root.setAttribute('data-layout-' + area, config.layout[area]);
    });
    applyColors(config.theme.overrides[id]);
  }

  /* Reset Theme: salinan konfigurasi dengan warna asli untuk tema yang sedang dipakai. */
  function reset(config) {
    const copy = JSON.parse(JSON.stringify(config));
    copy.theme.overrides[copy.theme.id] = { primary: null, secondary: null };
    return copy;
  }

  // Dijalankan di <head>, sebelum CSS dan konten, supaya tema lain tidak sempat terlihat.
  // Customizer tidak punya atribut data-theme, jadi tampilannya tidak ikut berubah.
  const saved = window.UPB_SITE_DATA && window.UPB_SITE_DATA.theme;
  if (root.dataset.theme && saved && UPB.config.THEMES.indexOf(saved.id) >= 0) root.dataset.theme = visitorTheme(window.UPB_SITE_DATA) || saved.id;

  UPB.theme = {
    visitorTheme: visitorTheme, chooseVisitorTheme: chooseVisitorTheme, apply: apply, reset: reset, contrast: contrast, token: token, MIN_CONTRAST: MIN_CONTRAST
  };
})(window.UPB);
