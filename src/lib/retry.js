const retry = require('async-retry');
const logger = require('./logger');

async function withRetry(fn, context = 'operacao', opts = {}) {
  return retry(async (bail, tentativa) => {
    try {
      return await fn(bail, tentativa);
    } catch (err) {
      if (err.response && [400, 401, 403, 404, 409].includes(err.response.status)) {
        bail(err);
        return;
      }
      throw err;
    }
  }, {
    retries: 3,
    factor: 2,
    minTimeout: 1000,
    maxTimeout: 8000,
    onRetry: (err, n) => {
      logger.warn({
        message: `[Retry] ${context} — tentativa ${n} falhou: ${err.message}`,
        service: 'users'
      });
    },
    ...opts
  });
}

module.exports = { withRetry };