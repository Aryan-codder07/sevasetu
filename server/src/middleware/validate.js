// ============================================================
// Request Input Validator Middleware (middleware/validate.js)
// express-validator ke rules check karta hai.
// Agar email/phone/password galat ho to controller chalne se pehle
// hi 400 error wapas bhej deta hai.
// ============================================================

const { validationResult } = require('express-validator');
const { AppError } = require('./errorHandler');

const validate = (req, _res, next) => {
  // Route par lage rules ka result nikalo
  const errors = validationResult(req);

  // Agar koi validation fail hui ho -> pehla error message bhejo
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    return next(new AppError(messages[0], 400, messages));
  }

  // Sab valid hai -> agle controller function par jao
  return next();
};

module.exports = validate;
