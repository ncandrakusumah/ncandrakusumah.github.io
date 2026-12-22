/* Konstanta produk dan konfigurasi awal. Tidak ada logika tampilan di file ini. */
window.UPB = window.UPB || {};

(function (UPB) {
  'use strict';

  const CATEGORIES = [
    { id: 'digital-products', label: 'Digital Products' },
    { id: 'web-development', label: 'Web Development' },
    { id: 'mobile-applications', label: 'Mobile Applications' },
    { id: '3d-modeling', label: '3D Modeling & Sculpting' },
    { id: 'character-design', label: 'Character Design' },
    { id: 'graphic-design', label: 'Graphic Design & Branding' },
    { id: 'ai-creative-studio', label: 'AI Creative Studio' },
    { id: 'ai-video-production', label: 'AI Video Production' },
    { id: 'animation-motion', label: 'Animation & Motion Graphics' },
    { id: 'education-learning', label: 'Education & Learning' },
    { id: 'experimental', label: 'Experimental Projects' },
    { id: 'other', label: 'Other Projects' }
  ];

  // Pilihan pertama di setiap daftar adalah nilai awal.
  const LAYOUTS = {
    nav: ['inline', 'centered', 'minimal'],
    hero: ['split', 'centered', 'background', 'editorial'],
    projects: ['grid-3', 'grid-2', 'masonry', 'list'],
    about: ['photo-side', 'photo-top', 'text-only'],
    skills: ['grouped', 'tags', 'bars'],
    experience: ['timeline', 'list'],
    services: ['cards', 'list'],
    contact: ['split', 'centered'],
    footer: ['columns', 'simple']
  };

  /*
   * Urutan di sini adalah urutan awal bagian website.
   * lock       : posisi terkunci (hero di atas, footer di bawah)
   * categories : bagian menampilkan proyek dari kategori tersebut
   */
  const SECTIONS = [
    { id: 'hero', title: '', lock: 'first', nav: false },
    { id: 'featured', title: 'Featured Projects', nav: false },
    { id: 'portfolio', title: 'Creative Portfolio', navLabel: 'Portfolio', nav: true },
    { id: 'digital-products', title: 'Digital Products', nav: false, categories: ['digital-products'] },
    { id: 'education', title: 'Education & Innovation', navLabel: 'Education', nav: false, categories: ['education-learning'] },
    { id: 'ai-studio', title: 'AI Creative Studio', navLabel: 'AI Studio', nav: false, categories: ['ai-creative-studio', 'ai-video-production'] },
    { id: 'about', title: 'About Me', navLabel: 'About', nav: true },
    { id: 'experience', title: 'Experience', nav: true },
    { id: 'skills', title: 'Skills & Expertise', navLabel: 'Skills', nav: true },
    { id: 'services', title: 'Services', nav: true },
    { id: 'testimonials', title: 'Testimonials', nav: false },
    { id: 'articles', title: 'Articles & Journal', navLabel: 'Articles', nav: false },
    { id: 'contact', title: 'Contact', nav: true },
    { id: 'footer', title: '', lock: 'last', nav: false }
  ];

  /* Selalu mengembalikan objek baru, sehingga nilai awal tidak bisa ikut berubah. */
  function defaults() {
    const layout = {};
    Object.keys(LAYOUTS).forEach(function (key) { layout[key] = LAYOUTS[key][0]; });
    layout.heroBackground = { mediaId: null, overlay: 60 };

    return {
      schemaVersion: 1,
      appVersion: '1.0.0',
      updatedAt: '',
      identity: {
        fullName: 'Nama Anda',
        nickname: '',
        brandName: '',
        jobTitle: 'Jabatan atau keahlian utama',
        profession: '',
        tagline: 'Satu kalimat tentang apa yang Anda kerjakan dan siapa yang terbantu.',
        shortBio: '',
        fullBio: 'Ceritakan latar belakang, cara kerja, dan jenis proyek yang Anda cari. Dua atau tiga paragraf pendek sudah cukup.',
        location: '',
        photo: { mediaId: null, alt: '', ratio: '4:5', focusX: 50, focusY: 50, zoom: 1 },
        logo: { mediaId: null, alt: '' }
      },
      contact: {
        email: 'nama@example.com',
        phone: '',
        showEmail: true,
        showPhone: false,
        ctaLabel: '',
        ctaUrl: ''
      },
      social: [],
      theme: {
        id: 'executive',
        overrides: {
          executive: { primary: null, secondary: null },
          creative: { primary: null, secondary: null },
          minimal: { primary: null, secondary: null }
        }
      },
      layout: layout,
      sections: SECTIONS.map(function (def) {
        return {
          id: def.id,
          enabled: true,
          showInNav: def.nav,
          navLabel: def.navLabel || def.title,
          title: def.title,
          description: '',
          items: []
        };
      }),
      projects: [],
      seo: { title: '', description: '', siteUrl: '', ogImage: { mediaId: null }, language: 'id', allowIndexing: true },
      media: {}
    };
  }

  UPB.config = {
    APP_NAME: 'Universal Portfolio Builder',
    VERSION: '1.0.0',
    SCHEMA_VERSION: 1,
    CATEGORIES: CATEGORIES,
    LAYOUTS: LAYOUTS,
    SECTIONS: SECTIONS,
    THEMES: ['executive', 'creative', 'minimal'],
    STATUSES: ['completed', 'in-progress', 'planned', 'archived'],
    PHOTO_RATIOS: ['4:5', '1:1', '3:4'],
    MAX_GALLERY: 12,
    defaults: defaults
  };

  /* Teks antarmuka website publik. Bahasa mengikuti seo.language; selain "id" memakai "en". */
  const STRINGS = {
    id: {
      skip: 'Lewati ke konten', menu: 'Menu', close: 'Tutup', mainNav: 'Navigasi utama',
      viewWork: 'Lihat karya', contactMe: 'Hubungi saya', present: 'Sekarang',
      nickname: 'Panggilan', profession: 'Profesi', location: 'Lokasi', email: 'Email', phone: 'Telepon',
      social: 'Media sosial', website: 'Website', demo: 'Demo', github: 'GitHub', video: 'Video',
      learnMore: 'Selengkapnya', readArticle: 'Baca artikel', photoOf: 'Foto', technologies: 'Teknologi',
      backToTop: 'Kembali ke atas', level: 'Tingkat {n} dari 5', newTab: '(membuka tab baru)', otherSkills: 'Keahlian',
      allCategories: 'Semua', searchProjects: 'Cari proyek', filterCategory: 'Filter kategori', projectCount: '{n} dari {total} proyek',
      noResults: 'Tidak ada proyek yang cocok', clearFilter: 'Tampilkan semua proyek', category: 'Kategori', date: 'Tanggal', statusLabel: 'Status',
      gallery: 'Galeri', imageNumber: 'gambar {n}',
      hiddenNote: 'Bagian ini disembunyikan dari pengunjung sampai ada isinya.',
      status: { completed: 'Selesai', 'in-progress': 'Sedang dikerjakan', planned: 'Direncanakan', archived: 'Diarsipkan' },
      empty: {
        projects: 'Belum ada proyek di sini', about: 'Belum ada deskripsi diri', experience: 'Belum ada pengalaman',
        skills: 'Belum ada keahlian', services: 'Belum ada layanan', testimonials: 'Belum ada testimoni',
        articles: 'Belum ada artikel', contact: 'Belum ada kontak yang ditampilkan'
      }
    },
    en: {
      skip: 'Skip to content', menu: 'Menu', close: 'Close', mainNav: 'Main navigation',
      viewWork: 'View work', contactMe: 'Contact me', present: 'Present',
      nickname: 'Goes by', profession: 'Profession', location: 'Location', email: 'Email', phone: 'Phone',
      social: 'Social media', website: 'Website', demo: 'Demo', github: 'GitHub', video: 'Video',
      learnMore: 'Learn more', readArticle: 'Read article', photoOf: 'Photo of', technologies: 'Technologies',
      backToTop: 'Back to top', level: 'Level {n} of 5', newTab: '(opens in a new tab)', otherSkills: 'Skills',
      allCategories: 'All', searchProjects: 'Search projects', filterCategory: 'Filter by category', projectCount: '{n} of {total} projects',
      noResults: 'No matching projects', clearFilter: 'Show all projects', category: 'Category', date: 'Date', statusLabel: 'Status',
      gallery: 'Gallery', imageNumber: 'image {n}',
      hiddenNote: 'Visitors will not see this section until it has content.',
      status: { completed: 'Completed', 'in-progress': 'In progress', planned: 'Planned', archived: 'Archived' },
      empty: {
        projects: 'No projects here yet', about: 'No bio yet', experience: 'No experience yet',
        skills: 'No skills yet', services: 'No services yet', testimonials: 'No testimonials yet',
        articles: 'No articles yet', contact: 'No contact details shown yet'
      }
    }
  };

  UPB.strings = function (language) {
    return STRINGS[language === 'id' ? 'id' : 'en'];
  };
})(window.UPB);
