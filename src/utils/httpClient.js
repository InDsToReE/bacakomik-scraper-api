const axios = require('axios');

const BASE_URL = process.env.BASE_URL || 'https://bacakomik.my';
const TIMEOUT = parseInt(process.env.REQUEST_TIMEOUT) || 15000;

// Daftar User-Agent asli untuk mengurangi risiko diblokir
const userAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
];

function getRandomIP() {
  // Generate random IP yang terlihat valid (bukan private/reserved)
  const segment1 = Math.floor(Math.random() * (223 - 11) + 11);
  return `${segment1}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
}

const httpClient = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT,
});

// Tambahkan interceptor untuk request (memutar IP dan User Agent)
httpClient.interceptors.request.use((config) => {
  const ip = getRandomIP();
  const userAgent = userAgents[Math.floor(Math.random() * userAgents.length)];

  config.headers = {
    ...config.headers,
    'User-Agent': userAgent,
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Sec-Fetch-User': '?1',
    'Cache-Control': 'max-age=0',
    'X-Forwarded-For': ip,
    'X-Real-IP': ip,
    'Client-IP': ip,
    'Referer': 'https://google.com/' // Coba gunakan referer google untuk mem-bypass beberapa aturan
  };
  return config;
});

// Interceptor response (error handling)
httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      if (status === 403) throw new Error('Akses ditolak oleh server (403 Forbidden) - Kemungkinan diblokir Cloudflare/WAF');
      if (status === 404) throw new Error('Halaman tidak ditemukan (404 Not Found)');
      if (status === 429) throw new Error('Terlalu banyak request, coba lagi nanti (429 Too Many Requests)');
      if (status >= 500) throw new Error(`Server error (${status})`);
    }
    if (error.code === 'ECONNABORTED') throw new Error('Request timeout - server terlalu lama merespons');
    throw error;
  }
);

module.exports = httpClient;
