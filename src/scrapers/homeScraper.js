const cheerio = require('cheerio');
const httpClient = require('../utils/httpClient');
const { parseKomikCard, parseLatestCard, cleanText, getImageUrl } = require('../utils/parser');

/**
 * Scrape halaman Home
 * URL: https://bacakomik.my/
 */
async function scrapeHome() {
  const { data } = await httpClient.get('/');
  const $ = cheerio.load(data);

  const result = {
    siteTitle: cleanText($('title').text()),
    siteDescription: $('meta[name="description"]').attr('content') || '',
  };

  // === SLIDER / FEATURED KOMIK ===
  result.featured = [];
  // Slider pertama - komik unggulan
  $('.customslider .animepost').each((_, el) => {
    const card = parseKomikCard($, el);
    if (card.title) result.featured.push(card);
  });

  // === LATEST UPDATE ===
  result.latestUpdates = [];
  $('.latestupdate-v2 .animepost').each((_, el) => {
    const elem = $(el);

    const komikLinkEl = elem.find('a[href*="/komik/"]').first();
    const url = komikLinkEl.attr('href') || '';
    const slug = url.split('/komik/')[1]?.replace('/', '') || '';

    const imgEl = elem.find('.animepostxx-top img').first();
    const thumbnail = getImageUrl($, imgEl);

    const title = cleanText(elem.find('.animepostxx-top-bottom a[href*="/komik/"]').text())
      .replace(/^Komik\s*/i, '');

    const type = cleanText(
      elem.find('[class*="typeflag"]').attr('class')
        ?.split(' ')
        .find(c => ['Manga', 'Manhwa', 'Manhua'].includes(c)) || ''
    );

    const isColor = elem.find('.warnalabel').length > 0;
    const isHot = elem.find('.hot').length > 0;

    // Kumpulkan semua chapter di kartu ini
    const chapters = [];
    elem.find('.animepostxx-bottom .slchx').each((_, chEl) => {
      const chLink = $(chEl).find('a').first();
      const chTitle = cleanText(chLink.text());
      const chUrl = chLink.attr('href') || '';
      const chDate = cleanText($(chEl).find('.datech').text());
      if (chTitle) {
        chapters.push({ title: chTitle, url: chUrl, date: chDate });
      }
    });

    if (title) {
      result.latestUpdates.push({
        title,
        slug,
        url,
        thumbnail,
        type,
        isHot,
        isColor,
        chapters,
      });
    }
  });

  // === POPULAR KOMIK (sidebar atau section popular) ===
  result.popular = [];
  $('.serieslist li').each((_, el) => {
    const elem = $(el);
    const linkEl = elem.find('a.series').first();
    const url = linkEl.attr('href') || '';
    const slug = url.split('/komik/')[1]?.replace('/', '') || '';
    const title = cleanText(linkEl.attr('title') || linkEl.text()).replace(/^(Manga|Manhwa|Manhua)\s*/i, '');
    const imgEl = elem.find('img').first();
    const thumbnail = getImageUrl($, imgEl);
    const genre = cleanText(elem.find('.genre').text());
    const year = cleanText(elem.find('.years').text());
    const rating = cleanText(elem.find('.loveviews').text()).replace(/[^\d.]/g, '');

    if (title) {
      result.popular.push({ title, slug, url, thumbnail, genre, year, rating });
    }
  });

  return result;
}

module.exports = { scrapeHome };
