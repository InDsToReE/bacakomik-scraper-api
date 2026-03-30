# BacaKomik Scraper API

REST API berbasis Node.js + Express untuk scraping data dari [bacakomik.my](https://bacakomik.my).

---

## 📦 Instalasi

```bash
npm install
```

## ▶️ Menjalankan

```bash
# Mode produksi
npm start

# Mode development (auto-reload)
npm run dev
```

Server berjalan di `http://localhost:3000`

---

## ⚙️ Konfigurasi `.env`

| Variable           | Default                  | Keterangan                          |
|--------------------|--------------------------|-------------------------------------|
| `PORT`             | `3000`                   | Port server                         |
| `BASE_URL`         | `https://bacakomik.my`   | URL target scraping                 |
| `CACHE_TTL`        | `300`                    | Durasi cache dalam detik            |
| `RATE_LIMIT_WINDOW`| `15`                     | Window rate limit (menit)           |
| `RATE_LIMIT_MAX`   | `100`                    | Maks request per window             |
| `REQUEST_TIMEOUT`  | `15000`                  | Timeout HTTP request (ms)           |

---

## 📡 Endpoint API

### `GET /api`
Dokumentasi semua endpoint.

---

### `GET /api/home`
Scrape halaman utama. Mengembalikan **featured komik**, **latest updates**, dan **popular komik**.

**Contoh Response:**
```json
{
  "success": true,
  "cached": false,
  "data": {
    "siteTitle": "BacaKomik - Baca Komik Manga Terbaru Hari Ini",
    "featured": [...],
    "latestUpdates": [...],
    "popular": [...]
  }
}
```

---

### `GET /api/manga?page=1`
Daftar komik Manga.

### `GET /api/manhua?page=1`
Daftar komik Manhua.

### `GET /api/manhwa?page=1`
Daftar komik Manhwa.

### `GET /api/populer?page=1`
Daftar komik populer.

**Query Params:**
| Param  | Type    | Keterangan         |
|--------|---------|--------------------|
| `page` | integer | Nomor halaman (≥1) |

**Contoh Response:**
```json
{
  "success": true,
  "data": {
    "pageTitle": "Baca Manga",
    "page": 1,
    "totalPages": 50,
    "totalItems": 24,
    "komikList": [
      {
        "title": "Solo Leveling",
        "slug": "solo-leveling",
        "url": "https://bacakomik.my/komik/solo-leveling/",
        "thumbnail": "https://...",
        "type": "Manhwa",
        "isHot": true,
        "isColor": true,
        "latestChapter": {
          "title": "Ch. 179",
          "url": "https://...",
          "date": "2 tahun lalu"
        }
      }
    ]
  }
}
```

---

### `GET /api/genre`
Daftar semua genre yang tersedia.

**Contoh Response:**
```json
{
  "success": true,
  "data": {
    "total": 45,
    "genres": [
      { "name": "Action", "slug": "action", "url": "https://bacakomik.my/genres/action/" },
      ...
    ]
  }
}
```

---

### `GET /api/genre/:slug?page=1`
Komik berdasarkan genre.

**Contoh:** `GET /api/genre/action?page=2`

---

### `GET /api/komik/:slug`
Detail lengkap komik beserta daftar chapter.

**Contoh:** `GET /api/komik/solo-leveling`

**Contoh Response:**
```json
{
  "success": true,
  "data": {
    "title": "Solo Leveling",
    "slug": "solo-leveling",
    "thumbnail": "https://...",
    "rating": { "value": 8.6, "count": 10 },
    "info": {
      "alternativeTitles": ["I Alone Level Up", "..."],
      "status": "Tamat",
      "type": "Manhwa",
      "authors": [{ "name": "Chugong", "slug": "chugong", "url": "..." }],
      "artists": [{ "name": "DUBU", "slug": "dubu-redice-studio", "url": "..." }],
      "year": "2018",
      "serialization": "KakaoPage",
      "readers": "3.9 jt orang"
    },
    "genres": [
      { "name": "Action", "slug": "action", "url": "..." }
    ],
    "synopsis": "10 tahun yang lalu...",
    "firstChapter": { "title": "Chapter 1", "url": "...", "slug": "..." },
    "lastChapter": { "title": "Chapter 179 End", "url": "...", "slug": "..." },
    "totalChapters": 179,
    "chapters": [
      {
        "title": "Chapter 179 End",
        "url": "https://bacakomik.my/solo-leveling-chapter-179-end/",
        "slug": "solo-leveling-chapter-179-end",
        "date": "2 tahun yang lalu"
      }
    ],
    "relatedKomik": [...]
  }
}
```

---

### `GET /api/author/:slug`
Halaman pengarang beserta daftar karyanya.

**Contoh:** `GET /api/author/chugong`

---

### `GET /api/artist/:slug`
Halaman ilustrator beserta daftar karyanya.

**Contoh:** `GET /api/artist/dubu-redice-studio`

---

### `GET /api/year/:year?page=1`
Daftar komik berdasarkan tahun rilis.

**Contoh:** `GET /api/year/2020?page=1`

---

### `GET /api/read/:slug`
Gambar-gambar halaman chapter untuk dibaca.

**Contoh:** `GET /api/read/solo-leveling-chapter-1`

**Contoh Response:**
```json
{
  "success": true,
  "data": {
    "slug": "solo-leveling-chapter-1",
    "title": "Solo Leveling Chapter 1",
    "komikTitle": "Solo Leveling",
    "chapterNumber": "1",
    "prevChapter": { "title": "...", "url": "...", "slug": "..." },
    "nextChapter": { "title": "...", "url": "...", "slug": "..." },
    "totalPages": 45,
    "images": [
      { "page": 1, "url": "https://...", "alt": "Solo Leveling Chapter 1" },
      ...
    ]
  }
}
```

---

### `GET /api/search?q=naruto&page=1`
Pencarian komik.

**Query Params:**
| Param  | Type    | Keterangan             |
|--------|---------|------------------------|
| `q`    | string  | Kata kunci (min 2 kar) |
| `page` | integer | Nomor halaman          |

---

## 🗂️ Struktur Project

```
bacakomik-scraper/
├── src/
│   ├── index.js                  # Entry point
│   ├── routes/
│   │   └── index.js              # Semua route API
│   ├── scrapers/
│   │   ├── homeScraper.js        # Scraper halaman home
│   │   ├── komikListScraper.js   # Scraper manga/manhwa/manhua/populer
│   │   ├── detailScraper.js      # Scraper detail komik
│   │   ├── genreScraper.js       # Scraper genre
│   │   ├── authorScraper.js      # Scraper author & artist
│   │   ├── yearsScraper.js       # Scraper by tahun
│   │   ├── readScraper.js        # Scraper chapter reader
│   │   └── searchScraper.js      # Scraper pencarian
│   ├── middleware/
│   │   └── errorHandler.js       # Error handling global
│   └── utils/
│       ├── httpClient.js         # Axios HTTP client
│       ├── cache.js              # In-memory caching
│       └── parser.js             # Helpers parsing HTML
├── .env                          # Konfigurasi environment
├── package.json
└── README.md
```

---

## 📝 Catatan

- **Cache:** Response di-cache di memory untuk mengurangi beban ke server target.
- **Rate Limit:** 100 request per 15 menit per IP.
- **Timeout:** Request otomatis dibatalkan setelah 15 detik.
- API ini untuk keperluan edukasi. Hormati `robots.txt` dan Terms of Service website target.
