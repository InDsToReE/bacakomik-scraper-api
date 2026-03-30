const cheerio = require('cheerio');

/**
 * Ambil URL gambar dengan fallback ke data-lazy-src / noscript src
 */
function getImageUrl($, el) {
  const elem = $(el);
  // Prioritaskan data-lazy-src, lalu src (skip svg placeholder)
  let src = elem.attr('data-lazy-src') || elem.attr('src') || '';
  if (src.startsWith('data:image/svg')) {
    // Coba noscript fallback
    const noscript = elem.next('noscript');
    if (noscript.length) {
      const noscriptHtml = noscript.html() || '';
      const match = noscriptHtml.match(/src=['"]([^'"]+)['"]/);
      if (match) src = match[1];
    }
  }
  return cleanUrl(src);
}

/**
 * Bersihkan teks dari whitespace berlebihan
 */
function cleanText(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

/**
 * Bersihkan URL dari parameter resize WordPress
 */
function cleanUrl(url) {
  if (!url) return '';
  // Hilangkan query parameter ?resize= dan sejenisnya untuk URL asli
  return url.split('?')[0];
}

/**
 * Ekstrak slug dari URL
 */
function extractSlug(url) {
  if (!url) return '';
  return url.replace(/\/$/, '').split('/').pop();
}

/**
 * Parse komik card dari .animepost
 */
function parseKomikCard($, el) {
  const elem = $(el);

  const linkEl = elem.find('.animposx > a').first();
  const url = linkEl.attr('href') || '';
  const slug = url.replace(/\/$/, '').split('/komik/')[1]?.replace('/', '') || extractSlug(url);

  const title = cleanText(
    elem.find('.tt h4').text() ||
    elem.find('.tt h2').text() ||
    linkEl.attr('title') || ''
  ).replace(/^Komik\s*/i, '');

  const imgEl = elem.find('.limit img').first();
  const thumbnail = getImageUrl($, imgEl);

  const type = cleanText(
    elem.find('.typeflag').attr('class')?.replace('typeflag', '').trim() ||
    elem.find('[class*="typeflag"]').attr('class')?.split(' ').find(c => ['Manga', 'Manhwa', 'Manhua'].includes(c)) || ''
  );

  const isHot = elem.find('.hot').length > 0;
  const isColor = elem.find('.warnalabel').length > 0;

  // Chapter terbaru
  const latestChapterEl = elem.find('.lsch a').first();
  const latestChapter = {
    title: cleanText(latestChapterEl.text()),
    url: latestChapterEl.attr('href') || '',
    date: cleanText(elem.find('.datech').text()),
  };

  return {
    title,
    slug,
    url,
    thumbnail,
    type,
    isHot,
    isColor,
    latestChapter: latestChapter.title ? latestChapter : null,
  };
}

/**
 * Parse pagination
 */
function parsePagination($) {
  const pagination = {};

  const currentPage = $('.pagination .page-numbers.current');
  if (currentPage.length) {
    pagination.currentPage = parseInt(currentPage.text()) || 1;
  }

  const prevLink = $('.pagination a.prev, .navigation a[rel="prev"]').attr('href');
  const nextLink = $('.pagination a.next, .navigation a[rel="next"]').attr('href');

  if (prevLink) pagination.prevPage = prevLink;
  if (nextLink) pagination.nextPage = nextLink;

  const allPages = [];
  $('.pagination .page-numbers:not(.dots)').each((_, el) => {
    const num = parseInt($(el).text());
    if (!isNaN(num)) allPages.push(num);
  });

  if (allPages.length) {
    pagination.totalPages = Math.max(...allPages);
  }

  return pagination;
}

/**
 * Parse komik card dari latest update (format .animepostxx)
 */
function parseLatestCard($, el) {
  const elem = $(el);

  const linkEl = elem.find('.animepostxx-top a[href*="/komik/"]').first();
  const url = linkEl.attr('href') || '';
  const slug = url.split('/komik/')[1]?.replace('/', '') || '';

  const imgEl = elem.find('.animepostxx-top img').first();
  const thumbnail = getImageUrl($, imgEl);

  const title = cleanText(elem.find('.animepostxx-top-bottom a[href*="/komik/"]').text())
    .replace(/^Komik\s*/i, '');

  const type = cleanText(
    elem.find('[class*="typeflag"]').attr('class')?.split(' ').find(c => ['Manga', 'Manhwa', 'Manhua'].includes(c)) || ''
  );
  const isColor = elem.find('.warnalabel').length > 0;
  const isHot = elem.find('.hot').length > 0;

  // Chapters terbaru pada latest update
  const chapters = [];
  elem.find('.animepostxx-bottom .slchx').each((_, chEl) => {
    const chLink = $(chEl).find('a').first();
    chapters.push({
      title: cleanText(chLink.text()),
      url: chLink.attr('href') || '',
      date: cleanText($(chEl).find('.datech').text()),
    });
  });

  return {
    title,
    slug,
    url,
    thumbnail,
    type,
    isHot,
    isColor,
    chapters,
  };
}

module.exports = {
  getImageUrl,
  cleanText,
  cleanUrl,
  extractSlug,
  parseKomikCard,
  parseLatestCard,
  parsePagination,
};
