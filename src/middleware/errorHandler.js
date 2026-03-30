/**
 * Global error handler middleware
 */
function errorHandler(err, req, res, next) {
  console.error(`[ERROR] ${req.method} ${req.originalUrl} -`, err.message);

  // Axios / HTTP errors
  if (err.response) {
    const status = err.response.status;
    return res.status(status >= 400 && status < 600 ? status : 500).json({
      success: false,
      message: err.message || 'Error dari server target',
      status,
    });
  }

  // Custom error messages
  if (err.message?.includes('404') || err.message?.includes('tidak ditemukan')) {
    return res.status(404).json({
      success: false,
      message: err.message,
    });
  }

  if (err.message?.includes('403') || err.message?.includes('ditolak')) {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }

  if (err.message?.includes('timeout') || err.message?.includes('Timeout')) {
    return res.status(504).json({
      success: false,
      message: 'Request timeout - server terlalu lama merespons',
    });
  }

  // Default 500
  res.status(500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan internal',
  });
}

/**
 * 404 handler untuk route yang tidak ditemukan
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Endpoint '${req.originalUrl}' tidak ditemukan`,
    hint: 'Lihat GET /api untuk daftar endpoint yang tersedia',
  });
}

module.exports = { errorHandler, notFoundHandler };
