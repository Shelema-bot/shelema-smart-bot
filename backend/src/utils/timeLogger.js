/**
 * USA Eastern Time (ET) Logging & Formatter Utility
 * Ensures all authentication events, user operations, and system logs
 * record standardized timestamps in USA Eastern Time (America/New_York).
 */

/**
 * Returns formatted date string in USA Eastern Time (ET)
 * @param {Date|string|number} date 
 * @returns {string} e.g. "11/01/2026, 07:25:30 AM EDT"
 */
const getNowETString = (date = new Date()) => {
  const targetDate = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZoneName: 'short',
  }).format(targetDate);
};

/**
 * Alias for getNowETString
 */
const formatDateET = (date = new Date()) => {
  return getNowETString(date);
};

/**
 * Structured logger with USA Eastern Time (ET) prefix
 * @param {string} tag - Context or feature tag (e.g. AUTH_LOGIN, ADMIN_ADDUSER)
 * @param {string} message - Description of the event
 * @param {object|null} metadata - Optional metadata payload
 */
const logET = (tag, message, metadata = null) => {
  const etTimestamp = getNowETString();
  const metaStr = metadata ? ` | ${JSON.stringify(metadata)}` : '';
  console.log(`[${etTimestamp}] [${tag}] ${message}${metaStr}`);
};

module.exports = {
  getNowETString,
  formatDateET,
  logET,
};
