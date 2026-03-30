const cheerio = require('cheerio');
const httpClient = require('../utils/httpClient');
const { cleanText, extractSlug } = require('../utils/parser');

/**
 * Scrape halaman baca chapter
 * URL: https://bacakomik.my/{slug-chapter}
 * @param {string} slug - slug chapter (contoh: solo-leveling-chapter-1)
 */
async function scrapeRead(slug) {
  const { data } = await httpClient.get(`/${slug}/`);
  const $ = cheerio.load(data);

  // === JUDUL CHAPTER ===
  const pageTitle = cleanText($('title').text());
  const chapterTitle = cleanText($('h1.entry-title, h1.chapter-title, h1').first().text());

  // === INFO KOMIK dari breadcrumb / navigasi ===
  const breadcrumbs = [];
  $('.breadcrumb a, .breadcrumbs a, nav.breadcrumb a').each((_, el) => {
    breadcrumbs.push({
      text: cleanText($(el).text()),
      url: $(el).attr('href') || '',
    });
  });

  // === NAVIGASI CHAPTER (prev/next) ===
  const prevChapterEl = $('a.prev-chapter, .prevchap a, .chapter-nav a[rel="prev"], a[title*="Sebelumnya"], .chapter-controls a').first();
  const nextChapterEl = $('a.next-chapter, .nextchap a, .chapter-nav a[rel="next"], a[title*="Selanjutnya"]').first();

  // Cara alternatif cari nav jika class berbeda
  let prevChapter = null;
  let nextChapter = null;

  $('a').each((_, el) => {
    const href = $(el).attr('href') || '';
    const rel = $(el).attr('rel') || '';
    const title = ($(el).attr('title') || '').toLowerCase();
    const cls = ($(el).attr('class') || '').toLowerCase();

    if (rel === 'prev' || cls.includes('prev') || title.includes('sebelum')) {
      if (!prevChapter && href.includes('bacakomik.my') || href.startsWith('/')) {
        prevChapter = {
          title: cleanText($(el).text()) || 'Chapter Sebelumnya',
          url: href,
          slug: extractSlug(href),
        };
      }
    }
    if (rel === 'next' || cls.includes('next') || title.includes('selanjut')) {
      if (!nextChapter && href.includes('bacakomik.my') || href.startsWith('/')) {
        nextChapter = {
          title: cleanText($(el).text()) || 'Chapter Selanjutnya',
          url: href,
          slug: extractSlug(href),
        };
      }
    }
  });

  // === GAMBAR CHAPTER ===
  const images = [];
  const seenUrls = new Set();

  // Container utama gambar chapter: #chimg-auh, #anjay_ini_id_kh, .oi_ada_class_skrng
  const imgContainer = $('#chimg-auh, #anjay_ini_id_kh, .oi_ada_class_skrng, .yahahah_class_utama_cuy');

  imgContainer.find('img').each((index, el) => {
    const elem = $(el);

    // Skip SVG placeholder
    const src = elem.attr('src') || '';
    if (src.startsWith('data:image/svg')) {
      // Ambil dari data-lazy-src atau noscript
      let realSrc = elem.attr('data-lazy-src') || '';
      if (!realSrc) {
        const noscript = elem.next('noscript');
        if (noscript.length) {
          const match = (noscript.html() || '').match(/src=['"]([^'"]+)['"]/);
          if (match) realSrc = match[1];
        }
      }
      if (realSrc && !seenUrls.has(realSrc)) {
        seenUrls.add(realSrc);
        images.push({
          page: images.length + 1,
          url: realSrc,
          alt: cleanText(elem.attr('alt') || ''),
        });
      }
    } else if (src && !src.startsWith('data:') && !seenUrls.has(src)) {
      seenUrls.add(src);
      images.push({
        page: images.length + 1,
        url: src,
        alt: cleanText(elem.attr('alt') || ''),
      });
    }
  });

  // Fallback: cari noscript img di dalam container
  if (images.length === 0) {
    imgContainer.find('noscript').each((_, el) => {
      const noscriptContent = $(el).html() || '';
      const srcMatch = noscriptContent.match(/src=['"]([^'"]+)['"]/);
      if (srcMatch && srcMatch[1] && !seenUrls.has(srcMatch[1])) {
        seenUrls.add(srcMatch[1]);
        images.push({
          page: images.length + 1,
          url: srcMatch[1],
          alt: '',
        });
      }
    });
  }

  // Fallback lebih luas jika masih kosong
  if (images.length === 0) {
    $('img[data-lazy-src*="webp"], img[data-lazy-src*="jpg"], img[src*="webp"], img[src*="jpg"]').each((_, el) => {
      const elem = $(el);
      const src = elem.attr('data-lazy-src') || elem.attr('src') || '';
      const alt = elem.attr('alt') || '';
      // Hanya ambil gambar chapter (bukan logo/thumbnail)
      if (
        src &&
        !src.includes('bacakomik.my/wp-content/uploads') &&
        !src.startsWith('data:') &&
        !seenUrls.has(src) &&
        (alt.toLowerCase().includes('chapter') || src.match(/\d{3,}\.(webp|jpg|png)/))
      ) {
        seenUrls.add(src);
        images.push({
          page: images.length + 1,
          url: src,
          alt: cleanText(alt),
        });
      }
    });
  }

  // === META ===
  const canonical = $('link[rel="canonical"]').attr('href') || '';
  const ogTitle = $('meta[property="og:title"]').attr('content') || '';

  // Coba ambil info komik dari title
  let komikTitle = '';
  let chapterNumber = '';
  const titleMatch = (chapterTitle || pageTitle).match(/(.+?)\s+Chapter\s+([\d\w\s]+)/i);
  if (titleMatch) {
    komikTitle = titleMatch[1].trim().replace(/^Komik\s*/i, '');
    chapterNumber = titleMatch[2].trim();
  }

  return {
    slug,
    url: canonical || `${process.env.BASE_URL}/${slug}/`,
    title: chapterTitle || ogTitle,
    komikTitle: komikTitle || null,
    chapterNumber: chapterNumber || null,
    breadcrumbs,
    prevChapter,
    nextChapter,
    totalPages: images.length,
    images,
  };
}

module.exports = { scrapeRead };
