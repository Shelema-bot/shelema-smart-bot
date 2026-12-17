const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const config = require('../src/config/env');
const app = require('../src/app');
const BusinessConnection = require('../src/models/BusinessConnection');
const BusinessMessageLog = require('../src/models/BusinessMessageLog');
const BusinessChatState = require('../src/models/BusinessChatState');
const SystemSetting = require('../src/models/SystemSetting');
const businessReplyService = require('../src/services/businessReply.service');
const {
  businessUpdateMiddleware,
  handleBusinessConnectionUpdate,
  handleBusinessMessageUpdate,
  autoReplyCommandHandler,
  presenceCommandHandler,
  __resetBusinessCachesForTest,
} = require('../src/bot/handlers/business.handler');

const TEST_CONN_ID = 'bc_test_shelema_001';
const TEST_OWNER_ID = 8324873349;
const TEST_CUSTOMER_ID = 777000111;

let originalSettingSnapshot = null;
let originalAllowedOwners = null;
let originalGenerateReply = null;

before(async () => {
  await connectDB();
  originalAllowedOwners = [...(config.telegram.business.allowedOwnerIds || [])];
  const existing = await SystemSetting.getGlobalSettings();
  originalSettingSnapshot = existing.toObject();
  originalGenerateReply = businessReplyService.generateReply.bind(businessReplyService);
});

beforeEach(async () => {
  __resetBusinessCachesForTest();
  config.telegram.business.allowedOwnerIds = [];
  config.telegram.business.enabled = true;
  businessReplyService.generateReply = originalGenerateReply;

  await BusinessConnection.deleteMany({ connectionId: { $regex: /^bc_test_/ } });
  await BusinessMessageLog.deleteMany({ businessConnectionId: { $regex: /^bc_test_/ } });
  await BusinessChatState.deleteMany({ businessConnectionId: { $regex: /^bc_test_/ } });

  const settings = await SystemSetting.getGlobalSettings();
  settings.businessAutoReply = {
    enabled: true,
    ownerPresence: 'auto',
    ownerName: 'Shelema',
    personality: 'Polite, warm, concise assistant.',
    customInstructions: 'Office hours are Monday to Friday, 9 AM - 5 PM.',
    cooldownSeconds: 0,
    replyDelaySeconds: 0,
    maxRepliesPerMinute: 10,
  };
  await settings.save();
});

after(async () => {
  __resetBusinessCachesForTest();
  config.telegram.business.allowedOwnerIds = originalAllowedOwners || [];
  businessReplyService.generateReply = originalGenerateReply;
  await BusinessConnection.deleteMany({ connectionId: { $regex: /^bc_test_/ } });
  await BusinessMessageLog.deleteMany({ businessConnectionId: { $regex: /^bc_test_/ } });
  await BusinessChatState.deleteMany({ businessConnectionId: { $regex: /^bc_test_/ } });

  if (originalSettingSnapshot) {
    await SystemSetting.findOneAndUpdate(
      { key: 'global' },
      {
        $set: {
          businessAutoReply: originalSettingSnapshot.businessAutoReply,
        },
      }
    );
  }

  if (mongoose.connection && mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
});

const createMockBusinessCtx = (update, overrides = {}) => {
  const sentMessages = [];
  const chatActions = [];
  const apiCalls = [];

  return {
    update,
    botInfo: { id: 999000999, username: 'ShelemaSmartBot', is_bot: true },
    telegram: {
      sendMessage: async (chatId, text, extra = {}) => {
        if (overrides.sendMessageImpl) {
          return overrides.sendMessageImpl(chatId, text, extra, sentMessages);
        }
        const record = { chatId, text, extra };
        sentMessages.push(record);
        return { message_id: 5000 + sentMessages.length, chat: { id: chatId }, text };
      },
      sendChatAction: async (chatId, action, extra = {}) => {
        chatActions.push({ chatId, action, extra });
      },
      callApi: async (method, params) => {
        apiCalls.push({ method, params });
        if (overrides.callApiImpl) {
          return overrides.callApiImpl(method, params);
        }
        throw new Error(`Unexpected callApi: ${method}`);
      },
    },
    sentMessages,
    chatActions,
    apiCalls,
  };
};

test('Handles business_connection updates (rights.can_reply and legacy can_reply)', async () => {
  // 1. Bot API 9.0+ format with rights.can_reply
  const ctxConnect = createMockBusinessCtx({
    update_id: 1,
    business_connection: {
      id: TEST_CONN_ID,
      user: { id: TEST_OWNER_ID, first_name: 'Shelema', username: 'shelemaagari' },
      user_chat_id: TEST_OWNER_ID,
      date: Math.floor(Date.now() / 1000),
      is_enabled: true,
      rights: { can_reply: true, can_read_messages: true },
    },
  });

  await handleBusinessConnectionUpdate(ctxConnect);
  let saved = await BusinessConnection.findOne({ connectionId: TEST_CONN_ID });
  assert.ok(saved, 'BusinessConnection must be saved');
  assert.strictEqual(saved.isEnabled, true);
  assert.strictEqual(saved.canReply, true);
  assert.strictEqual(saved.ownerTelegramId, String(TEST_OWNER_ID));

  // 2. Disconnect update sets isEnabled=false
  const ctxDisconnect = createMockBusinessCtx({
    update_id: 2,
    business_connection: {
      id: TEST_CONN_ID,
      user: { id: TEST_OWNER_ID, first_name: 'Shelema', username: 'shelemaagari' },
      user_chat_id: TEST_OWNER_ID,
      date: Math.floor(Date.now() / 1000),
      is_enabled: false,
      can_reply: false,
    },
  });

  await handleBusinessConnectionUpdate(ctxDisconnect);
  saved = await BusinessConnection.findOne({ connectionId: TEST_CONN_ID });
  assert.strictEqual(saved.isEnabled, false);
  assert.strictEqual(saved.canReply, false);
});

test('Receives business_message and automatically replies with correct business_connection_id', async () => {
  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    ownerUsername: 'shelemaagari',
    isEnabled: true,
    canReply: true,
  });

  businessReplyService.generateReply = async ({ text }) => ({
    replyText: `Hello! Thanks for asking: "${text}". Our office hours are Mon-Fri 9 AM - 5 PM.`,
    language: 'en',
    provider: 'mock_ai',
  });

  const ctx = createMockBusinessCtx({
    update_id: 10,
    business_message: {
      message_id: 101,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe', language_code: 'en' },
      chat: { id: TEST_CUSTOMER_ID, first_name: 'Abebe', type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Hello, what are your office hours?',
    },
  });

  let nextCalled = false;
  await businessUpdateMiddleware(ctx, async () => {
    nextCalled = true;
  });

  assert.strictEqual(nextCalled, false, 'Business updates must not fall through to student auth gate');
  assert.strictEqual(ctx.chatActions.length, 1);
  assert.strictEqual(ctx.chatActions[0].extra.business_connection_id, TEST_CONN_ID);
  assert.strictEqual(ctx.sentMessages.length, 1);
  assert.strictEqual(ctx.sentMessages[0].chatId, TEST_CUSTOMER_ID);
  assert.strictEqual(ctx.sentMessages[0].extra.business_connection_id, TEST_CONN_ID);
  assert.strictEqual(ctx.sentMessages[0].extra.reply_parameters?.message_id, 101);
  assert.ok(ctx.sentMessages[0].text.includes('Mon-Fri 9 AM - 5 PM'));
});

test('Does not reply when business connection is disabled or lacks can_reply permission', async () => {
  // Case A: isEnabled = false
  await BusinessConnection.create({
    connectionId: `${TEST_CONN_ID}_disabled`,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: false,
    canReply: true,
  });

  const ctxDisabled = createMockBusinessCtx({
    update_id: 11,
    business_message: {
      message_id: 102,
      business_connection_id: `${TEST_CONN_ID}_disabled`,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Customer' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Hi there!',
    },
  });
  await handleBusinessMessageUpdate(ctxDisabled);
  assert.strictEqual(ctxDisabled.sentMessages.length, 0);

  // Case B: isEnabled = true, canReply = false
  await BusinessConnection.create({
    connectionId: `${TEST_CONN_ID}_noperm`,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: false,
  });

  const ctxNoPerm = createMockBusinessCtx({
    update_id: 12,
    business_message: {
      message_id: 103,
      business_connection_id: `${TEST_CONN_ID}_noperm`,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Customer' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Hi there!',
    },
  });
  await handleBusinessMessageUpdate(ctxNoPerm);
  assert.strictEqual(ctxNoPerm.sentMessages.length, 0);
});

test('Does not reply to owner outgoing messages, bot messages, or duplicate messages (loop prevention)', async () => {
  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: true,
  });

  businessReplyService.generateReply = async () => ({
    replyText: 'Polite automatic reply.',
    language: 'en',
    provider: 'mock_ai',
  });

  // 1. Owner's own outgoing message
  const ctxOwn = createMockBusinessCtx({
    update_id: 20,
    business_message: {
      message_id: 201,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_OWNER_ID, is_bot: false, first_name: 'Shelema' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Hey, I am replying manually!',
    },
  });
  await handleBusinessMessageUpdate(ctxOwn);
  assert.strictEqual(ctxOwn.sentMessages.length, 0, 'Must never reply to own outgoing message');

  // 2. Message sent by a business bot (sender_business_bot)
  const ctxBotSender = createMockBusinessCtx({
    update_id: 21,
    business_message: {
      message_id: 202,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_OWNER_ID, is_bot: false, first_name: 'Shelema' },
      sender_business_bot: { id: 999000999, is_bot: true, username: 'ShelemaSmartBot' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Bot auto-reply echo',
    },
  });
  await handleBusinessMessageUpdate(ctxBotSender);
  assert.strictEqual(ctxBotSender.sentMessages.length, 0, 'Must never reply to sender_business_bot');

  // 3. Message from a bot (is_bot: true)
  const ctxIsBot = createMockBusinessCtx({
    update_id: 22,
    business_message: {
      message_id: 203,
      business_connection_id: TEST_CONN_ID,
      from: { id: 555444333, is_bot: true, first_name: 'OtherBot' },
      chat: { id: 555444333, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Automated ping',
    },
  });
  await handleBusinessMessageUpdate(ctxIsBot);
  assert.strictEqual(ctxIsBot.sentMessages.length, 0, 'Must never reply to another bot');

  // 4. Duplicate delivery of the exact same customer message
  const customerUpdate = {
    update_id: 23,
    business_message: {
      message_id: 204,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Hello!',
    },
  };
  const ctxFirst = createMockBusinessCtx(customerUpdate);
  const ctxDup = createMockBusinessCtx(customerUpdate);
  await handleBusinessMessageUpdate(ctxFirst);
  await handleBusinessMessageUpdate(ctxDup);
  assert.strictEqual(ctxFirst.sentMessages.length, 1);
  assert.strictEqual(ctxDup.sentMessages.length, 0, 'Must never reply twice to the same message');
});

test('Rejects unauthorized chats, unknown connections, and unauthorized owners', async () => {
  // 1. Unknown business_connection_id where getBusinessConnection fails
  const ctxUnknown = createMockBusinessCtx(
    {
      update_id: 30,
      business_message: {
        message_id: 301,
        business_connection_id: 'bc_test_unknown_999',
        from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Stranger' },
        chat: { id: TEST_CUSTOMER_ID, type: 'private' },
        date: Math.floor(Date.now() / 1000),
        text: 'Hello?',
      },
    },
    {
      callApiImpl: async () => {
        throw new Error('400: Bad Request: BUSINESS_CONNECTION_INVALID');
      },
    }
  );
  await handleBusinessMessageUpdate(ctxUnknown);
  assert.strictEqual(ctxUnknown.sentMessages.length, 0);

  // 2. Non-private chat rejected
  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: true,
    allowedChatIds: [String(TEST_CUSTOMER_ID)],
  });

  const ctxGroup = createMockBusinessCtx({
    update_id: 31,
    business_message: {
      message_id: 302,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'User' },
      chat: { id: -100123456, type: 'supergroup' },
      date: Math.floor(Date.now() / 1000),
      text: 'Group message',
    },
  });
  await handleBusinessMessageUpdate(ctxGroup);
  assert.strictEqual(ctxGroup.sentMessages.length, 0, 'Group chats must not be processed');

  // 3. Unauthorized chat not in allowedChatIds
  const ctxUnauthChat = createMockBusinessCtx({
    update_id: 32,
    business_message: {
      message_id: 303,
      business_connection_id: TEST_CONN_ID,
      from: { id: 888999000, is_bot: false, first_name: 'UnauthorizedChat' },
      chat: { id: 888999000, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Secret unauthorized chat',
    },
  });
  await handleBusinessMessageUpdate(ctxUnauthChat);
  assert.strictEqual(ctxUnauthChat.sentMessages.length, 0, 'Chat outside allowlist must not be processed');

  // 4. Unauthorized owner ID when allowedOwnerIds is configured
  config.telegram.business.allowedOwnerIds = ['111111111'];
  const ctxUnauthOwner = createMockBusinessCtx({
    update_id: 33,
    business_message: {
      message_id: 304,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Hello',
    },
  });
  await handleBusinessMessageUpdate(ctxUnauthOwner);
  assert.strictEqual(ctxUnauthOwner.sentMessages.length, 0, 'Unauthorized owner connection must not reply');
});

test('Allows disabling automatic replies via settings and /autoreply off', async () => {
  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: true,
  });

  // Disable via /autoreply off admin command
  let adminReplyText = '';
  await autoReplyCommandHandler({
    from: { id: TEST_OWNER_ID, username: 'shelemaagari' },
    message: { text: '/autoreply off' },
    replyWithMarkdown: async (t) => {
      adminReplyText = t;
    },
    reply: async (t) => {
      adminReplyText = t;
    },
  });
  assert.ok(adminReplyText.includes('DISABLED'));

  const ctx = createMockBusinessCtx({
    update_id: 40,
    business_message: {
      message_id: 401,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Customer' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Are you there?',
    },
  });
  await handleBusinessMessageUpdate(ctx);
  assert.strictEqual(ctx.sentMessages.length, 0, 'Must not reply when auto-reply is disabled');
});

test('Handles Telegram 429 rate limits and BUSINESS_CONNECTION_INVALID errors gracefully', async () => {
  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: true,
  });

  businessReplyService.generateReply = async () => ({
    replyText: 'Retry succeeded!',
    language: 'en',
    provider: 'mock_ai',
  });

  // 1. 429 rate limit retries cleanly
  let attempt = 0;
  const ctx429 = createMockBusinessCtx(
    {
      update_id: 50,
      business_message: {
        message_id: 501,
        business_connection_id: TEST_CONN_ID,
        from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Customer' },
        chat: { id: TEST_CUSTOMER_ID, type: 'private' },
        date: Math.floor(Date.now() / 1000),
        text: 'Hello',
      },
    },
    {
      sendMessageImpl: async (chatId, text, extra, sentMessages) => {
        attempt += 1;
        if (attempt === 1) {
          const err = new Error('Too Many Requests: retry after 1');
          err.response = { error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 1 } };
          throw err;
        }
        sentMessages.push({ chatId, text, extra });
        return { message_id: 7001 };
      },
    }
  );
  await handleBusinessMessageUpdate(ctx429);
  assert.strictEqual(ctx429.sentMessages.length, 1);

  // 2. BUSINESS_CONNECTION_INVALID disables connection in DB without throwing
  const ctxInvalid = createMockBusinessCtx(
    {
      update_id: 51,
      business_message: {
        message_id: 502,
        business_connection_id: TEST_CONN_ID,
        from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Customer' },
        chat: { id: TEST_CUSTOMER_ID, type: 'private' },
        date: Math.floor(Date.now() / 1000),
        text: 'Anyone here?',
      },
    },
    {
      sendMessageImpl: async () => {
        const err = new Error('400: Bad Request: BUSINESS_CONNECTION_INVALID');
        err.response = { error_code: 400, description: 'Bad Request: BUSINESS_CONNECTION_INVALID' };
        throw err;
      },
    }
  );
  await handleBusinessMessageUpdate(ctxInvalid);
  const updatedConn = await BusinessConnection.findOne({ connectionId: TEST_CONN_ID });
  assert.strictEqual(updatedConn.isEnabled, false);
});

test('Language detection and smart fallback handle English, Amharic, Afaan Oromo, and unclear messages', async () => {
  assert.strictEqual(businessReplyService.detectLanguage('ሰላም እንዴት ነህ?'), 'am');
  assert.strictEqual(businessReplyService.detectLanguage('Akkam jirtu? Galatoomaa!'), 'om');
  assert.strictEqual(businessReplyService.detectLanguage('Hello, how are you?'), 'en');

  const unclearReply = await businessReplyService.generateReply({
    connectionId: TEST_CONN_ID,
    chatId: '999',
    text: '???',
    settings: { businessAutoReply: { ownerName: 'Shelema' } },
  });
  assert.ok(unclearReply.replyText.toLowerCase().includes('help'));
});

test('POST /telegram-webhook processes business_message safely without logging private message content', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const capturedLogs = [];
  const origLog = console.log;
  console.log = (...args) => {
    capturedLogs.push(args.join(' '));
  };

  try {
    const secretPrivateText = 'SUPER_SECRET_PRIVATE_CUSTOMER_TEXT_12345';
    const res = await fetch(`http://localhost:${port}/telegram-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        update_id: 900001,
        business_message: {
          message_id: 901,
          business_connection_id: 'bc_test_webhook_only',
          from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'PrivateUser' },
          chat: { id: TEST_CUSTOMER_ID, type: 'private' },
          date: Math.floor(Date.now() / 1000),
          text: secretPrivateText,
        },
      }),
    });

    assert.strictEqual(res.status, 200);
    const combinedLogs = capturedLogs.join('\n');
    assert.strictEqual(
      combinedLogs.includes(secretPrivateText),
      false,
      'Webhook logs must NEVER expose private message text'
    );
  } finally {
    console.log = origLog;
    server.close();
  }
});

test('Default reply delay is 60 seconds (1 minute) when owner is recently active, and cancels if owner replies in time', async () => {
  assert.strictEqual(config.telegram.business.replyDelaySeconds, 60);

  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: true,
  });

  const settings = await SystemSetting.getGlobalSettings();
  settings.businessAutoReply.replyDelaySeconds = 0.6; // 600ms test window
  await settings.save();

  // Simulate that the owner recently replied in this chat (active conversation)
  await handleBusinessMessageUpdate(
    createMockBusinessCtx({
      update_id: 69,
      business_message: {
        message_id: 700,
        business_connection_id: TEST_CONN_ID,
        from: { id: TEST_OWNER_ID, is_bot: false, first_name: 'Shelema' },
        chat: { id: TEST_CUSTOMER_ID, type: 'private' },
        date: Math.floor(Date.now() / 1000),
        text: 'Hi Abebe, one sec',
      },
    })
  );

  let generatedPromptText = '';
  businessReplyService.generateReply = async ({ text }) => {
    generatedPromptText = text;
    return {
      replyText: 'Delayed auto-reply after grace window.',
      language: 'en',
      provider: 'mock_ai',
    };
  };

  // Customer sends two messages before the delay expires
  const ctx1 = createMockBusinessCtx({
    update_id: 70,
    business_message: {
      message_id: 701,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Hello Shelema',
    },
  });
  await handleBusinessMessageUpdate(ctx1);
  assert.strictEqual(ctx1.sentMessages.length, 0, 'Must NOT reply immediately while owner was recently active');

  const ctx2 = createMockBusinessCtx({
    update_id: 71,
    business_message: {
      message_id: 702,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Are you available?',
    },
  });
  await handleBusinessMessageUpdate(ctx2);
  assert.strictEqual(ctx2.sentMessages.length, 0, 'Must still wait for delay window');

  // Wait past 600ms grace period + MongoDB Atlas roundtrips -> should send ONE combined reply
  const deadline = Date.now() + 6000;
  while (ctx2.sentMessages.length === 0 && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.strictEqual(ctx2.sentMessages.length, 1, 'Must send one auto-reply after delay when owner did not reply');
  assert.ok(generatedPromptText.includes('Hello Shelema'));
  assert.ok(generatedPromptText.includes('Are you available?'));
  assert.strictEqual(ctx2.sentMessages[0].extra.reply_parameters?.message_id, 702);
});

test('Auto mode replies immediately without delay when owner is offline (no recent owner reply)', async () => {
  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: true,
  });

  const settings = await SystemSetting.getGlobalSettings();
  settings.businessAutoReply.ownerPresence = 'auto';
  settings.businessAutoReply.replyDelaySeconds = 60;
  await settings.save();

  businessReplyService.generateReply = async ({ text }) => ({
    replyText: `Immediate offline reply to: ${text}`,
    language: 'en',
    provider: 'mock_ai',
  });

  const ctx = createMockBusinessCtx({
    update_id: 75,
    business_message: {
      message_id: 751,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Are you online?',
    },
  });
  await handleBusinessMessageUpdate(ctx);
  assert.strictEqual(ctx.sentMessages.length, 1, 'Must reply immediately with zero delay when owner is offline');
  assert.ok(ctx.sentMessages[0].text.includes('Immediate offline reply'));
});

test('Cancels pending delayed auto-reply when business owner replies manually before 1 minute', async () => {
  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: true,
  });

  const settings = await SystemSetting.getGlobalSettings();
  settings.businessAutoReply.replyDelaySeconds = 0.8; // 800ms test window
  await settings.save();

  // Owner recently replied so grace window is active
  await handleBusinessMessageUpdate(
    createMockBusinessCtx({
      update_id: 79,
      business_message: {
        message_id: 800,
        business_connection_id: TEST_CONN_ID,
        from: { id: TEST_OWNER_ID, is_bot: false, first_name: 'Shelema' },
        chat: { id: TEST_CUSTOMER_ID, type: 'private' },
        date: Math.floor(Date.now() / 1000),
        text: 'Hey',
      },
    })
  );

  businessReplyService.generateReply = async () => ({
    replyText: 'Should NOT be sent because owner replied!',
    language: 'en',
    provider: 'mock_ai',
  });

  // 1. Customer sends message
  const ctxCustomer = createMockBusinessCtx({
    update_id: 80,
    business_message: {
      message_id: 801,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Can we talk?',
    },
  });
  await handleBusinessMessageUpdate(ctxCustomer);
  assert.strictEqual(ctxCustomer.sentMessages.length, 0);

  // 2. Owner replies manually within 50ms (before the delay window finishes)
  await new Promise((resolve) => setTimeout(resolve, 50));
  const ctxOwnerReply = createMockBusinessCtx({
    update_id: 81,
    business_message: {
      message_id: 802,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_OWNER_ID, is_bot: false, first_name: 'Shelema' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'Yes, I am here now!',
    },
  });
  await handleBusinessMessageUpdate(ctxOwnerReply);

  // 3. Wait well past the 800ms delay window -> bot MUST stay silent
  await new Promise((resolve) => setTimeout(resolve, 1100));
  assert.strictEqual(
    ctxCustomer.sentMessages.length,
    0,
    'Auto-reply must be cancelled if owner replied before the grace window ended'
  );

  const log = await BusinessMessageLog.findOne({
    businessConnectionId: TEST_CONN_ID,
    telegramMessageId: 801,
  });
  assert.strictEqual(log.status, 'cancelled_owner_replied');
});

test('/online pauses auto-replies and /offline replies immediately in sender language even with 60s delay', async () => {
  await BusinessConnection.create({
    connectionId: TEST_CONN_ID,
    ownerTelegramId: String(TEST_OWNER_ID),
    isEnabled: true,
    canReply: true,
  });

  const settings = await SystemSetting.getGlobalSettings();
  settings.businessAutoReply.replyDelaySeconds = 60;
  await settings.save();

  businessReplyService.generateReply = async ({ text, languageHint }) => ({
    replyText: languageHint === 'am' ? 'ሰላም! እንዴት ልረዳዎት?' : `Answer to: ${text}`,
    language: languageHint || 'en',
    provider: 'mock_ai',
  });

  // 1. Set owner status to ONLINE -> must NOT reply
  let cmdOut = '';
  await presenceCommandHandler(
    {
      from: { id: TEST_OWNER_ID, username: 'shelemaagari' },
      message: { text: '/online' },
      replyWithMarkdown: async (t) => {
        cmdOut = t;
      },
      reply: async (t) => {
        cmdOut = t;
      },
    },
    'online'
  );
  assert.ok(cmdOut.includes('ONLINE'));

  const ctxWhileOnline = createMockBusinessCtx({
    update_id: 90,
    business_message: {
      message_id: 901,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe', language_code: 'am' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'ሰላም ነህ?',
    },
  });
  await handleBusinessMessageUpdate(ctxWhileOnline);
  assert.strictEqual(ctxWhileOnline.sentMessages.length, 0, 'Must NOT reply when ownerPresence is online');

  // 2. Set owner status to OFFLINE -> must reply immediately in sender language without 60s delay
  await presenceCommandHandler(
    {
      from: { id: TEST_OWNER_ID, username: 'shelemaagari' },
      message: { text: '/offline' },
      replyWithMarkdown: async (t) => {
        cmdOut = t;
      },
      reply: async (t) => {
        cmdOut = t;
      },
    },
    'offline'
  );
  assert.ok(cmdOut.includes('OFFLINE'));

  const ctxWhileOffline = createMockBusinessCtx({
    update_id: 91,
    business_message: {
      message_id: 902,
      business_connection_id: TEST_CONN_ID,
      from: { id: TEST_CUSTOMER_ID, is_bot: false, first_name: 'Abebe', language_code: 'am' },
      chat: { id: TEST_CUSTOMER_ID, type: 'private' },
      date: Math.floor(Date.now() / 1000),
      text: 'ሰላም ነህ?',
    },
  });
  await handleBusinessMessageUpdate(ctxWhileOffline);
  assert.strictEqual(ctxWhileOffline.sentMessages.length, 1, 'Must reply immediately when ownerPresence is offline');
  assert.ok(ctxWhileOffline.sentMessages[0].text.includes('ሰላም'));
});

test('geminiResilient sanitizes chat history and fails over past 503/404 models with cooldown', async () => {
  const {
    sanitizeChatHistory,
    runWithModelFallback,
    __resetModelCooldownsForTest,
  } = require('../src/utils/geminiResilient');

  __resetModelCooldownsForTest();

  // 1. History starting with assistant/model or having consecutive user messages is normalized cleanly
  const sanitized = sanitizeChatHistory([
    { role: 'assistant', content: 'stray leading assistant message' },
    { role: 'user', content: 'Hello' },
    { role: 'user', content: 'Follow up' },
    { role: 'assistant', content: 'Hi there!' },
    { role: 'user', content: 'dangling user message' },
  ]);
  assert.strictEqual(sanitized.length, 2);
  assert.strictEqual(sanitized[0].role, 'user');
  assert.ok(sanitized[0].parts[0].text.includes('Hello'));
  assert.ok(sanitized[0].parts[0].text.includes('Follow up'));
  assert.strictEqual(sanitized[1].role, 'model');

  // 2. Failing 503 model triggers immediate fallback and cooldown on subsequent call
  const attempts = [];
  const res1 = await runWithModelFallback(
    ['gemini-3.5-flash', 'gemini-3.5-flash-lite'],
    async (model) => {
      attempts.push(model);
      if (model === 'gemini-3.5-flash') {
        throw new Error('503 Service Unavailable');
      }
      return 'OK from lite';
    },
    { timeoutMs: 2000, label: 'Test' }
  );
  assert.strictEqual(res1.result, 'OK from lite');
  assert.strictEqual(res1.modelUsed, 'gemini-3.5-flash-lite');
  assert.deepStrictEqual(attempts, ['gemini-3.5-flash', 'gemini-3.5-flash-lite']);

  // Second call skips the cooled-down 503 model immediately
  const attempts2 = [];
  const res2 = await runWithModelFallback(
    ['gemini-3.5-flash', 'gemini-3.5-flash-lite'],
    async (model) => {
      attempts2.push(model);
      return 'Fast hit';
    },
    { timeoutMs: 2000, label: 'Test' }
  );
  assert.strictEqual(res2.result, 'Fast hit');
  assert.deepStrictEqual(attempts2, ['gemini-3.5-flash-lite']);

  __resetModelCooldownsForTest();
});
