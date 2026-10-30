const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * Generate JWT token for an authenticated user
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      telegramId: user.telegramId,
      role: user.role,
      username: user.username,
      language: user.language,
    },
    config.auth.jwtSecret,
    {
      expiresIn: config.auth.jwtExpiresIn,
    }
  );
};

/**
 * Verify JWT token
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.auth.jwtSecret);
  } catch (error) {
    return null;
  }
};

/**
 * Validate Telegram Login Widget authentication data
 * Official Telegram spec: data_check_string = sorted key=value pairs (excluding hash)
 * secret_key = SHA256(botToken)
 * hash = HMAC_SHA256(data_check_string, secret_key)
 */
const verifyTelegramLoginWidget = (authData) => {
  if (!config.telegram.botToken) {
    console.warn('⚠️ [Auth] Cannot verify Telegram auth without TELEGRAM_BOT_TOKEN');
    return false;
  }

  const { hash, ...data } = authData;
  if (!hash) return false;

  const dataCheckString = Object.keys(data)
    .sort()
    .map((key) => `${key}=${data[key]}`)
    .join('\n');

  const secretKey = crypto.createHash('sha256').update(config.telegram.botToken).digest();
  const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  return calculatedHash === hash;
};

/**
 * Validate Telegram WebApp initData string
 * Official Telegram Mini App spec:
 * secret_key = HMAC_SHA256(botToken, "WebAppData")
 * hash = HMAC_SHA256(data_check_string, secret_key)
 */
const verifyTelegramWebAppData = (initDataString) => {
  if (!config.telegram.botToken || !initDataString) return false;

  const params = new URLSearchParams(initDataString);
  const hash = params.get('hash');
  if (!hash) return false;

  params.delete('hash');
  const sortedKeys = Array.from(params.keys()).sort();
  const dataCheckString = sortedKeys.map((k) => `${k}=${params.get(k)}`).join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(config.telegram.botToken).digest();
  const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  return calculatedHash === hash;
};

module.exports = {
  generateToken,
  verifyToken,
  verifyTelegramLoginWidget,
  verifyTelegramWebAppData,
};
