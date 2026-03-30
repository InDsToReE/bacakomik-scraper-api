const cheerio = require('cheerio');
const httpClient = require('../utils/httpClient');
const { cleanText, getImageUrl, extractSlug } = require('../utils/parser');

/**
 * Scrape halaman detail komik
 * URL: https://bacakomik.my/komik/{slug}
 * @param {string} slug - slug komik
 */
async function scrapeDetail(slug) {
  const { data } = await httpClient.get(`/komik/${slug}/`);
  const $ = cheerio.load(data);

  // === INFO UTAMA ===
  const title = cleanText($('h1.entry-title, h1.komik-title, h1').first().text())
    .replace(/^Komik\s*/i, '');

  // Thumbnail
  const thumbEl = $('.thumb img, .imgseries img, .komik-thumb img').first();
  const thumbnail = getImageUrl($, thumbEl)
    || $('meta[property="og:image"]').attr('content') || '';

  // Rating
  const ratingValue = cleanText($('[itemprop="ratingValue"]').first().text());
  const ratingCount = $('[itemprop="ratingCount"]').attr('content') || '';

  // === INFORMASI DETAIL dari .infox .spe ===
  const info = {};

  $('.infox .spe span').each((_, el) => {
    const elem = $(el);
    const boldText = cleanText(elem.find('b').text()).replace(':', '').toLowerCase();
    // Hapus teks bold untuk ambil value
    elem.find('b').remove();

    if (boldText.includes('judul alternatif') || boldText.includes('alt')) {
      info.alternativeTitles = cleanText(elem.text())
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);
    } else if (boldText.includes('status')) {
      info.status = cleanText(elem.text());
    } else if (boldText.includes('jenis') || boldText.includes('type')) {
      info.type = cleanText(elem.text());
      info.typeUrl = elem.find('a').attr('href') || '';
    } else if (boldText.includes('author') || boldText.includes('pengarang')) {
      info.authors = [];
      elem.find('a').each((_, aEl) => {
        info.authors.push({
          name: cleanText($(aEl).text()),
          url: $(aEl).attr('href') || '',
          slug: extractSlug($(aEl).attr('href') || ''),
        });
      });
    } else if (boldText.includes('artis') || boldText.includes('artist') || boldText.includes('ilustrator')) {
      info.artists = [];
      elem.find('a').each((_, aEl) => {
        info.artists.push({
          name: cleanText($(aEl).text()),
          url: $(aEl).attr('href') || '',
          slug: extractSlug($(aEl).attr('href') || ''),
        });
      });
    } else if (boldText.includes('rilis') || boldText.includes('tahun') || boldText.includes('year')) {
      info.year = cleanText(elem.text());
      info.yearUrl = elem.find('a').attr('href') || '';
    } else if (boldText.includes('serialisasi') || boldText.includes('serial')) {
      info.serialization = cleanText(elem.text());
    } else if (boldText.includes('pembaca') || boldText.includes('views')) {
      info.readers = cleanText(elem.text());
    }
  });

  // === GENRE ===
  const genres = [];
  $('.genre-info a, .seriestugenre a').each((_, el) => {
    const name = cleanText($(el).text());
    const href = $(el).attr('href') || '';
    if (name) genres.push({ name, url: href, slug: extractSlug(href) });
  });

  // === SINOPSIS ===
  const synopsis = cleanText($('.entry-content.entry-content-single, .shortcsc p, .desc p').first().text());
  const synopsisFull = cleanText($('.entry-content.entry-content-single').text());

  // === CHAPTER AWAL & TERBARU ===
  const firstChapterEl = $('.epsbr.chapter-awal a').first();
  const lastChapterEl = $('.epsbr.chapter-baru a, .epsbr:not(.chapter-awal) a').first();

  const firstChapter = firstChapterEl.length ? {
    title: cleanText(firstChapterEl.find('span.barunew').text() || firstChapterEl.text()),
    url: firstChapterEl.attr('href') || '',
    slug: extractSlug(firstChapterEl.attr('href') || ''),
  } : null;

  const lastChapter = lastChapterEl.length ? {
    title: cleanText(lastChapterEl.find('span.barunew').text() || lastChapterEl.text()),
    url: lastChapterEl.attr('href') || '',
    slug: extractSlug(lastChapterEl.attr('href') || ''),
  } : null;

  // === DAFTAR SEMUA CHAPTER ===
  const chapters = [];
  $('#chapter_list li, .bxcl li').each((_, el) => {
    const elem = $(el);
    const chLinkEl = elem.find('.lchx a, a').first();
    const chUrl = chLinkEl.attr('href') || '';
    const chTitle = cleanText(chLinkEl.text());
    const chDate = cleanText(elem.find('.dt a, .dt').text());

    if (chTitle) {
      chapters.push({
        title: chTitle,
        url: chUrl,
        slug: extractSlug(chUrl),
        date: chDate,
      });
    }
  });

  // === KOMIK MIRIP / RELATED ===
  const relatedKomik = [];
  $('#mirip .serieslist li, .miripmanga li').each((_, el) => {
    const elem = $(el);
    const linkEl = elem.find('a.series').first();
    const url = linkEl.attr('href') || '';
    const slug = url.split('/komik/')[1]?.replace('/', '') || extractSlug(url);
    const imgEl = elem.find('img').first();
    const thumbnail = getImageUrl($, imgEl);
    const title = cleanText(linkEl.attr('title') || linkEl.text()).replace(/^(Komik|Manga|Manhwa|Manhua)\s*/i, '');

    if (title) {
      relatedKomik.push({ title, slug, url, thumbnail });
    }
  });

  // === META ===
  const canonical = $('link[rel="canonical"]').attr('href') || '';
  const ogDescription = $('meta[property="og:description"]').attr('content') || '';

  return {
    title,
    slug,
    url: canonical || `${process.env.BASE_URL}/komik/${slug}/`,
    thumbnail,
    rating: {
      value: ratingValue ? parseFloat(ratingValue) : null,
      count: ratingCount ? parseInt(ratingCount) : null,
    },
    info: {
      alternativeTitles: info.alternativeTitles || [],
      status: info.status || null,
      type: info.type || null,
      typeUrl: info.typeUrl || null,
      authors: info.authors || [],
      artists: info.artists || [],
      year: info.year || null,
      yearUrl: info.yearUrl || null,
      serialization: info.serialization || null,
      readers: info.readers || null,
    },
    genres,
    synopsis: synopsis || ogDescription,
    synopsisFull: synopsisFull || null,
    firstChapter,
    lastChapter,
    totalChapters: chapters.length,
    chapters,
    relatedKomik,
  };
}

module.exports = { scrapeDetail };
