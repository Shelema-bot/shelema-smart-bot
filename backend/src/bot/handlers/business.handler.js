const { Markup } = require('telegraf');
const config = require('../../config/env');
const BusinessConnection = require('../../models/BusinessConnection');
const BusinessMessageLog = require('../../models/BusinessMessageLog');
const BusinessChatState = require('../../models/BusinessChatState');
const SystemSetting = require('../../models/SystemSetting');
const businessReplyService = require('../../services/businessReply.service');

// In-memory safety caches to guarantee fast deduplication and loop prevention
const IN_MEMORY_MSG_TTL_MS = 10 * 60 * 1000;
const OWNER_ACTIVE_GRACE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes: if owner hasn't replied within this window, treat as offline (0 delay)
const processedMessageKeys = new Map(); // `${connId}:${chatId}:${msgId}` -> timestamp
const recentBotSentMsgIds = new Map(); // `${connId}:${chatId}:${msgId}` -> timestamp
const chatRateLimitMap = new Map(); // `${connId}:${chatId}` -> { timestamps: number[], lastReplyAt: number }
const pendingReplies = new Map(); // `${connId}:${chatId}` -> pending delayed reply state
const lastOwnerReplyMap = new Map(); // `${connId}:${chatId}` -> timestamp (ms)
const lastConnectionOwnerActivityMap = new Map(); // connectionId -> timestamp (ms)
const connectionOwnerMap = new Map(); // connectionId -> ownerTelegramId (sync fast-path)

const SERVICE_MESSAGE_FIELDS = [
  'new_chat_members',
  'left_chat_member',
  'new_chat_title',
  'new_chat_photo',
  'delete_chat_photo',
  'group_chat_created',
  'supergroup_chat_created',
  'channel_chat_created',
  'pinned_message',
  'migrate_to_chat_id',
  'migrate_from_chat_id',
];

const NON_TEXT_MEDIA_FIELDS = [
  'photo',
  'video',
  'voice',
  'audio',
  'document',
  'sticker',
  'animation',
  'video_note',
  'location',
  'contact',
];

const maskConnectionId = (id = '') => {
  const str = String(id || '');
  if (str.length <= 8) return str || 'unknown';
  return `${str.slice(0, 4)}...${str.slice(-4)}`;
};

const pruneOldCacheEntries = (map, ttlMs = IN_MEMORY_MSG_TTL_MS) => {
  if (map.size < 1000) return;
  const cutoff = Date.now() - ttlMs;
  for (const [key, ts] of map.entries()) {
    if (ts < cutoff) map.delete(key);
  }
};

const isOwnerAuthorized = (ownerTelegramId) => {
  const allowed = config.telegram.business?.allowedOwnerIds || [];
  if (allowed.length === 0) return true;
  return allowed.includes(String(ownerTelegramId));
};

const extractTelegramErrorInfo = (err) => {
  const code = err?.response?.error_code || err?.code || null;
  const description = String(err?.response?.description || err?.description || err?.message || '');
  const retryAfter =
    Number(err?.response?.parameters?.retry_after || err?.parameters?.retry_after || 0) || 0;
  return { code, description, retryAfter };
};

const getSettingsSafe = async () => {
  try {
    return await SystemSetting.getGlobalSettings();
  } catch (err) {
    return {
      aiProvider: config.ai.defaultProvider || 'gemini',
      businessAutoReply: {
        enabled: config.telegram.business?.enabled !== false,
        ownerName: config.telegram.business?.ownerName || 'Shelema',
        personality: config.telegram.business?.personality,
        customInstructions: config.telegram.business?.customInstructions || '',
        cooldownSeconds: 2,
        replyDelaySeconds: config.telegram.business?.replyDelaySeconds ?? 60,
        maxRepliesPerMinute: 10,
      },
    };
  }
};

const cancelPendingReplySync = (chatKey) => {
  const pending = pendingReplies.get(chatKey);
  if (!pending) return null;
  clearTimeout(pending.timer);
  pendingReplies.delete(chatKey);
  return pending;
};

/**
 * Record a manual reply by the Telegram Business account owner and cancel any
 * pending delayed auto-reply for that chat so the bot stays silent when the human replies first.
 */
const recordOwnerManualReply = async (connectionId, chatId, msgDateSec = null, preCancelledPending = null) => {
  const chatKey = `${connectionId}:${chatId}`;
  const now = Date.now();
  const msgTimestampMs = msgDateSec ? Number(msgDateSec) * 1000 : 0;
  const replyAtMs = Math.max(now, msgTimestampMs);

  lastOwnerReplyMap.set(chatKey, replyAtMs);
  lastConnectionOwnerActivityMap.set(String(connectionId), replyAtMs);

  const pending = preCancelledPending || cancelPendingReplySync(chatKey);
  if (pending) {
    if (pending.logDoc) {
      await updateLogStatusSafe(pending.logDoc, { status: 'cancelled_owner_replied' });
    }
    console.log(
      `👤 [Business] Owner replied manually conn=${maskConnectionId(connectionId)} chat=${chatId}; cancelled pending auto-reply.`
    );
  }

  try {
    await BusinessChatState.findOneAndUpdate(
      { businessConnectionId: String(connectionId), chatId: String(chatId) },
      {
        $set: {
          lastOwnerReplyAt: new Date(replyAtMs),
          pendingMessageId: null,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );
  } catch (err) {
    // Non-fatal; in-memory state still protects this process
  }
};

/**
 * Determine if the Business owner was recently active (replied manually in Business chats
 * within OWNER_ACTIVE_GRACE_WINDOW_MS). When false, the owner is offline and auto-replies
 * are dispatched immediately with zero delay.
 */
const isOwnerRecentlyActive = async (connectionId, chatId) => {
  const now = Date.now();
  const chatKey = `${connectionId}:${chatId}`;
  const inMemTs = Math.max(
    lastOwnerReplyMap.get(chatKey) || 0,
    lastConnectionOwnerActivityMap.get(String(connectionId)) || 0
  );
  if (inMemTs > 0 && now - inMemTs <= OWNER_ACTIVE_GRACE_WINDOW_MS) {
    return true;
  }

  try {
    const recentState = await BusinessChatState.findOne({
      businessConnectionId: String(connectionId),
      lastOwnerReplyAt: { $ne: null },
    })
      .sort({ lastOwnerReplyAt: -1 })
      .select('lastOwnerReplyAt')
      .lean();

    if (recentState?.lastOwnerReplyAt) {
      const dbTs = new Date(recentState.lastOwnerReplyAt).getTime();
      if (now - dbTs <= OWNER_ACTIVE_GRACE_WINDOW_MS) {
        lastConnectionOwnerActivityMap.set(String(connectionId), dbTs);
        return true;
      }
    }
  } catch (err) {
    // On DB error, fail open to immediate reply (offline behavior)
  }

  return false;
};

/**
 * Execute the AI reply generation and Telegram sendMessage dispatch.
 */
const executeBusinessReply = async ({
  telegram,
  connection,
  connectionId,
  chatId,
  messageId,
  senderName,
  incomingText,
  languageHint,
  hasNonTextMedia,
  settings,
  logDoc,
  allowTypingAction = true,
}) => {
  try {
    // Fire stats update & typing indicator without blocking AI reply generation
    BusinessConnection.findByIdAndUpdate(connection._id, {
      $inc: { totalMessagesReceived: 1 },
      $set: { lastActivityAt: new Date() },
    }).catch(() => {});

    if (allowTypingAction && telegram?.sendChatAction && !telegram.response) {
      telegram
        .sendChatAction(chatId, 'typing', { business_connection_id: connectionId })
        .catch(() => {});
    }

    const { replyText, language, provider } = await businessReplyService.generateReply({
      connectionId,
      chatId,
      senderName,
      text: incomingText,
      languageHint,
      settings,
      isNonText: hasNonTextMedia,
    });

    const sent = await sendBusinessReplyWithRetry(
      telegram,
      Number(chatId) || chatId,
      replyText,
      connectionId,
      messageId
    );

    if (sent?.message_id) {
      pruneOldCacheEntries(recentBotSentMsgIds);
      recentBotSentMsgIds.set(`${connectionId}:${chatId}:${sent.message_id}`, Date.now());
    }

    await BusinessConnection.findByIdAndUpdate(connection._id, {
      $inc: { totalRepliesSent: 1 },
      $set: { lastActivityAt: new Date(), lastError: '' },
    }).catch(() => {});

    await BusinessChatState.findOneAndUpdate(
      { businessConnectionId: String(connectionId), chatId: String(chatId) },
      { $set: { pendingMessageId: null, updatedAt: new Date() } }
    ).catch(() => {});

    await updateLogStatusSafe(logDoc, {
      status: 'replied',
      language,
      replyMessageId: sent?.message_id || null,
    });

    console.log(
      `✅ [Business] Replied conn=${maskConnectionId(connectionId)} chat=${chatId} msg=${messageId} lang=${language} provider=${provider}`
    );
  } catch (err) {
    const info = extractTelegramErrorInfo(err);
    const errMsg = info.description || err.message || 'UNKNOWN_ERROR';

    // Handle disconnected / revoked / unauthorized business connection errors from Telegram
    if (
      errMsg.includes('BUSINESS_CONNECTION_INVALID') ||
      errMsg.includes('BUSINESS_PEER_INVALID') ||
      errMsg.includes('not enough rights') ||
      info.code === 403
    ) {
      const updateFields = { lastError: errMsg.slice(0, 120) };
      if (errMsg.includes('BUSINESS_CONNECTION_INVALID')) {
        updateFields.isEnabled = false;
        updateFields.disconnectedAt = new Date();
      }
      if (errMsg.includes('not enough rights')) {
        updateFields.canReply = false;
      }
      await BusinessConnection.findByIdAndUpdate(connection._id, { $set: updateFields }).catch(() => {});
    }

    await updateLogStatusSafe(logDoc, {
      status: info.code === 429 ? 'rate_limited' : 'failed',
      errorCode: String(info.code || errMsg.slice(0, 80)),
    });

    console.error(
      `❌ [Business] Reply failed conn=${maskConnectionId(connectionId)} chat=${chatId} msg=${messageId} code=${info.code || 'ERR'} (${errMsg.slice(0, 120)})`
    );
  }
};

/**
 * Safely record metadata-only audit/dedup entry in MongoDB without logging message content.
 * Returns { claimed: false } if this exact message was already processed (E11000 duplicate).
 */
const claimMessageForProcessing = async ({ businessConnectionId, chatId, senderId, telegramMessageId }) => {
  const memKey = `${businessConnectionId}:${chatId}:${telegramMessageId}`;
  const existingTs = processedMessageKeys.get(memKey);
  if (existingTs && Date.now() - existingTs < IN_MEMORY_MSG_TTL_MS) {
    return { claimed: false, logDoc: null, memKey };
  }
  pruneOldCacheEntries(processedMessageKeys);
  processedMessageKeys.set(memKey, Date.now());

  try {
    const logDoc = await BusinessMessageLog.create({
      businessConnectionId: String(businessConnectionId),
      chatId: String(chatId),
      senderId: String(senderId || ''),
      telegramMessageId: Number(telegramMessageId),
      status: 'processing',
    });
    return { claimed: true, logDoc, memKey };
  } catch (err) {
    if (err?.code === 11000) {
      return { claimed: false, logDoc: null, memKey };
    }
    // If DB temporarily unavailable, allow in-memory dedup to protect this process
    console.warn(`⚠️ [Business] Dedup DB fallback for msg=${telegramMessageId}: ${err.message}`);
    return { claimed: true, logDoc: null, memKey };
  }
};

const updateLogStatusSafe = async (logDoc, updates) => {
  if (!logDoc) return;
  try {
    await BusinessMessageLog.findByIdAndUpdate(logDoc._id, { $set: updates });
  } catch (err) {
    // Never throw from logging
  }
};

const checkChatRateLimit = (connectionId, chatId, settings) => {
  const key = `${connectionId}:${chatId}`;
  const now = Date.now();
  const cooldownMs = Math.max(0, Number(settings?.businessAutoReply?.cooldownSeconds ?? 2)) * 1000;
  const maxPerMinute = Math.max(1, Number(settings?.businessAutoReply?.maxRepliesPerMinute ?? 10));

  const state = chatRateLimitMap.get(key) || { timestamps: [], lastReplyAt: 0 };
  const recent = state.timestamps.filter((ts) => now - ts < 60 * 1000);

  if (cooldownMs > 0 && state.lastReplyAt && now - state.lastReplyAt < cooldownMs) {
    return { allowed: false, reason: 'cooldown' };
  }

  if (recent.length >= maxPerMinute) {
    return { allowed: false, reason: 'per_minute_limit' };
  }

  recent.push(now);
  chatRateLimitMap.set(key, { timestamps: recent, lastReplyAt: now });
  return { allowed: true };
};

/**
 * Send message via official Telegram Bot API `sendMessage` with `business_connection_id`,
 * retrying once on Telegram 429 rate limits and handling disconnected/revoked accounts cleanly.
 */
const sendBusinessReplyWithRetry = async (
  telegram,
  chatId,
  text,
  businessConnectionId,
  replyToMessageId = null
) => {
  const payload = {
    business_connection_id: String(businessConnectionId),
  };
  if (replyToMessageId) {
    payload.reply_parameters = {
      message_id: Number(replyToMessageId),
      allow_sending_without_reply: true,
    };
  }

  try {
    return await telegram.sendMessage(chatId, text, payload);
  } catch (err) {
    const info = extractTelegramErrorInfo(err);

    // Handle Telegram 429 Too Many Requests with bounded retry_after wait
    if (info.code === 429 || info.description.includes('Too Many Requests')) {
      const waitSec = Math.min(Math.max(info.retryAfter || 2, 1), 10);
      console.warn(
        `⏳ [Business] Telegram rate limit (429) on conn=${maskConnectionId(businessConnectionId)}. Retrying in ${waitSec}s.`
      );
      await new Promise((resolve) => setTimeout(resolve, waitSec * 1000));
      return await telegram.sendMessage(chatId, text, payload);
    }

    // Fallback without reply_parameters if Telegram rejects quoting the target message
    if (
      payload.reply_parameters &&
      (info.description.includes('reply_parameters') ||
        info.description.includes('message to reply not found') ||
        info.description.includes('replied message not found'))
    ) {
      const fallbackPayload = { business_connection_id: String(businessConnectionId) };
      return await telegram.sendMessage(chatId, text, fallbackPayload);
    }

    throw err;
  }
};

/**
 * Handle `business_connection` updates from Telegram.
 * Stores/updates the connection state, owner identity, and `can_reply` permission.
 */
const handleBusinessConnectionUpdate = async (ctx) => {
  const conn = ctx.update?.business_connection;
  if (!conn || !conn.id) return;

  try {
    const authorizedOwner = isOwnerAuthorized(conn.user?.id);
    const saved = await BusinessConnection.upsertFromTelegram(conn);
    if (saved?.ownerTelegramId) {
      connectionOwnerMap.set(String(conn.id), String(saved.ownerTelegramId));
    }

    if (!authorizedOwner && saved.autoReplyEnabled) {
      saved.autoReplyEnabled = false;
      saved.lastError = 'UNAUTHORIZED_OWNER';
      await saved.save();
    }

    console.log(
      `🔗 [Business] Connection updated: conn=${maskConnectionId(conn.id)} owner=${conn.user?.id || 'unknown'} enabled=${saved.isEnabled} canReply=${saved.canReply} authorized=${authorizedOwner}`
    );
  } catch (err) {
    console.error(
      `❌ [Business] Failed processing business_connection conn=${maskConnectionId(conn.id)}: ${err.message}`
    );
  }
};

/**
 * Hydrate or fetch live BusinessConnection if not yet cached in MongoDB.
 */
const resolveBusinessConnection = async (ctx, businessConnectionId) => {
  let connection = await BusinessConnection.findOne({ connectionId: String(businessConnectionId) });

  if (!connection && ctx.telegram?.callApi) {
    try {
      const liveConn = await ctx.telegram.callApi('getBusinessConnection', {
        business_connection_id: String(businessConnectionId),
      });
      if (liveConn && liveConn.id) {
        connection = await BusinessConnection.upsertFromTelegram(liveConn);
      }
    } catch (err) {
      const info = extractTelegramErrorInfo(err);
      console.warn(
        `⚠️ [Business] Could not hydrate connection=${maskConnectionId(businessConnectionId)}: ${info.description || err.message}`
      );
    }
  }

  if (connection?.ownerTelegramId) {
    connectionOwnerMap.set(String(businessConnectionId), String(connection.ownerTelegramId));
  }

  return connection;
};

/**
 * Handle `business_message` updates from Telegram.
 * Enforces strict authorization, permission checks, loop prevention, deduplication,
 * rate limiting, privacy-safe logging, and natural multilingual AI replies.
 */
const handleBusinessMessageUpdate = async (ctx) => {
  const msg = ctx.update?.business_message;
  if (!msg || !msg.business_connection_id || !msg.chat?.id || !msg.message_id) {
    return;
  }

  const connectionId = String(msg.business_connection_id);
  const chatId = String(msg.chat.id);
  const messageId = Number(msg.message_id);
  const senderId = msg.from?.id ? String(msg.from.id) : '';

  // 1. Privacy & Authorization: Telegram Business auto-replies only operate in authorized private chats
  if (msg.chat.type !== 'private') {
    console.warn(
      `🛡️ [Business] Skipped non-private chat conn=${maskConnectionId(connectionId)} chatType=${msg.chat.type}`
    );
    return;
  }

  // 2. Ignore service messages
  if (SERVICE_MESSAGE_FIELDS.some((field) => Boolean(msg[field]))) {
    return;
  }

  // 3. Anti-loop: Ignore messages without sender, sent by any bot, sent by business bot, or sent by this bot
  if (!msg.from || msg.from.is_bot === true || msg.sender_business_bot) {
    return;
  }
  if (ctx.botInfo?.id && senderId === String(ctx.botInfo.id)) {
    return;
  }
  const sentCacheKey = `${connectionId}:${chatId}:${messageId}`;
  if (recentBotSentMsgIds.has(sentCacheKey)) {
    return;
  }

  // Synchronously cancel/pause any in-flight timer BEFORE any async DB calls so a timer
  // cannot fire while we are awaiting MongoDB updates for an owner reply or follow-up message.
  const chatKey = `${connectionId}:${chatId}`;
  const knownOwnerId = connectionOwnerMap.get(connectionId);
  const preCancelledPending = cancelPendingReplySync(chatKey);
  if (knownOwnerId && senderId === knownOwnerId) {
    const ts = Math.max(Date.now(), msg.date ? Number(msg.date) * 1000 : 0);
    lastOwnerReplyMap.set(chatKey, ts);
    lastConnectionOwnerActivityMap.set(connectionId, ts);
  }

  // 4. Resolve & validate Business Connection first so owner manual replies can always cancel pending timers
  const connection = await resolveBusinessConnection(ctx, connectionId);
  if (!connection) {
    console.warn(
      `🛡️ [Business] Unauthorized/unknown connection=${maskConnectionId(connectionId)}; skipping chat=${chatId}.`
    );
    return;
  }

  if (!isOwnerAuthorized(connection.ownerTelegramId)) {
    console.warn(
      `🛡️ [Business] Unauthorized business owner=${connection.ownerTelegramId} on conn=${maskConnectionId(connectionId)}; skipping.`
    );
    return;
  }

  // 5. Never reply to the business owner's own outgoing messages — and cancel any pending delayed auto-reply
  if (senderId === String(connection.ownerTelegramId)) {
    await recordOwnerManualReply(connectionId, chatId, msg.date, preCancelledPending);
    return;
  }

  // 6. Global env kill switch & DB settings check
  if (config.telegram.business?.enabled === false) {
    console.log(`⏸️ [Business] Auto-reply disabled via env kill-switch; skipped msg=${messageId}.`);
    return;
  }

  const settings = await getSettingsSafe();
  if (settings?.businessAutoReply?.enabled === false) {
    console.log(`⏸️ [Business] Auto-reply disabled in SystemSettings; skipped msg=${messageId}.`);
    return;
  }

  // 6.5 Owner Presence check: if Shelema is marked 'online', never auto-reply
  const ownerPresence = settings?.businessAutoReply?.ownerPresence || 'auto';
  if (ownerPresence === 'online') {
    console.log(`🟢 [Business] Owner marked online; skipping auto-reply for msg=${messageId}.`);
    return;
  }

  // 7. Verify connection is active, bot has `can_reply` permission, and auto-reply isn't paused
  if (!connection.isEnabled) {
    console.log(
      `⏸️ [Business] Connection disabled conn=${maskConnectionId(connectionId)}; skipping msg=${messageId}.`
    );
    return;
  }

  if (!connection.canReply) {
    console.log(
      `🚫 [Business] Connection lacks can_reply permission conn=${maskConnectionId(connectionId)}; skipping msg=${messageId}.`
    );
    return;
  }

  if (connection.autoReplyEnabled === false) {
    console.log(
      `⏸️ [Business] Connection auto-reply paused conn=${maskConnectionId(connectionId)}; skipping msg=${messageId}.`
    );
    return;
  }

  // 8. Per-chat authorization lists (if configured on the connection)
  if (Array.isArray(connection.blockedChatIds) && connection.blockedChatIds.includes(chatId)) {
    console.log(
      `🛡️ [Business] Chat=${chatId} is blocked on conn=${maskConnectionId(connectionId)}; skipping.`
    );
    return;
  }
  if (
    Array.isArray(connection.allowedChatIds) &&
    connection.allowedChatIds.length > 0 &&
    !connection.allowedChatIds.includes(chatId)
  ) {
    console.log(
      `🛡️ [Business] Chat=${chatId} not in authorized allowlist for conn=${maskConnectionId(connectionId)}; skipping.`
    );
    return;
  }

  // 9. Deduplication: ensure the same message is never replied to twice
  const claim = await claimMessageForProcessing({
    businessConnectionId: connectionId,
    chatId,
    senderId,
    telegramMessageId: messageId,
  });
  if (!claim.claimed) {
    return;
  }

  // 10. Rate limit & burst loop protection
  const rateCheck = checkChatRateLimit(connectionId, chatId, settings);
  if (!rateCheck.allowed) {
    console.warn(
      `⏳ [Business] Rate limit (${rateCheck.reason}) for conn=${maskConnectionId(connectionId)} chat=${chatId}.`
    );
    await updateLogStatusSafe(claim.logDoc, { status: 'rate_limited', errorCode: rateCheck.reason });
    return;
  }

  // 11. Read incoming text (or caption) safely
  const incomingText = (msg.text || msg.caption || '').trim();
  const hasNonTextMedia = !incomingText && NON_TEXT_MEDIA_FIELDS.some((f) => Boolean(msg[f]));

  if (!incomingText && !hasNonTextMedia) {
    await updateLogStatusSafe(claim.logDoc, { status: 'skipped_unsupported' });
    return;
  }

  const senderName = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(' ').trim();
  const languageHint = msg.from.language_code || '';
  const configuredDelay = settings?.businessAutoReply?.replyDelaySeconds;
  const baseDelaySeconds =
    configuredDelay !== undefined && configuredDelay !== null
      ? Math.max(0, Number(configuredDelay))
      : Math.max(0, Number(config.telegram.business?.replyDelaySeconds ?? 60));

  // When ownerPresence is 'offline', always reply immediately with zero delay.
  // In 'auto' mode, reply immediately when the owner is offline (no recent owner reply);
  // only apply the grace delay when the owner was recently active in Business chats.
  let replyDelaySeconds = 0;
  if (ownerPresence !== 'offline' && baseDelaySeconds > 0) {
    const ownerActive = await isOwnerRecentlyActive(connectionId, chatId);
    replyDelaySeconds = ownerActive ? baseDelaySeconds : 0;
  }

  // Immediate reply path when delay is explicitly 0
  if (replyDelaySeconds <= 0) {
    await executeBusinessReply({
      telegram: ctx.telegram,
      connection,
      connectionId,
      chatId,
      messageId,
      senderName,
      incomingText,
      languageHint,
      hasNonTextMedia,
      settings,
      logDoc: claim.logDoc,
      allowTypingAction: true,
    });
    return;
  }

  // Human-first grace period: wait `replyDelaySeconds` (default 60s) and only reply if owner hasn't replied
  const customerMessageAt = Date.now();
  const previousPending = preCancelledPending || cancelPendingReplySync(chatKey);
  let bufferedTexts = [];

  if (previousPending) {
    bufferedTexts = Array.isArray(previousPending.texts) ? [...previousPending.texts] : [];
    if (previousPending.logDoc) {
      await updateLogStatusSafe(previousPending.logDoc, { status: 'superseded' });
    }
  }

  if (incomingText) {
    bufferedTexts.push(incomingText);
    if (bufferedTexts.length > 5) {
      bufferedTexts = bufferedTexts.slice(-5);
    }
  }

  await updateLogStatusSafe(claim.logDoc, { status: 'pending_delay' });
  await BusinessChatState.findOneAndUpdate(
    { businessConnectionId: connectionId, chatId },
    {
      $set: {
        lastCustomerMessageAt: new Date(customerMessageAt),
        pendingMessageId: messageId,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  ).catch(() => {});

  const timerToken = `${messageId}:${customerMessageAt}:${Math.random()}`;
  const telegramClient = ctx.telegram;

  const timer = setTimeout(async () => {
    try {
      const current = pendingReplies.get(chatKey);
      if (!current || current.token !== timerToken) {
        return;
      }
      pendingReplies.delete(chatKey);

      // Check if owner replied manually during the grace window
      const inMemOwnerReplyAt = lastOwnerReplyMap.get(chatKey) || 0;
      if (inMemOwnerReplyAt >= current.customerMessageAt) {
        await updateLogStatusSafe(current.logDoc, { status: 'cancelled_owner_replied' });
        return;
      }

      const dbChatState = await BusinessChatState.findOne({
        businessConnectionId: connectionId,
        chatId,
      })
        .select('lastOwnerReplyAt')
        .lean()
        .catch(() => null);
      const dbOwnerReplyAt = dbChatState?.lastOwnerReplyAt
        ? new Date(dbChatState.lastOwnerReplyAt).getTime()
        : 0;
      if (dbOwnerReplyAt >= current.customerMessageAt) {
        await updateLogStatusSafe(current.logDoc, { status: 'cancelled_owner_replied' });
        return;
      }

      // Re-validate live settings and connection state at execution time
      if (config.telegram.business?.enabled === false) {
        await updateLogStatusSafe(current.logDoc, { status: 'skipped_paused' });
        return;
      }
      const freshSettings = await getSettingsSafe();
      if (
        freshSettings?.businessAutoReply?.enabled === false ||
        freshSettings?.businessAutoReply?.ownerPresence === 'online'
      ) {
        const statusReason =
          freshSettings?.businessAutoReply?.ownerPresence === 'online'
            ? 'skipped_owner_online'
            : 'skipped_paused';
        await updateLogStatusSafe(current.logDoc, { status: statusReason });
        return;
      }

      const freshConnection = await BusinessConnection.findOne({ connectionId });
      if (
        !freshConnection ||
        !freshConnection.isEnabled ||
        !freshConnection.canReply ||
        freshConnection.autoReplyEnabled === false
      ) {
        await updateLogStatusSafe(current.logDoc, { status: 'skipped_disabled' });
        return;
      }

      const combinedText = current.texts.join('\n').trim();
      await executeBusinessReply({
        telegram: telegramClient,
        connection: freshConnection,
        connectionId,
        chatId,
        messageId: current.messageId,
        senderName: current.senderName,
        incomingText: combinedText,
        languageHint: current.languageHint,
        hasNonTextMedia: !combinedText && current.hasNonTextMedia,
        settings: freshSettings,
        logDoc: current.logDoc,
        allowTypingAction: false,
      });
    } catch (timerErr) {
      console.error(
        `❌ [Business] Delayed reply timer error conn=${maskConnectionId(connectionId)} chat=${chatId}: ${timerErr.message}`
      );
    }
  }, Math.round(replyDelaySeconds * 1000));

  pendingReplies.set(chatKey, {
    token: timerToken,
    timer,
    messageId,
    customerMessageAt,
    texts: bufferedTexts,
    senderName,
    languageHint,
    hasNonTextMedia,
    logDoc: claim.logDoc,
  });

  console.log(
    `⏳ [Business] Scheduled auto-reply in ${replyDelaySeconds}s conn=${maskConnectionId(connectionId)} chat=${chatId} msg=${messageId}`
  );
};

/**
 * Handle `edited_business_message` and `deleted_business_messages` safely without triggering duplicate replies.
 */
const handleEditedBusinessMessageUpdate = async (ctx) => {
  const msg = ctx.update?.edited_business_message;
  if (!msg) return;
  console.log(
    `✏️ [Business] Edited business message ignored (no duplicate reply): conn=${maskConnectionId(msg.business_connection_id)} chat=${msg.chat?.id} msg=${msg.message_id}`
  );
};

const handleDeletedBusinessMessagesUpdate = async (ctx) => {
  const payload = ctx.update?.deleted_business_messages;
  if (!payload) return;
  console.log(
    `🗑️ [Business] Deleted business messages noticed: conn=${maskConnectionId(payload.business_connection_id)} chat=${payload.chat?.id} count=${payload.message_ids?.length || 0}`
  );
};

/**
 * Telegraf middleware registered BEFORE userSessionMiddleware & authGateMiddleware
 * to route Telegram Business updates cleanly without invoking the student auth gate.
 */
const businessUpdateMiddleware = async (ctx, next) => {
  const update = ctx.update || {};

  if (update.business_connection) {
    await handleBusinessConnectionUpdate(ctx);
    return;
  }
  if (update.business_message) {
    await handleBusinessMessageUpdate(ctx);
    return;
  }
  if (update.edited_business_message) {
    await handleEditedBusinessMessageUpdate(ctx);
    return;
  }
  if (update.deleted_business_messages) {
    await handleDeletedBusinessMessagesUpdate(ctx);
    return;
  }

  return next();
};

/**
 * Admin-only Telegram commands to view & toggle Telegram Business Auto-Reply (/business, /autoreply)
 */
const isAdminCtx = (ctx) => {
  const telegramId = String(ctx.from?.id || '');
  const username = (ctx.from?.username || '').toLowerCase();
  const isOwner =
    (config.auth.adminTelegramId && String(config.auth.adminTelegramId) === telegramId) ||
    telegramId === '8324873349' ||
    username === 'shelemaagari';
  return (
    isOwner ||
    ctx.user?.role === 'admin' ||
    ctx.user?.isAdmin === true ||
    ctx.session?.role === 'admin'
  );
};

const renderBusinessStatusCard = async () => {
  const settings = await getSettingsSafe();
  const connections = await BusinessConnection.find().sort({ updatedAt: -1 }).limit(5).lean();
  const envEnabled = config.telegram.business?.enabled !== false;
  const globalEnabled = envEnabled && settings?.businessAutoReply?.enabled !== false;
  const presence = settings?.businessAutoReply?.ownerPresence || 'auto';
  const presenceLabel =
    presence === 'online'
      ? '🟢 ONLINE (Auto-reply paused)'
      : presence === 'offline'
      ? '🔴 OFFLINE (Immediate auto-reply)'
      : `⏳ AUTO (Immediate when offline; ${settings?.businessAutoReply?.replyDelaySeconds ?? 60}s grace if owner active)`;

  const lines = [
    `💼 *Telegram Business Auto-Reply Status*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `⚡ *Global Auto-Reply:* ${globalEnabled ? '✅ ENABLED' : '⏸️ DISABLED'}`,
    !envEnabled ? `⚠️ _Disabled via TELEGRAM_BUSINESS_AUTO_REPLY_ENABLED=false_` : '',
    `📶 *Owner Presence:* ${presenceLabel}`,
    `👤 *Assistant Name:* ${(settings?.businessAutoReply?.ownerName || 'Shelema').replace(/[_*`\[\]]/g, ' ')}`,
    `🎭 *Personality:* ${(settings?.businessAutoReply?.personality || 'Default').slice(0, 120).replace(/[_*`\[\]]/g, ' ')}`,
    ``,
    `🔗 *Connected Accounts (${connections.length}):*`,
  ].filter(Boolean);

  if (connections.length === 0) {
    lines.push(
      `• _No Telegram Business account connected yet._`,
      `  Go to Telegram → Settings → Telegram Business → Chatbot → connect @${process.env.BOT_USERNAME || 'ShelemaSmartBot'}`
    );
  } else {
    connections.forEach((c) => {
      const ownerLabel = c.ownerUsername ? `@${c.ownerUsername}` : `ID:${c.ownerTelegramId}`;
      const statusBadge = c.isEnabled ? '🟢 Active' : '🔴 Disconnected';
      const replyBadge = c.canReply ? '✅ can_reply' : '⛔ no reply right';
      lines.push(
        `• ${ownerLabel} — ${statusBadge} (${replyBadge}) | Replies: ${c.totalRepliesSent || 0}`
      );
    });
  }

  lines.push(
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `_Commands: \`/online\`, \`/offline\`, \`/auto\`, \`/autoreply on|off\`_`
  );

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback(presence === 'online' ? '🟢 Online ✓' : '🟢 Online', 'biz_presence_online'),
      Markup.button.callback(presence === 'offline' ? '🔴 Offline ✓' : '🔴 Offline', 'biz_presence_offline'),
      Markup.button.callback(presence === 'auto' ? '⏳ Auto ✓' : '⏳ Auto', 'biz_presence_auto'),
    ],
    [
      globalEnabled
        ? Markup.button.callback('⏸️ Disable Auto-Reply', 'biz_toggle_off')
        : Markup.button.callback('✅ Enable Auto-Reply', 'biz_toggle_on'),
      Markup.button.callback('🔄 Refresh', 'biz_refresh'),
    ],
    [Markup.button.callback('👑 Admin Panel', 'admin_panel')],
  ]);

  return { text: lines.join('\n'), keyboard };
};

const businessCommandHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    await ctx.answerCbQuery().catch(() => {});
  }
  if (!isAdminCtx(ctx)) {
    return ctx.reply('⛔ Access restricted. Administrator privileges required.');
  }

  const { text, keyboard } = await renderBusinessStatusCard();
  if (ctx.callbackQuery) {
    return ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard }).catch(() =>
      ctx.replyWithMarkdown(text, keyboard)
    );
  }
  return ctx.replyWithMarkdown(text, keyboard);
};

const autoReplyCommandHandler = async (ctx) => {
  if (!isAdminCtx(ctx)) {
    return ctx.reply('⛔ Access restricted. Administrator privileges required.');
  }

  const raw = (ctx.message?.text || '').trim();
  const arg = raw.split(/\s+/)[1]?.toLowerCase() || '';

  if (arg === 'on' || arg === 'enable') {
    const settings = await SystemSetting.getGlobalSettings();
    settings.businessAutoReply = settings.businessAutoReply || {};
    settings.businessAutoReply.enabled = true;
    await settings.save();
    return ctx.replyWithMarkdown('✅ *Telegram Business Auto-Reply is now ENABLED.*');
  }

  if (arg === 'off' || arg === 'disable') {
    const settings = await SystemSetting.getGlobalSettings();
    settings.businessAutoReply = settings.businessAutoReply || {};
    settings.businessAutoReply.enabled = false;
    await settings.save();
    return ctx.replyWithMarkdown('⏸️ *Telegram Business Auto-Reply is now DISABLED.*');
  }

  return businessCommandHandler(ctx);
};

const presenceCommandHandler = async (ctx, forcedMode = null) => {
  if (!isAdminCtx(ctx)) {
    return ctx.reply('⛔ Access restricted. Administrator privileges required.');
  }

  const raw = (ctx.message?.text || '').trim();
  const arg = (forcedMode || raw.split(/\s+/)[1] || '').toLowerCase();

  if (!['online', 'offline', 'auto'].includes(arg)) {
    return businessCommandHandler(ctx);
  }

  const settings = await SystemSetting.getGlobalSettings();
  settings.businessAutoReply = settings.businessAutoReply || {};
  settings.businessAutoReply.ownerPresence = arg;
  await settings.save();

  if (arg === 'online') {
    for (const key of Array.from(pendingReplies.keys())) {
      const pending = cancelPendingReplySync(key);
      if (pending?.logDoc) {
        await updateLogStatusSafe(pending.logDoc, { status: 'skipped_owner_online' });
      }
    }
    return ctx.replyWithMarkdown(
      '🟢 *Status set to ONLINE.*\nAutomatic replies are paused while you are online. Send `/offline` or `/auto` when you step away.'
    );
  }

  if (arg === 'offline') {
    return ctx.replyWithMarkdown(
      '🔴 *Status set to OFFLINE.*\nThe bot will reply immediately in the sender’s language when messages arrive.'
    );
  }

  return ctx.replyWithMarkdown(
    `⏳ *Status set to AUTO (Immediate when offline; ${settings.businessAutoReply.replyDelaySeconds ?? 60}s grace when active).*\nThe bot replies immediately while you are offline, and waits before replying if you recently replied.`
  );
};

const businessCallbackHandler = async (ctx) => {
  if (!isAdminCtx(ctx)) {
    return ctx.answerCbQuery('⛔ Admin only').catch(() => {});
  }

  const data = ctx.callbackQuery?.data || '';
  if (data === 'biz_toggle_on' || data === 'biz_toggle_off') {
    const settings = await SystemSetting.getGlobalSettings();
    settings.businessAutoReply = settings.businessAutoReply || {};
    settings.businessAutoReply.enabled = data === 'biz_toggle_on';
    await settings.save();
    await ctx.answerCbQuery(
      data === 'biz_toggle_on' ? '✅ Business Auto-Reply enabled' : '⏸️ Business Auto-Reply disabled'
    ).catch(() => {});
  } else if (data.startsWith('biz_presence_')) {
    const mode = data.replace('biz_presence_', '');
    if (['online', 'offline', 'auto'].includes(mode)) {
      const settings = await SystemSetting.getGlobalSettings();
      settings.businessAutoReply = settings.businessAutoReply || {};
      settings.businessAutoReply.ownerPresence = mode;
      await settings.save();
      if (mode === 'online') {
        for (const key of Array.from(pendingReplies.keys())) {
          const pending = cancelPendingReplySync(key);
          if (pending?.logDoc) {
            await updateLogStatusSafe(pending.logDoc, { status: 'skipped_owner_online' });
          }
        }
      }
      await ctx.answerCbQuery(`Presence set to ${mode.toUpperCase()}`).catch(() => {});
    }
  } else {
    await ctx.answerCbQuery('Refreshed').catch(() => {});
  }

  const { text, keyboard } = await renderBusinessStatusCard();
  return ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard }).catch(() => {});
};

/**
 * Reset in-memory caches (intended for unit tests only).
 */
const __resetBusinessCachesForTest = () => {
  for (const pending of pendingReplies.values()) {
    clearTimeout(pending.timer);
  }
  pendingReplies.clear();
  lastOwnerReplyMap.clear();
  lastConnectionOwnerActivityMap.clear();
  connectionOwnerMap.clear();
  processedMessageKeys.clear();
  recentBotSentMsgIds.clear();
  chatRateLimitMap.clear();
};

module.exports = {
  businessUpdateMiddleware,
  handleBusinessConnectionUpdate,
  handleBusinessMessageUpdate,
  handleEditedBusinessMessageUpdate,
  handleDeletedBusinessMessagesUpdate,
  businessCommandHandler,
  autoReplyCommandHandler,
  presenceCommandHandler,
  businessCallbackHandler,
  maskConnectionId,
  __resetBusinessCachesForTest,
};
