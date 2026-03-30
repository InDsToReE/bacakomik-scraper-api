const cheerio = require('cheerio');
const httpClient = require('../utils/httpClient');
const { cleanText, extractSlug, parseKomikCard, parsePagination } = require('../utils/parser');

/**
 * Scrape halaman Daftar Genre
 * URL: https://bacakomik.my/daftar-genre/
 */
async function scrapeGenreList() {
  const { data } = await httpClient.get('/daftar-genre/');
  const $ = cheerio.load(data);

  const genres = [];
  $('.genrelist li').each((_, el) => {
    const linkEl = $(el).find('a.genrtil');
    const url = linkEl.attr('href') || '';
    const name = cleanText(linkEl.text());
    const slug = extractSlug(url);

    if (name) {
      genres.push({ name, slug, url });
    }
  });

  return {
    total: genres.length,
    genres,
  };
}

/**
 * Scrape halaman komik per genre
 * URL: https://bacakomik.my/genres/{slug}/page/{page}/
 * @param {string} slug - slug genre
 * @param {number} page - nomor halaman
 */
async function scrapeGenreKomik(slug, page = 1) {
  const path = page > 1
    ? `/genres/${slug}/page/${page}/`
    : `/genres/${slug}/`;

  const { data } = await httpClient.get(path);
  const $ = cheerio.load(data);

  const genreTitle = cleanText($('h1.entry-title, h1.page-title, h1').first().text());
  const genreDescription = cleanText($('.entry-content p, .archivedes').first().text());

  const komikList = [];
  $('.listupd .animepost, .film-list .animepost').each((_, el) => {
    const card = parseKomikCard($, el);
    if (card.title) komikList.push(card);
  });

  const pagination = parsePagination($);
  if (!pagination.currentPage) pagination.currentPage = page;

  return {
    genre: genreTitle,
    slug,
    description: genreDescription || null,
    page: pagination.currentPage,
    totalPages: pagination.totalPages || null,
    prevPage: pagination.prevPage || null,
    nextPage: pagination.nextPage || null,
    totalItems: komikList.length,
    komikList,
  };
}

module.exports = { scrapeGenreList, scrapeGenreKomik };
