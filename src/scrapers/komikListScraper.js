const cheerio = require('cheerio');
const httpClient = require('../utils/httpClient');
const { parseKomikCard, parsePagination, cleanText } = require('../utils/parser');

/**
 * Scrape halaman daftar komik (manga/manhua/manhwa/populer)
 * @param {string} path - contoh: /baca-manga/, /baca-manhua/, /baca-manhwa/, /komik-populer/
 * @param {number} page - nomor halaman
 */
async function scrapeKomikList(path, page = 1) {
  const url = page > 1 ? `${path}page/${page}/` : path;
  const { data } = await httpClient.get(url);
  const $ = cheerio.load(data);

  const pageTitle = cleanText($('h1.entry-title, h1.page-title, h1').first().text());

  // Kumpulkan semua komik dari .animepost
  const komikList = [];
  $('.listupd .animepost, .film-list .animepost, .serieslist .animepost').each((_, el) => {
    const card = parseKomikCard($, el);
    if (card.title) komikList.push(card);
  });

  // Jika format berbeda (beberapa halaman pakai .bsx)
  if (komikList.length === 0) {
    $('.bsx').each((_, el) => {
      const elem = $(el);
      const linkEl = elem.find('a').first();
      const url = linkEl.attr('href') || '';
      const slug = url.split('/komik/')[1]?.replace('/', '') || '';
      const title = cleanText(elem.find('h4, h2, .tt').text()).replace(/^Komik\s*/i, '');
      const imgEl = elem.find('img').first();
      const thumbnail = imgEl.attr('data-lazy-src') || imgEl.attr('src') || '';
      const type = elem.find('.typeflag').attr('class')
        ?.split(' ').find(c => ['Manga', 'Manhwa', 'Manhua'].includes(c)) || '';
      const isHot = elem.find('.hot').length > 0;
      const isColor = elem.find('.warnalabel').length > 0;
      const rating = cleanText(elem.find('.numscore').text());

      if (title) {
        komikList.push({ title, slug, url, thumbnail, type, isHot, isColor, rating: rating || null });
      }
    });
  }

  const pagination = parsePagination($);
  if (!pagination.currentPage) pagination.currentPage = page;

  return {
    pageTitle,
    page: pagination.currentPage,
    totalPages: pagination.totalPages || null,
    prevPage: pagination.prevPage || null,
    nextPage: pagination.nextPage || null,
    totalItems: komikList.length,
    komikList,
  };
}

/**
 * Scrape Baca Manga
 */
async function scrapeManga(page = 1) {
  return scrapeKomikList('/baca-manga/', page);
}

/**
 * Scrape Baca Manhua
 */
async function scrapeManhua(page = 1) {
  return scrapeKomikList('/baca-manhua/', page);
}

/**
 * Scrape Baca Manhwa
 */
async function scrapeManhwa(page = 1) {
  return scrapeKomikList('/baca-manhwa/', page);
}

/**
 * Scrape Komik Populer
 */
async function scrapePopuler(page = 1) {
  return scrapeKomikList('/komik-populer/', page);
}

module.exports = { scrapeManga, scrapeManhua, scrapeManhwa, scrapePopuler };
