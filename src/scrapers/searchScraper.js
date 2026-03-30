const cheerio = require('cheerio');
const httpClient = require('../utils/httpClient');
const { parseKomikCard, parsePagination, cleanText } = require('../utils/parser');

/**
 * Scrape hasil pencarian
 * URL: https://bacakomik.my/?s={query}
 * @param {string} query - kata kunci pencarian
 * @param {number} page - nomor halaman
 */
async function scrapeSearch(query, page = 1) {
  const params = new URLSearchParams({ s: query });
  const url = page > 1 ? `/?${params}&paged=${page}` : `/?${params}`;

  const { data } = await httpClient.get(url);
  const $ = cheerio.load(data);

  const results = [];

  // Format kartu komik
  $('.listupd .animepost, .film-list .animepost').each((_, el) => {
    const card = parseKomikCard($, el);
    if (card.title) results.push(card);
  });

  // Format artikel/post biasa jika ada
  if (results.length === 0) {
    $('.post, article').each((_, el) => {
      const elem = $(el);
      const linkEl = elem.find('a').first();
      const url = linkEl.attr('href') || '';
      const title = cleanText(elem.find('h1, h2, h3, .entry-title').first().text());
      if (title) {
        results.push({ title, url, slug: url.split('/komik/')[1]?.replace('/', '') || '' });
      }
    });
  }

  const pagination = parsePagination($);
  if (!pagination.currentPage) pagination.currentPage = page;

  return {
    query,
    page: pagination.currentPage,
    totalPages: pagination.totalPages || null,
    prevPage: pagination.prevPage || null,
    nextPage: pagination.nextPage || null,
    totalResults: results.length,
    results,
  };
}

module.exports = { scrapeSearch };
