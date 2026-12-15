const { rateLimit } = require('express-rate-limit');

const authRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  limit: 5, // máximo 5 solicitudes por IP
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Demasiados intentos. Intentá nuevamente en un minuto.'
  }
});

module.exports = authRateLimiter;