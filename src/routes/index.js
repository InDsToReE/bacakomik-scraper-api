const express = require('express');
const router = express.Router();
const { cacheMiddleware } = require('../utils/cache');

const { scrapeHome } = require('../scrapers/homeScraper');
const { scrapeManga, scrapeManhua, scrapeManhwa, scrapePopuler } = require('../scrapers/komikListScraper');
const { scrapeDetail } = require('../scrapers/detailScraper');
const { scrapeGenreList, scrapeGenreKomik } = require('../scrapers/genreScraper');
const { scrapeAuthor, scrapeArtist } = require('../scrapers/authorScraper');
const { scrapeByYear } = require('../scrapers/yearsScraper');
const { scrapeRead } = require('../scrapers/readScraper');
const { scrapeSearch } = require('../scrapers/searchScraper');

// Helper: validasi nomor halaman
function getPage(req) {
  const page = parseInt(req.query.page) || parseInt(req.params.page) || 1;
  return Math.max(1, page);
}

// Helper: handle async route
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ============================================================
// GET /api/home
// Scrape halaman utama BacaKomik
// ============================================================
router.get('/home', cacheMiddleware(300), asyncHandler(async (req, res) => {
  const data = await scrapeHome();
  res.sendCached(data);
}));

// ============================================================
// GET /api/manga?page=1
// Scrape daftar Baca Manga
// ============================================================
router.get('/manga', cacheMiddleware(300), asyncHandler(async (req, res) => {
  const page = getPage(req);
  const data = await scrapeManga(page);
  res.sendCached(data);
}));

// ============================================================
// GET /api/manhua?page=1
// Scrape daftar Baca Manhua
// ============================================================
router.get('/manhua', cacheMiddleware(300), asyncHandler(async (req, res) => {
  const page = getPage(req);
  const data = await scrapeManhua(page);
  res.sendCached(data);
}));

// ============================================================
// GET /api/manhwa?page=1
// Scrape daftar Baca Manhwa
// ============================================================
router.get('/manhwa', cacheMiddleware(300), asyncHandler(async (req, res) => {
  const page = getPage(req);
  const data = await scrapeManhwa(page);
  res.sendCached(data);
}));

// ============================================================
// GET /api/populer?page=1
// Scrape Komik Populer
// ============================================================
router.get('/populer', cacheMiddleware(300), asyncHandler(async (req, res) => {
  const page = getPage(req);
  const data = await scrapePopuler(page);
  res.sendCached(data);
}));

// ============================================================
// GET /api/genre
// Scrape daftar semua genre
// ============================================================
router.get('/genre', cacheMiddleware(3600), asyncHandler(async (req, res) => {
  const data = await scrapeGenreList();
  res.sendCached(data);
}));

// ============================================================
// GET /api/genre/:slug?page=1
// Scrape komik berdasarkan genre
// ============================================================
router.get('/genre/:slug', cacheMiddleware(300), asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!slug) return res.status(400).json({ success: false, message: 'Slug genre diperlukan' });

  const page = getPage(req);
  const data = await scrapeGenreKomik(slug, page);
  res.sendCached(data);
}));

// ============================================================
// GET /api/komik/:slug
// Scrape detail komik
// ============================================================
router.get('/komik/:slug', cacheMiddleware(600), asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!slug) return res.status(400).json({ success: false, message: 'Slug komik diperlukan' });

  const data = await scrapeDetail(slug);
  res.sendCached(data);
}));

// ============================================================
// GET /api/author/:slug
// Scrape halaman pengarang
// ============================================================
router.get('/author/:slug', cacheMiddleware(600), asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!slug) return res.status(400).json({ success: false, message: 'Slug pengarang diperlukan' });

  const data = await scrapeAuthor(slug);
  res.sendCached(data);
}));

// ============================================================
// GET /api/artist/:slug
// Scrape halaman ilustrator/artist
// ============================================================
router.get('/artist/:slug', cacheMiddleware(600), asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!slug) return res.status(400).json({ success: false, message: 'Slug artist diperlukan' });

  const data = await scrapeArtist(slug);
  res.sendCached(data);
}));

// ============================================================
// GET /api/year/:year?page=1
// Scrape komik berdasarkan tahun rilis
// ============================================================
router.get('/year/:year', cacheMiddleware(300), asyncHandler(async (req, res) => {
  const { year } = req.params;
  const yearNum = parseInt(year);

  if (!yearNum || yearNum < 1900 || yearNum > new Date().getFullYear() + 1) {
    return res.status(400).json({ success: false, message: 'Tahun tidak valid' });
  }

  const page = getPage(req);
  const data = await scrapeByYear(yearNum, page);
  res.sendCached(data);
}));

// ============================================================
// GET /api/read/:slug
// Scrape halaman baca chapter (gambar-gambar)
// ============================================================
router.get('/read/:slug', cacheMiddleware(600), asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!slug) return res.status(400).json({ success: false, message: 'Slug chapter diperlukan' });

  const data = await scrapeRead(slug);
  res.sendCached(data);
}));

// ============================================================
// GET /api/search?q=naruto&page=1
// Scrape hasil pencarian
// ============================================================
router.get('/search', cacheMiddleware(120), asyncHandler(async (req, res) => {
  const query = (req.query.q || req.query.query || '').trim();
  if (!query) return res.status(400).json({ success: false, message: 'Parameter "q" diperlukan' });
  if (query.length < 2) return res.status(400).json({ success: false, message: 'Query minimal 2 karakter' });

  const page = getPage(req);
  const data = await scrapeSearch(query, page);
  res.sendCached(data);
}));

// ============================================================
// GET /api
// Dokumentasi endpoint
// ============================================================
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'BacaKomik Scraper API',
    version: '1.0.0',
    baseUrl: process.env.BASE_URL,
    endpoints: [
      { method: 'GET', path: '/api/home',              description: 'Halaman utama (featured, latest update, popular)' },
      { method: 'GET', path: '/api/manga',             description: 'Daftar Baca Manga', query: '?page=1' },
      { method: 'GET', path: '/api/manhua',            description: 'Daftar Baca Manhua', query: '?page=1' },
      { method: 'GET', path: '/api/manhwa',            description: 'Daftar Baca Manhwa', query: '?page=1' },
      { method: 'GET', path: '/api/populer',           description: 'Komik Populer', query: '?page=1' },
      { method: 'GET', path: '/api/genre',             description: 'Daftar semua genre' },
      { method: 'GET', path: '/api/genre/:slug',       description: 'Komik berdasarkan genre', query: '?page=1' },
      { method: 'GET', path: '/api/komik/:slug',       description: 'Detail komik beserta daftar chapter' },
      { method: 'GET', path: '/api/author/:slug',      description: 'Halaman pengarang & daftar karyanya' },
      { method: 'GET', path: '/api/artist/:slug',      description: 'Halaman ilustrator & daftar karyanya' },
      { method: 'GET', path: '/api/year/:year',        description: 'Komik berdasarkan tahun rilis', query: '?page=1' },
      { method: 'GET', path: '/api/read/:slug',        description: 'Gambar-gambar halaman chapter' },
      { method: 'GET', path: '/api/search',            description: 'Pencarian komik', query: '?q=naruto&page=1' },
    ],
  });
});

module.exports = router;
