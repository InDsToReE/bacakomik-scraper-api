const NodeCache = require('node-cache');

const CACHE_TTL = parseInt(process.env.CACHE_TTL) || 300; // 5 menit default

const cache = new NodeCache({
  stdTTL: CACHE_TTL,
  checkperiod: 60,
  useClones: false,
});

const cacheMiddleware = (ttl = CACHE_TTL) => {
  return (req, res, next) => {
    if (req.method !== 'GET') return next();

    const key = `cache_${req.originalUrl}`;
    const cached = cache.get(key);

    if (cached) {
      return res.json({
        success: true,
        cached: true,
        data: cached,
      });
    }

    res.sendCached = (data) => {
      cache.set(key, data, ttl);
      return res.json({
        success: true,
        cached: false,
        data,
      });
    };

    next();
  };
};

module.exports = { cache, cacheMiddleware };
