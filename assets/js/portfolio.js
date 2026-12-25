/* Proyek di website publik: kartu, filter, pencarian, dan halaman detail. */
(function (UPB) {
  'use strict';

  const U = UPB.utils;
  const el = U.el;
  // Alat filter baru muncul bila jumlah proyek cukup banyak untuk membutuhkannya.
  const MIN_FOR_TOOLS = 4;

  function select(config, section) {
    const visible = config.projects.filter(function (project) { return project.visible; });
    if (section.id === 'featured') return visible.filter(function (project) { return project.featured; });
    const def = UPB.config.SECTIONS.find(function (item) { return item.id === section.id; });
    if (!def.categories) return visible;
    return visible.filter(function (project) { return def.categories.indexOf(project.category) >= 0; });
  }

  function categoryLabel(id) {
    const category = UPB.config.CATEGORIES.find(function (item) { return item.id === id; });
    return category ? category.label : '';
  }

  /* ---------- Pencarian, dipakai website publik dan Project Manager ---------- */
  function plain(text) { return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  /* Setiap kata harus ditemukan, di kolom mana pun. Kategori kosong berarti semua. */
  function matches(project, query, category) {
    if (category && project.category !== category) return false;
    const words = plain(query).split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const text = plain([project.title, project.summary, project.description, categoryLabel(project.category)]
      .concat(project.technologies).join(' '));
    return words.every(function (word) { return text.indexOf(word) >= 0; });
  }

  /* ---------- Kartu ---------- */
  // Tanpa thumbnail, gambar pertama di galeri menggantikannya.
  function cover(config, project) {
    if (UPB.media.resolve(config, project.thumbnail)) return project.thumbnail;
    return project.gallery.find(function (ref) { return UPB.media.resolve(config, ref); }) || project.thumbnail;
  }

  function links(project, t, className) {
    const keys = ['website', 'demo', 'github', 'video'].filter(function (key) { return project.links[key]; });
    return keys.length > 0 && el('p', { class: className }, keys.map(function (key, index) {
      const style = className === 'detail__links' ? (index ? 'button button--quiet' : 'button') : null;
      return UPB.sections.link(project.links[key], t[key], t, { label: t[key] + ': ' + project.title, class: style });
    }));
  }

  function tags(project, t) {
    return project.technologies.length > 0 && el('ul', { class: 'tags', 'aria-label': t.technologies },
      project.technologies.map(function (name) { return el('li', {}, name); }));
  }

  /* compact: kartu ringkas untuk Featured, hanya gambar, judul, dan deskripsi singkat. */
  function card(config, project, compact) {
    const t = UPB.strings(config.seo.language);
    return el('li', { class: 'project' },
      el('div', { class: 'project__media' },
        UPB.media.image(config, cover(config, project), {
          alt: project.title,
          fallback: function () {
            return el('span', { class: 'project__placeholder', 'aria-hidden': 'true' }, U.initials(project.title));
          }
        })),
      el('div', { class: 'project__body' },
        !compact && el('p', { class: 'project__meta' },
          el('span', {}, categoryLabel(project.category)),
          project.date && el('time', { datetime: project.date }, U.formatDate(project.date, config.seo.language))),
        // Tautan judul melebar menutupi seluruh kartu lewat CSS.
        el('h3', { class: 'project__title' }, el('a', { href: '#project-' + project.slug }, project.title)),
        project.summary && el('p', { class: 'project__summary' }, project.summary),
        !compact && project.status !== 'completed' && el('p', { class: 'project__status' }, t.status[project.status]),
        !compact && tags(project, t),
        !compact && links(project, t, 'project__links'),
        el('span', { class: 'project__arrow', 'aria-hidden': 'true' }, UPB.icons.get('arrowUp'))));
  }

  function grid(config, projects, compact) {
    return el('ul', { class: 'projects' }, projects.map(function (project) { return card(config, project, compact); }));
  }

  /* ---------- Creative Portfolio dengan filter dan pencarian ---------- */
  const view = { category: '', query: '' };

  function browser(config, projects) {
    const used = UPB.config.CATEGORIES.filter(function (category) {
      return projects.some(function (project) { return project.category === category.id; });
    });
    if (projects.length < MIN_FOR_TOOLS) { view.category = view.query = ''; return grid(config, projects); }
    if (!used.some(function (category) { return category.id === view.category; })) view.category = '';

    const t = UPB.strings(config.seo.language);
    const results = el('div', {});
    const count = el('p', { class: 'browser__count', role: 'status' });
    const search = el('input', { id: 'project-search', type: 'search', class: 'browser__search', autocomplete: 'off', placeholder: t.searchHint });
    search.value = view.query;
    const chips = used.length > 1 ? [{ id: '', label: t.allCategories }].concat(used).map(function (category) {
      return el('button', { type: 'button', class: 'chip', 'data-category': category.id, on: { click: function () { view.category = category.id; show(); } } },
        category.id && t.shortCategories[category.id]
          ? [el('span', { class: 'chip__full' }, category.label), el('span', { class: 'chip__short' }, t.shortCategories[category.id])] : category.label);
    }) : [];

    // Di layar kecil kategori berjajar satu baris yang bisa digeser; tombol ini membentangkan semuanya.
    const chipRow = chips.length > 0 && el('div', { id: 'project-categories', class: 'browser__chips', role: 'group', 'aria-label': t.filterCategory }, chips);
    const expand = chipRow && el('button', {
      type: 'button', class: 'browser__filter', 'aria-expanded': 'false', 'aria-controls': 'project-categories', 'aria-label': t.filterAll,
      on: { click: function () { expand.setAttribute('aria-expanded', String(chipRow.classList.toggle('is-expanded'))); } }
    }, UPB.icons.get('filter'));

    let started = false;
    function show() {
      const found = projects.filter(function (project) { return matches(project, view.query, view.category); });
      chips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.dataset.category === view.category)); });
      count.textContent = t.projectCount.replace('{n}', found.length).replace('{total}', projects.length);
      results.replaceChildren(found.length ? grid(config, found) : el('div', { class: 'empty' },
        el('p', { class: 'empty__title' }, t.noResults),
        el('button', {
          type: 'button', class: 'button', on: { click: function () { view.category = view.query = search.value = ''; show(); search.focus(); } }
        }, t.clearFilter)));
      if (started && UPB.motion) UPB.motion.enter(results);
      started = true;
    }
    search.addEventListener('input', function () { view.query = search.value; show(); });
    show();

    return [
      el('div', { class: 'browser' },
        el('div', { class: 'browser__field' }, el('label', { for: 'project-search' }, t.searchProjects),
          el('div', { class: 'browser__box' }, UPB.icons.get('search'), search, expand)),
        chipRow,
        count),
      results
    ];
  }

  /* ---------- Halaman detail ---------- */
  function detailContent(config, project, onClose) {
    const t = UPB.strings(config.seo.language);
    const main = cover(config, project);
    const gallery = project.gallery.filter(function (ref) { return ref.mediaId !== main.mediaId && UPB.media.resolve(config, ref); });
    const date = U.formatDate(project.date, config.seo.language);
    const facts = [[t.category, categoryLabel(project.category)], [t.date, date], [t.statusLabel, t.status[project.status]]]
      .filter(function (fact) { return fact[1]; });
    return [
      el('div', { class: 'detail__bar' }, el('div', { class: 'wrap' },
        el('button', { type: 'button', class: 'nav-toggle detail__close', on: { click: onClose } }, t.close))),
      el('article', { class: 'wrap detail__content' },
        el('h2', { id: 'detail-title', class: 'detail__title', tabindex: '-1' }, project.title),
        project.summary && el('p', { class: 'detail__summary' }, project.summary),
        links(project, t, 'detail__links'),
        el('div', { class: 'detail__cover' }, UPB.media.image(config, main, { alt: project.title, eager: true })),
        el('div', { class: 'detail__columns' },
          el('div', {},
            el('dl', { class: 'detail__facts' }, facts.map(function (fact) { return el('div', {}, el('dt', {}, fact[0]), el('dd', {}, fact[1])); })),
            tags(project, t)),
          el('div', { class: 'prose' }, U.paragraphs(project.description))),
        gallery.length > 0 && el('section', { 'aria-label': t.gallery }, el('ul', { class: 'detail__gallery' }, gallery.map(function (ref, index) {
          return el('li', {}, UPB.media.image(config, ref, { alt: project.title + ', ' + t.imageNumber.replace('{n}', index + 1) }));
        }))))
    ];
  }

  /*
   * modal = true : dialog biasa untuk pengunjung (fokus pindah ke dalam, Escape menutup).
   * modal = false: Preview langsung di Customizer. Fokus tidak boleh diambil dari kolom yang sedang diketik.
   */
  let dialog = null;
  function openDetail(config, project, options) {
    const same = dialog && dialog.dataset.project === project.id && dialog.dataset.modal === String(options.modal);
    const top = same ? dialog.scrollTop : 0;
    if (!same) {
      closeDetail();
      dialog = el('dialog', { class: 'detail', 'aria-labelledby': 'detail-title', 'data-project': project.id, 'data-modal': String(options.modal) });
      dialog.addEventListener('cancel', function (event) { event.preventDefault(); options.onClose(); });
      document.body.appendChild(dialog);
    }
    dialog.replaceChildren();
    U.append(dialog, detailContent(config, project, options.onClose));
    if (!same) {
      if (options.modal) { dialog.showModal(); dialog.querySelector('#detail-title').focus(); }
      else dialog.setAttribute('open', '');
    }
    dialog.scrollTop = top;
    document.documentElement.classList.add('detail-open');
  }

  function closeDetail() {
    if (!dialog) return;
    const node = dialog;
    dialog = null;
    if (node.open && node.dataset.modal === 'true') node.close(); // mengembalikan fokus ke kartu
    node.remove();
    document.documentElement.classList.remove('detail-open');
  }

  UPB.portfolio = {
    select: select, grid: grid, browser: browser, matches: matches, categoryLabel: categoryLabel, cover: cover,
    openDetail: openDetail, closeDetail: closeDetail
  };
})(window.UPB);
