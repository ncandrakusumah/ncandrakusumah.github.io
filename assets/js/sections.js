/*
 * Renderer untuk setiap bagian website.
 * Setiap renderer menerima (section, ctx) dan mengembalikan isi bagian, atau null bila kosong.
 * Bagian kosong tidak pernah tampil ke pengunjung.
 */
(function (UPB) {
  'use strict';

  const U = UPB.utils;
  const el = U.el;

  /* Tautan luar dibuka di tab baru; mailto, tel, dan tautan dalam halaman tidak. */
  function link(href, label, t, options) {
    const external = /^https?:/.test(href);
    const spoken = options && options.label;
    return el('a', {
      href: href, class: options && options.class,
      target: external ? '_blank' : null, rel: external ? 'noopener noreferrer' : null,
      'aria-label': spoken ? spoken + (external ? ' ' + t.newTab : '') : null
    }, label, external && !spoken && el('span', { class: 'sr-only' }, ' ' + t.newTab));
  }

  function phoneHref(phone) { return 'tel:' + phone.replace(/[^\d+]/g, ''); }

  /* icons = true: hanya logo (Hero). Selain itu logo dan nama. */
  function socialLinks(ctx, icons) {
    const visible = ctx.config.social.filter(function (item) { return item.visible; });
    if (!visible.length) return null;
    return el('ul', { class: icons ? 'socials' : 'links', 'aria-label': ctx.t.social }, visible.map(function (item) {
      const name = item.label || item.platform || new URL(item.url).hostname;
      const logo = UPB.icons.get(item.platform);
      return el('li', {}, icons ? link(item.url, logo, ctx.t, { label: name }) : link(item.url, [logo, name], ctx.t));
    }));
  }

  function portrait(ctx, eager) {
    const identity = ctx.config.identity;
    const cutout = identity.photo.cutout && UPB.media.resolve(ctx.config, identity.photo);
    const frame = el('div', { class: cutout ? 'portrait portrait--cutout' : 'portrait' }, UPB.media.applyCrop(
      UPB.media.image(ctx.config, identity.photo, {
        alt: ctx.t.photoOf + ' ' + identity.fullName,
        eager: eager,
        fallback: function () {
          return el('span', { class: 'portrait__initials', 'aria-hidden': 'true' }, U.initials(identity.fullName));
        }
      }), identity.photo));
    frame.style.aspectRatio = identity.photo.ratio.replace(':', ' / ');
    return frame;
  }

  /* Memakai gambar latar khusus, lalu foto profil, lalu bidang warna tema. */
  function heroBackground(ctx) {
    const setting = ctx.config.layout.heroBackground;
    const custom = UPB.media.resolve(ctx.config, setting);
    const photo = ctx.config.identity.photo;
    const image = custom
      ? UPB.media.image(ctx.config, { mediaId: setting.mediaId, alt: '' }, { eager: true })
      : UPB.media.applyCrop(UPB.media.image(ctx.config, { mediaId: photo.mediaId, alt: '' }, { eager: true }), photo);
    const node = el('div', { class: 'hero__background', 'aria-hidden': 'true' }, image);
    node.style.setProperty('--overlay', setting.overlay + '%');
    return node;
  }

  /* Judul besar Hero: headline per baris, atau nama lengkap bila headline kosong. */
  function heroTitle(identity) {
    const lines = identity.headline.split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
    const node = lines.length
      ? el('h1', { class: 'hero__name hero__name--headline' }, lines.map(function (line, index) {
        return el('span', { class: lines.length > 1 && index === lines.length - 1 ? 'accent' : null }, line + (index < lines.length - 1 ? ' ' : ''));
      }))
      : el('h1', { class: 'hero__name' }, identity.fullName);
    const text = lines.length ? lines : [identity.fullName];
    const longest = function (parts) { return Math.max.apply(null, parts.map(function (part) { return part.length || 1; })); };
    node.style.setProperty('--longest', longest(text.join(' ').split(/\s+/)));
    node.style.setProperty('--line-length', longest(text));
    return node;
  }

  function stats(section, ctx) {
    return section.items.length > 0 && el('ul', { class: 'stats', 'aria-label': ctx.t.stats }, section.items.map(function (item) {
      return el('li', { class: 'stat' }, UPB.icons.get(item.icon),
        el('p', {}, el('strong', {}, item.value), el('span', {}, item.label)));
    }));
  }

  function hero(section, ctx) {
    const identity = ctx.config.identity;
    const layout = ctx.config.layout;
    const actions = [];
    // Tombol hanya dibuat bila tujuannya benar-benar ada di halaman.
    const work = ['featured', 'portfolio'].find(ctx.isShown);
    const second = ['about', 'contact'].find(ctx.isShown);
    if (work) actions.push(el('a', { class: 'button', href: '#' + work }, UPB.icons.get('play'), ctx.t.viewWork));
    if (second) {
      actions.push(el('a', { class: work ? 'button button--quiet' : 'button', href: '#' + second }, second === 'about' ? ctx.t.aboutMe : ctx.t.contactMe));
    }
    const full = layout.hero === 'background';
    // Pada layout Split, gambar latar bersifat opsional.
    const backdrop = full || (layout.hero === 'split' && UPB.media.resolve(ctx.config, layout.heroBackground));
    const badge = identity.profession || (identity.headline && identity.jobTitle);
    return [
      backdrop && heroBackground(ctx),
      el('div', { class: 'hero__text' },
        badge && el('p', { class: 'hero__badge' }, badge),
        heroTitle(identity),
        !identity.headline && identity.jobTitle && el('p', { class: 'hero__role' }, identity.jobTitle),
        identity.tagline && el('p', { class: 'hero__tagline' }, identity.tagline),
        actions.length > 0 && el('p', { class: 'hero__actions' }, actions),
        socialLinks(ctx, true)),
      !full && el('div', { class: 'hero__visual' }, portrait(ctx, true)),
      stats(section, ctx)
    ];
  }

  function projects(section, ctx) {
    const items = UPB.portfolio.select(ctx.config, section);
    if (!items.length) return null;
    return section.id === 'portfolio' ? UPB.portfolio.browser(ctx.config, items) : UPB.portfolio.grid(ctx.config, items, section.id === 'featured');
  }

  /* Gambar, judul, dan daftar unggulan bersebelahan. Dipakai bagian Education. */
  function spotlight(section, ctx, head) {
    const picture = UPB.media.image(ctx.config, section.image, { alt: section.title });
    return el('div', { class: picture ? 'spotlight' : 'spotlight spotlight--text' },
      picture && el('div', { class: 'spotlight__media' }, picture,
        section.videoUrl && link(section.videoUrl, UPB.icons.get('play'), ctx.t, { label: ctx.t.playVideo + ': ' + section.title, class: 'spotlight__play' })),
      el('div', {}, head,
        section.items.length > 0 && el('ul', { class: 'checks' }, section.items.map(function (item) {
          return el('li', {}, UPB.icons.get('check'), item.text);
        })),
        !picture && section.videoUrl && el('p', {}, link(section.videoUrl, ctx.t.playVideo, ctx.t, { class: 'button' }))));
  }
  function hasSpotlight(section, config) {
    return section.id === 'education' && Boolean(section.items.length || section.videoUrl || UPB.media.resolve(config, section.image));
  }

  function about(section, ctx) {
    const identity = ctx.config.identity;
    if (!identity.shortBio && !identity.fullBio) return null;
    const facts = [
      [ctx.t.nickname, identity.nickname], [ctx.t.profession, identity.profession], [ctx.t.location, identity.location]
    ].filter(function (fact) { return fact[1]; });
    // Inisial sudah tampil di Hero, jadi di sini hanya foto asli yang ditampilkan.
    const withPhoto = ctx.config.layout.about !== 'text-only' && UPB.media.resolve(ctx.config, identity.photo);
    return el('div', { class: withPhoto ? 'about about--photo' : 'about' },
      withPhoto && el('div', { class: 'about__photo' }, portrait(ctx, false)),
      el('div', {},
        identity.shortBio && el('p', { class: 'about__lead' }, identity.shortBio),
        identity.fullBio && el('div', { class: 'prose' }, U.paragraphs(identity.fullBio)),
        facts.length > 0 && el('dl', { class: 'facts' }, facts.map(function (fact) {
          return el('div', {}, el('dt', {}, fact[0]), el('dd', {}, fact[1]));
        }))));
  }

  function experience(section, ctx) {
    if (!section.items.length) return null;
    const lang = ctx.config.seo.language;
    return el('ol', { class: 'timeline' }, section.items.map(function (item) {
      const start = U.formatDate(item.start, lang);
      const end = item.current ? ctx.t.present : U.formatDate(item.end, lang);
      const period = [start, end].filter(Boolean).join(' – ');
      const place = [item.organization, item.location].filter(Boolean).join(', ');
      return el('li', { class: item.current ? 'timeline__item is-current' : 'timeline__item' },
        el('p', { class: 'timeline__period' }, period),
        el('div', {},
          el('h3', {}, item.role),
          place && el('p', { class: 'muted' }, place),
          item.description && el('div', { class: 'prose' }, U.paragraphs(item.description))));
    }));
  }

  function levelBar(level, t) {
    const fill = el('span', {});
    fill.style.width = level * 20 + '%';
    return el('span', { class: 'level', role: 'img', 'aria-label': t.level.replace('{n}', level) }, fill);
  }

  function skills(section, ctx) {
    if (!section.items.length) return null;
    const bars = ctx.config.layout.skills === 'bars';
    const groups = new Map();
    section.items.forEach(function (item) {
      const name = item.group || ctx.t.otherSkills;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(item);
    });
    return el('div', { class: 'skills' }, Array.from(groups, function (entry) {
      return el('div', { class: 'skills__group' },
        el('h3', {}, entry[0]),
        el('ul', {}, entry[1].map(function (item) { 
          return el('li', {}, el('span', {}, item.name), bars && item.level && levelBar(item.level, ctx.t));
        })));
    }));
  }

  function services(section, ctx) {
    if (!section.items.length) return null;
    return el('ul', { class: 'services' }, section.items.map(function (item) {
      return el('li', { class: 'service' },
        el('h3', {}, item.name),
        item.description && el('div', { class: 'prose' }, U.paragraphs(item.description)),
        item.note && el('p', { class: 'service__note' }, item.note),
        item.url && el('p', {}, link(item.url, ctx.t.learnMore, ctx.t, { label: ctx.t.learnMore + ': ' + item.name })));
    }));
  }

  function testimonials(section, ctx) {
    if (!section.items.length) return null;
    return el('ul', { class: 'quotes' }, section.items.map(function (item) {
      return el('li', {}, el('figure', { class: 'quote' },
        el('blockquote', {}, U.paragraphs(item.quote)),
        (item.name || item.role) && el('figcaption', {},
          UPB.media.image(ctx.config, item.photo, { class: 'quote__photo' }),
          el('span', {}, item.name && el('strong', {}, item.name), item.role && el('span', { class: 'muted' }, item.role)))));
    }));
  }

  function articles(section, ctx) {
    if (!section.items.length) return null;
    return el('ul', { class: 'articles' }, section.items.map(function (item) {
      return el('li', { class: 'article' },
        el('p', { class: 'muted' }, item.date && el('time', { datetime: item.date }, U.formatDate(item.date, ctx.config.seo.language, true))),
        el('div', {},
          el('h3', {}, item.url ? link(item.url, item.title, ctx.t) : item.title),
          item.summary && el('p', {}, item.summary),
          item.body && el('details', {}, el('summary', {}, ctx.t.readArticle), el('div', { class: 'prose' }, U.paragraphs(item.body)))));
    }));
  }

  function contactRows(ctx) {
    const contact = ctx.config.contact;
    const rows = [];
    if (contact.showEmail && contact.email) rows.push([ctx.t.email, 'mailto:' + contact.email, contact.email]);
    if (contact.showPhone && contact.phone) rows.push([ctx.t.phone, phoneHref(contact.phone), contact.phone]);
    return rows;
  }

  function contact(section, ctx) {
    const c = ctx.config.contact;
    const rows = contactRows(ctx);
    const social = socialLinks(ctx);
    const cta = c.ctaLabel && c.ctaUrl;
    if (!rows.length && !social && !cta) return null;
    return [
      rows.length > 0 && el('dl', { class: 'contact__rows' }, rows.map(function (row) {
        return el('div', {}, el('dt', {}, row[0]), el('dd', {}, link(row[1], row[2], ctx.t)));
      })),
      social,
      cta && el('p', {}, link(c.ctaUrl, c.ctaLabel, ctx.t, { class: 'button' }))
    ];
  }

  function footer(section, ctx) {
    const identity = ctx.config.identity;
    const name = identity.brandName || identity.fullName;
    const social = socialLinks(ctx);
    const columns = ctx.config.layout.footer === 'columns';
    return [
      columns && el('div', { class: 'footer__columns' },
        el('div', {},
          el('p', { class: 'footer__name' }, name),
          identity.jobTitle && el('p', {}, identity.jobTitle)),
        ctx.navItems.length > 0 && el('ul', { class: 'links' }, ctx.navItems.map(function (item) {
          return el('li', {}, el('a', { href: '#' + item.id }, item.navLabel));
        })),
        social),
      el('div', { class: 'footer__row' },
        el('p', {}, '© ' + new Date().getFullYear() + ' ' + name),
        !columns && social,
        el('p', {}, el('a', { href: '#top' }, ctx.t.backToTop)))
    ];
  }

  const RENDERERS = {
    hero: hero, featured: projects, portfolio: projects, 'digital-products': projects, education: projects,
    'ai-studio': projects, about: about, experience: experience, skills: skills, services: services,
    testimonials: testimonials, articles: articles, contact: contact, footer: footer
  };

  /* Menentukan apakah bagian punya isi, tanpa perlu tahu cara menggambarnya. */
  function hasContent(section, config) {
    if (section.id === 'hero' || section.id === 'footer') return true;
    if (hasSpotlight(section, config)) return true;
    if (RENDERERS[section.id] === projects) return UPB.portfolio.select(config, section).length > 0;
    if (section.id === 'about') return Boolean(config.identity.shortBio || config.identity.fullBio);
    if (section.id === 'contact') {
      return Boolean(contact(section, { config: config, t: UPB.strings(config.seo.language) }));
    }
    return section.items.length > 0;
  }

  function emptyState(section, ctx) {
    const key = RENDERERS[section.id] === projects ? 'projects' : section.id;
    const isProjects = key === 'projects';
    return el('div', { class: isProjects ? 'empty empty--projects' : 'empty' },
      isProjects && el('img', { class: 'empty__art', src: 'assets/icons/folder-plus.svg', alt: '', width: 128, height: 104 }),
      el('p', { class: 'empty__title' }, ctx.t.empty[key]),
      el('p', { class: 'muted' }, isProjects ? ctx.t.noProjectsNote : ctx.t.hiddenNote),
      // Hanya ada di Preview dalam Customizer, tempat tombolnya bisa membuka formulir.
      isProjects && ctx.onAddProject && el('p', { class: 'empty__actions' },
        el('button', { type: 'button', class: 'button', on: { click: function () { ctx.onAddProject(section); } } }, UPB.icons.get('plus'), 'Tambah Proyek'),
        el('button', { type: 'button', class: 'button button--quiet', on: { click: ctx.onManageProjects } }, UPB.icons.get('gear'), 'Kelola Proyek')));
  }

  function render(section, ctx) {
    const content = RENDERERS[section.id](section, ctx);
    if (section.id === 'hero') return el('section', { id: 'hero', class: 'hero' }, content);
    if (section.id === 'footer') return el('footer', { id: 'footer', class: 'footer' }, el('div', { class: 'wrap' }, content));

    const wide = RENDERERS[section.id] === projects;
    const heading = 'heading-' + section.id;
    // Kata pertama judul memakai warna aksen bila judulnya lebih dari satu kata.
    const words = /^(\S+)(\s[\s\S]+)$/.exec(section.title);
    const seeAll = section.id === 'featured' && content && ctx.isShown('portfolio');
    const head = el('header', { class: 'section__head' },
      el('div', {},
        el('h2', { id: heading }, words ? [el('span', { class: 'accent' }, words[1]), words[2]] : section.title),
        section.description && el('p', { class: 'section__intro' }, section.description)),
      seeAll && el('a', { class: 'section__more', href: '#portfolio' }, ctx.t.viewAll, UPB.icons.get('arrow')));
    const body = hasSpotlight(section, ctx.config)
      ? el('div', { class: 'section__body' }, spotlight(section, ctx, head), content)
      : [head, el('div', { class: 'section__body' }, content || emptyState(section, ctx))];
    return el('section', { id: section.id, class: 'section section--' + (wide ? 'projects' : section.id), 'aria-labelledby': heading },
      el('div', { class: wide ? 'wrap' : 'wrap wrap--split' }, body));
  }

  UPB.sections = { render: render, hasContent: hasContent, link: link };
})(window.UPB);
