/*
 * Judul, deskripsi, dan Open Graph. Bekerja pada dokumen apa pun:
 * halaman yang sedang tampil, atau salinan index.html saat Export Publish Package.
 */
(function (UPB) {
  'use strict';

  function setTag(doc, selector, name, attributes, value, valueAttribute) {
    let tag = doc.head.querySelector(selector);
    if (!value) { if (tag) tag.remove(); return; }
    if (!tag) {
      tag = doc.createElement(name);
      Object.keys(attributes).forEach(function (key) { tag.setAttribute(key, attributes[key]); });
      doc.head.appendChild(tag);
    }
    tag.setAttribute(valueAttribute, value);
  }
  function meta(doc, attribute, name, value) {
    const attributes = {};
    attributes[attribute] = name;
    setTag(doc, 'meta[' + attribute + '="' + name + '"]', 'meta', attributes, value, 'content');
  }

  function apply(doc, config) {
    const identity = config.identity;
    const seo = config.seo;
    const title = seo.title || [identity.brandName || identity.fullName, identity.jobTitle].filter(Boolean).join(' – ');
    const description = seo.description || identity.shortBio || identity.tagline;
    // Alamat file asli, bukan alamat sementara dari browser pemilik.
    const image = config.media[seo.ogImage.mediaId] || config.media[identity.photo.mediaId];
    const base = seo.siteUrl && seo.siteUrl.replace(/\/?$/, '/');

    doc.documentElement.lang = seo.language;
    doc.title = title;
    meta(doc, 'name', 'description', description);
    meta(doc, 'name', 'robots', seo.allowIndexing ? '' : 'noindex');
    meta(doc, 'property', 'og:type', 'website');
    meta(doc, 'property', 'og:title', title);
    meta(doc, 'property', 'og:description', description);
    meta(doc, 'property', 'og:url', base);
    // Open Graph membutuhkan alamat gambar yang lengkap.
    meta(doc, 'property', 'og:image', image && base ? new URL(image.file, base).href : '');
    meta(doc, 'name', 'twitter:card', image && base ? 'summary_large_image' : '');
    setTag(doc, 'link[rel="canonical"]', 'link', { rel: 'canonical' }, base, 'href');
  }

  UPB.seo = { apply: apply };
})(window.UPB);
