/**
 * Shared resilient Gemini model selection, history sanitization, timeout protection,
 * and per-model transient failure cooldown across AI Tutor and Business Auto-Reply.
 */

const BROKEN_MODEL_IDS = new Set([
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-latest',
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-3.8-flash',
  'gemini-4-argon',
]);

// Ordered by observed live latency & availability on the Gemini API
const DEFAULT_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
  'gemini-3.5-flash',
];

const TRANSIENT_COOLDOWN_MS = 90 * 1000; // 90s skip on 503 / 429 / timeout
const NOT_FOUND_COOLDOWN_MS = 60 * 60 * 1000; // 1h skip on 404 retired model

// Shared across services in the process so a 503 on one feature immediately routes
// the next request straight to a healthy model.
const modelCooldownUntil = new Map();

/**
 * Build an ordered, deduplicated list of candidate Gemini models, filtering out
 * known broken IDs and deprioritizing models currently experiencing 503/high demand.
 */
function buildCandidateModels(configuredModel) {
  const cleanConfigured = String(configuredModel || '').trim();
  const baseList = cleanConfigured
    ? [cleanConfigured, ...DEFAULT_FALLBACK_MODELS]
    : [...DEFAULT_FALLBACK_MODELS];

  return Array.from(new Set(baseList)).filter((m) => m && !BROKEN_MODEL_IDS.has(m));
}

/**
 * Return models that are not currently in failure cooldown; if all models are in
 * cooldown, reset and return the full candidate list as a last-resort retry.
 */
function getHealthyModels(candidateModels) {
  const now = Date.now();
  const healthy = candidateModels.filter((m) => {
    const until = modelCooldownUntil.get(m) || 0;
    if (until <= now) {
      modelCooldownUntil.delete(m);
      return true;
    }
    return false;
  });

  if (healthy.length > 0) {
    return healthy;
  }

  // All models cooled down — clear transient cooldowns and try again
  for (const m of candidateModels) {
    modelCooldownUntil.delete(m);
  }
  return [...candidateModels];
}

function recordModelFailure(modelName, err) {
  const msg = String(err?.message || '').toLowerCase();
  const isNotFound = msg.includes('404') || msg.includes('not found') || msg.includes('no longer available');
  const cooldownMs = isNotFound ? NOT_FOUND_COOLDOWN_MS : TRANSIENT_COOLDOWN_MS;
  modelCooldownUntil.set(modelName, Date.now() + cooldownMs);
}

function recordModelSuccess(modelName) {
  modelCooldownUntil.delete(modelName);
}

/**
 * Race a promise against a strict timeout so hanging model requests fail fast
 * and allow immediate fallback to the next healthy model.
 */
async function callWithTimeout(promise, timeoutMs = 10000) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`AI_TIMEOUT_${timeoutMs}MS`)), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Sanitize chat history for Gemini `startChat`:
 * - Drop empty messages
 * - Map 'assistant' -> 'model', others -> 'user'
 * - Ensure strictly alternating 'user' -> 'model' turns starting with 'user' and ending with 'model'
 */
function sanitizeChatHistory(messages = [], maxTurns = 8) {
  const normalized = [];
  for (const m of messages) {
    const text = String(m?.content || '').trim();
    if (!text) continue;
    const role = m?.role === 'assistant' || m?.role === 'model' ? 'model' : 'user';
    if (normalized.length > 0 && normalized[normalized.length - 1].role === role) {
      normalized[normalized.length - 1] = {
        role,
        parts: [{ text: `${normalized[normalized.length - 1].parts[0].text}\n${text}` }],
      };
    } else {
      normalized.push({ role, parts: [{ text }] });
    }
  }

  let sliced = normalized.slice(-maxTurns);
  while (sliced.length > 0 && sliced[0].role !== 'user') {
    sliced.shift();
  }
  while (sliced.length > 0 && sliced[sliced.length - 1].role !== 'model') {
    sliced.pop();
  }
  return sliced;
}

/**
 * Execute a Gemini call across healthy candidate models with per-attempt timeout
 * and automatic failover on 503/429/404/timeouts.
 */
async function runWithModelFallback(candidateModels, fn, { timeoutMs = 10000, label = 'Gemini' } = {}) {
  const modelsToTry = getHealthyModels(candidateModels);
  let lastError = null;

  for (const modelCandidate of modelsToTry) {
    try {
      const result = await callWithTimeout(fn(modelCandidate), timeoutMs);
      recordModelSuccess(modelCandidate);
      return { result, modelUsed: modelCandidate };
    } catch (err) {
      lastError = err;
      recordModelFailure(modelCandidate, err);
      console.warn(
        `⚠️ [${label}] Model ${modelCandidate} failed (${err.message}). Trying next model...`
      );
    }
  }

  throw lastError || new Error('All Gemini candidate models failed.');
}

function __resetModelCooldownsForTest() {
  modelCooldownUntil.clear();
}

module.exports = {
  BROKEN_MODEL_IDS,
  DEFAULT_FALLBACK_MODELS,
  buildCandidateModels,
  getHealthyModels,
  recordModelFailure,
  recordModelSuccess,
  callWithTimeout,
  sanitizeChatHistory,
  runWithModelFallback,
  __resetModelCooldownsForTest,
};
