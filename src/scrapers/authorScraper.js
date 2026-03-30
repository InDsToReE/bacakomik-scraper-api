const cheerio = require('cheerio');
const httpClient = require('../utils/httpClient');
const { cleanText, getImageUrl, extractSlug, parsePagination } = require('../utils/parser');

/**
 * Parse komik list dari halaman pengarang/ilustrator
 */
function parseAuthorKomikList($) {
  const komikList = [];

  $('.film-list .animepost, .listupd .animepost').each((_, el) => {
    const elem = $(el);

    const linkEl = elem.find('.animposx > a').first();
    const url = linkEl.attr('href') || '';
    const slug = url.split('/komik/')[1]?.replace('/', '') || extractSlug(url);

    const title = cleanText(
      elem.find('.tt h4').text() || elem.find('.tt h2').text() || linkEl.attr('title') || ''
    ).replace(/^Komik\s*/i, '');

    const imgEl = elem.find('.limit img').first();
    const thumbnail = getImageUrl($, imgEl);

    const type = elem.find('[class*="typeflag"]').attr('class')
      ?.split(' ').find(c => ['Manga', 'Manhwa', 'Manhua'].includes(c)) || '';

    const isHot = elem.find('.hot').length > 0;
    const isColor = elem.find('.warnalabel').length > 0;

    // Rating dari .bigors
    const ratingText = cleanText(elem.find('.bigors i, .bigor i').text());
    const rating = ratingText ? parseFloat(ratingText) : null;

    // Chapter terbaru
    const latestChapterEl = elem.find('.lsch a, .adds a').first();
    const latestChapter = latestChapterEl.length ? {
      title: cleanText(latestChapterEl.text()),
      url: latestChapterEl.attr('href') || '',
      date: cleanText(elem.find('.datech').text()),
    } : null;

    if (title) {
      komikList.push({
        title,
        slug,
        url,
        thumbnail,
        type,
        isHot,
        isColor,
        rating,
        latestChapter,
      });
    }
  });

  return komikList;
}

/**
 * Scrape halaman pengarang (author)
 * URL: https://bacakomik.my/pengarang/{slug}/
 * @param {string} slug - slug author
 */
async function scrapeAuthor(slug) {
  const { data } = await httpClient.get(`/pengarang/${slug}/`);
  const $ = cheerio.load(data);

  const name = cleanText($('h1.entry-title, h1.page-title, h1').first().text());
  const description = cleanText($('.entry-content p, .archivedes').first().text());
  const thumbnail = $('meta[property="og:image"]').attr('content') || '';

  const komikList = parseAuthorKomikList($);
  const pagination = parsePagination($);

  return {
    name,
    slug,
    url: `${process.env.BASE_URL}/pengarang/${slug}/`,
    thumbnail,
    description: description || null,
    totalKomik: komikList.length,
    page: pagination.currentPage || 1,
    totalPages: pagination.totalPages || null,
    prevPage: pagination.prevPage || null,
    nextPage: pagination.nextPage || null,
    komikList,
  };
}

/**
 * Scrape halaman ilustrator (artist)
 * URL: https://bacakomik.my/ilustrator/{slug}/
 * @param {string} slug - slug artist
 */
async function scrapeArtist(slug) {
  const { data } = await httpClient.get(`/ilustrator/${slug}/`);
  const $ = cheerio.load(data);

  const name = cleanText($('h1.entry-title, h1.page-title, h1').first().text());
  const description = cleanText($('.entry-content p, .archivedes').first().text());
  const thumbnail = $('meta[property="og:image"]').attr('content') || '';

  const komikList = parseAuthorKomikList($);
  const pagination = parsePagination($);

  return {
    name,
    slug,
    url: `${process.env.BASE_URL}/ilustrator/${slug}/`,
    thumbnail,
    description: description || null,
    totalKomik: komikList.length,
    page: pagination.currentPage || 1,
    totalPages: pagination.totalPages || null,
    prevPage: pagination.prevPage || null,
    nextPage: pagination.nextPage || null,
    komikList,
  };
}

module.exports = { scrapeAuthor, scrapeArtist };
