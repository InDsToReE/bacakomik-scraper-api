const cheerio = require('cheerio');
const httpClient = require('../utils/httpClient');
const { parseKomikCard, parsePagination, cleanText } = require('../utils/parser');

/**
 * Scrape komik berdasarkan tahun
 * URL: https://bacakomik.my/years/{year}/page/{page}/
 * @param {number|string} year - tahun komik
 * @param {number} page - nomor halaman
 */
async function scrapeByYear(year, page = 1) {
  const path = page > 1
    ? `/years/${year}/page/${page}/`
    : `/years/${year}/`;

  const { data } = await httpClient.get(path);
  const $ = cheerio.load(data);

  const pageTitle = cleanText($('h1.entry-title, h1.page-title, h1').first().text());
  const description = cleanText($('.archivedes, .entry-content p').first().text());

  const komikList = [];
  $('.listupd .animepost, .film-list .animepost').each((_, el) => {
    const card = parseKomikCard($, el);
    if (card.title) komikList.push(card);
  });

  const pagination = parsePagination($);
  if (!pagination.currentPage) pagination.currentPage = page;

  return {
    year: parseInt(year),
    pageTitle,
    description: description || null,
    page: pagination.currentPage,
    totalPages: pagination.totalPages || null,
    prevPage: pagination.prevPage || null,
    nextPage: pagination.nextPage || null,
    totalItems: komikList.length,
    komikList,
  };
}

module.exports = { scrapeByYear };
