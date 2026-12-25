/*
 * Mengubah data apa pun menjadi konfigurasi yang lengkap dan aman.
 * Hanya kolom yang dikenal yang disalin; nilai yang tidak valid diganti nilai awal.
 */
(function (UPB) {
  'use strict';

  const C = UPB.config;
  const U = UPB.utils;

  function obj(value) { return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
  function list(value, max) { return (Array.isArray(value) ? value : []).slice(0, max || 200); }
  function text(value, max, fallback) {
    if (typeof value !== 'string') return fallback || '';
    return value.trim().slice(0, max);
  }
  function bool(value, fallback) { return typeof value === 'boolean' ? value : fallback; }
  function pick(value, allowed, fallback) { return allowed.indexOf(value) >= 0 ? value : (fallback || allowed[0]); }
  function number(value, min, max, fallback) {
    return typeof value === 'number' && isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  }
  function id(value, fallback) { return typeof value === 'string' && /^[\w-]{1,64}$/.test(value) ? value : fallback; }
  function color(value) { return /^#[0-9a-f]{6}$/i.test(value) ? value : null; }
  function date(value) { return /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/.test(value) ? value : ''; }
  function mediaRef(value) {
    const raw = obj(value);
    return { mediaId: id(raw.mediaId, null), alt: text(raw.alt, 200) };
  }

  /* Bentuk item untuk setiap bagian yang berisi daftar. */
  const ITEMS = {
    hero: function (r) { // statistik di bawah Hero
      return { value: text(r.value, 20), label: text(r.label, 60), icon: pick(r.icon, C.STAT_ICONS) };
    },
    education: function (r) { return { text: text(r.text, 120) }; },
    experience: function (r) {
      return {
        role: text(r.role, 120), organization: text(r.organization, 120), start: date(r.start), end: date(r.end),
        current: bool(r.current, false), location: text(r.location, 120), description: text(r.description, 3000)
      };
    },
    skills: function (r) {
      return { group: text(r.group, 80), name: text(r.name, 80), level: number(r.level, 1, 5, null) };
    },
    services: function (r) {
      return { name: text(r.name, 120), description: text(r.description, 1500), note: text(r.note, 120), url: U.safeUrl(r.url) };
    },
    testimonials: function (r) {
      return { quote: text(r.quote, 1500), name: text(r.name, 120), role: text(r.role, 160), photo: mediaRef(r.photo) };
    },
    articles: function (r) {
      return {
        title: text(r.title, 200), date: date(r.date), summary: text(r.summary, 600),
        body: text(r.body, 20000), url: U.safeUrl(r.url)
      };
    }
  };
  // Kolom yang wajib terisi supaya item layak ditampilkan.
  const REQUIRED = { hero: 'value', education: 'text', experience: 'role', skills: 'name', services: 'name', testimonials: 'quote', articles: 'title' };

  function normalizeSections(raw, base) {
    const byId = {};
    base.forEach(function (section) { byId[section.id] = section; });

    const seen = {};
    const result = [];
    list(raw).forEach(function (entry) {
      const r = obj(entry);
      const d = Object.prototype.hasOwnProperty.call(byId, r.id) ? byId[r.id] : null;
      if (!d || seen[r.id]) return;
      seen[r.id] = true;
      const section = {
        id: d.id,
        enabled: bool(r.enabled, d.enabled),
        showInNav: bool(r.showInNav, d.showInNav),
        navLabel: text(r.navLabel, 40, d.navLabel),
        title: text(r.title, 120, d.title),
        description: text(r.description, 600, d.description),
        items: ITEMS[d.id]
          ? list(r.items).map(function (item, index) {
            return Object.assign({ id: id(obj(item).id, d.id + '_' + (index + 1)) }, ITEMS[d.id](obj(item)));
          }).filter(function (item) { return item[REQUIRED[d.id]]; })
          : []
      };
      if (d.id === 'education') { section.image = mediaRef(r.image); section.videoUrl = U.safeUrl(r.videoUrl); }
      result.push(section);
    });
    // Bagian yang tidak tercatat (misalnya dari versi lama) ditambahkan dengan nilai awal.
    base.forEach(function (section) { if (!seen[section.id]) result.push(section); });

    // Hero selalu pertama dan footer selalu terakhir; urutan lainnya bebas.
    const rank = { hero: -1, footer: 1 };
    return result.map(function (section, index) { return { section: section, index: index }; })
      .sort(function (a, b) { return (rank[a.section.id] || 0) - (rank[b.section.id] || 0) || a.index - b.index; })
      .map(function (entry) { return entry.section; });
  }

  function normalizeProject(entry, index) {
    const r = obj(entry);
    const links = obj(r.links);
    return {
      id: id(r.id, 'p_' + (index + 1)),
      slug: U.slugify(typeof r.slug === 'string' ? r.slug : ''),
      title: text(r.title, 160),
      category: pick(r.category, C.CATEGORIES.map(function (c) { return c.id; }), 'other'),
      summary: text(r.summary, 400),
      description: text(r.description, 10000),
      thumbnail: mediaRef(r.thumbnail),
      gallery: list(r.gallery, C.MAX_GALLERY).map(mediaRef),
      date: date(r.date),
      technologies: list(r.technologies, 30).map(function (t) { return text(t, 60); }).filter(Boolean),
      status: pick(r.status, C.STATUSES),
      links: {
        website: U.safeUrl(links.website), demo: U.safeUrl(links.demo),
        github: U.safeUrl(links.github), video: U.safeUrl(links.video)
      },
      featured: bool(r.featured, false),
      visible: bool(r.visible, true),
      createdAt: text(r.createdAt, 40),
      updatedAt: text(r.updatedAt, 40)
    };
  }

  /* Setiap proyek mendapat alamat halaman yang unik. Alamat yang sudah ada didahulukan agar tautannya tetap. */
  function assignSlugs(projects) {
    const used = {};
    const pending = [];
    projects.forEach(function (project) {
      if (project.slug && !used[project.slug]) used[project.slug] = true;
      else pending.push(project);
    });
    pending.forEach(function (project) {
      const base = project.slug || U.slugify(project.title) || U.slugify(project.id) || 'proyek';
      let slug = base;
      for (let n = 2; used[slug]; n += 1) slug = base + '-' + n;
      used[slug] = true;
      project.slug = slug;
    });
    return projects;
  }

  function normalizeMedia(raw) {
    const result = {};
    Object.keys(obj(raw)).forEach(function (key) {
      const r = obj(raw[key]);
      // Hanya gambar di dalam folder website; alamat luar dan ".." ditolak.
      if (!id(key, null) || !/^assets\/images\/[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp)$/i.test(r.file)) return;
      result[key] = {
        file: r.file,
        width: number(r.width, 1, 10000, null),
        height: number(r.height, 1, 10000, null)
      };
    });
    return result;
  }

  function normalize(input) {
    const raw = obj(input);
    const d = C.defaults();
    const identity = obj(raw.identity);
    const photo = obj(identity.photo);
    const contact = obj(raw.contact);
    const theme = obj(raw.theme);
    const layout = obj(raw.layout);
    const heroBackground = obj(layout.heroBackground);
    const seo = obj(raw.seo);

    const out = d;
    out.updatedAt = text(raw.updatedAt, 40);

    const limits = {
      fullName: 120, nickname: 60, brandName: 120, monogram: 6, headline: 160, jobTitle: 160, profession: 120,
      tagline: 240, shortBio: 600, fullBio: 8000, location: 160
    };
    Object.keys(limits).forEach(function (key) {
      out.identity[key] = text(identity[key], limits[key], d.identity[key]);
    });
    out.identity.photo = Object.assign(mediaRef(photo), {
      ratio: pick(photo.ratio, C.PHOTO_RATIOS),
      focusX: number(photo.focusX, 0, 100, 50),
      focusY: number(photo.focusY, 0, 100, 50),
      zoom: number(photo.zoom, 1, 3, 1),
      cutout: bool(photo.cutout, false)
    });
    out.identity.logo = mediaRef(identity.logo);

    const email = text(contact.email, 200, d.contact.email);
    out.contact = {
      email: U.isEmail(email) ? email : '',
      phone: text(contact.phone, 40).replace(/[^\d+()\s.-]/g, ''),
      showEmail: bool(contact.showEmail, true),
      showPhone: bool(contact.showPhone, false),
      ctaLabel: text(contact.ctaLabel, 60),
      ctaUrl: U.safeUrl(contact.ctaUrl)
    };

    out.social = list(raw.social, 30).map(function (entry, index) {
      const r = obj(entry);
      return {
        id: id(r.id, 's_' + (index + 1)), platform: text(r.platform, 40), label: text(r.label, 60),
        url: U.safeUrl(r.url), visible: bool(r.visible, true)
      };
    }).filter(function (entry) { return entry.url; });

    out.theme.id = pick(theme.id, C.THEMES);
    C.THEMES.forEach(function (name) {
      const colors = obj(obj(theme.overrides)[name]);
      out.theme.overrides[name] = { primary: color(colors.primary), secondary: color(colors.secondary) };
    });

    Object.keys(C.LAYOUTS).forEach(function (key) { out.layout[key] = pick(layout[key], C.LAYOUTS[key]); });
    out.layout.heroBackground = {
      mediaId: id(heroBackground.mediaId, null), 
      // Batas bawah menjaga teks Hero tetap terbaca di atas foto apa pun.
      overlay: number(heroBackground.overlay, 40, 95, 60)
    };

    out.layout.customizeButton = bool(layout.customizeButton, false);
    out.layout.themePicker = bool(layout.themePicker, true);

    const motion = obj(raw.motion);
    ['enabled', 'reveal', 'heroFloat', 'background', 'cardHover'].forEach(function (key) { out.motion[key] = bool(motion[key], true); });
    out.motion.intensity = pick(motion.intensity, C.INTENSITIES, 'medium');
    out.motion.heroStyle = pick(motion.heroStyle, C.HERO_STYLES);

    out.sections = normalizeSections(raw.sections, d.sections);
    out.projects = assignSlugs(list(raw.projects, 1000).map(normalizeProject).filter(function (p) { return p.title; }));
    out.seo = {
      title: text(seo.title, 120),
      description: text(seo.description, 320),
      siteUrl: /^https?:/.test(U.safeUrl(seo.siteUrl)) ? U.safeUrl(seo.siteUrl) : '',
      ogImage: { mediaId: id(obj(seo.ogImage).mediaId, null) },
      language: /^[a-z]{2}(-[A-Z]{2})?$/.test(seo.language) ? seo.language : 'id',
      allowIndexing: bool(seo.allowIndexing, true)
    };
    out.media = normalizeMedia(raw.media);
    return out;
  }

  UPB.schema = { normalize: normalize };
})(window.UPB);
