const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Form = require('../src/models/Form');
const { formsHandler, formCallbackHandler } = require('../src/bot/handlers/form.handler');
const { channelsHandler } = require('../src/bot/handlers/social.handler');
const { contactHandler } = require('../src/bot/handlers/messaging.handler');
const { languageCommandHandler, languageCallbackHandler } = require('../src/bot/handlers/language.handler');
const { aiCommandHandler, aiTextHandler, aiCancelHandler } = require('../src/bot/handlers/ai.handler');
const footballService = require('../src/services/footballService');

before(async () => {
  await connectDB();
});

after(async () => {
  if (mongoose.connection && mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
});

// Helper to create mock Telegraf context
const createMockContext = (options = {}) => {
  let repliedText = '';
  let editedText = '';
  let answeredToast = '';

  const ctx = {
    from: options.from || { id: 12345678, username: 'testuser', first_name: 'Test' },
    chat: { id: 12345678 },
    message: options.message || null,
    callbackQuery: options.callbackQuery || null,
    session: options.session || {},
    user: options.user || null,
    reply: async (text) => {
      repliedText = text;
      return { message_id: 111 };
    },
    replyWithMarkdown: async (text, keyboard) => {
      repliedText = text;
      return { message_id: 111 };
    },
    editMessageText: async (text, keyboard) => {
      editedText = text;
      return { message_id: 111 };
    },
    answerCbQuery: async (toast) => {
      answeredToast = toast || 'OK';
    },
    sendChatAction: async () => {},
    telegram: {
      deleteMessage: async () => {},
    },
    getRepliedText: () => repliedText,
    getEditedText: () => editedText,
    getAnsweredToast: () => answeredToast,
  };

  return ctx;
};

test('/forms queries MongoDB for active forms and renders interactive keyboard', async () => {
  // Create a test active form in MongoDB
  const testForm = await Form.create({
    title: 'Student Technology Survey 2026',
    description: 'Collecting student feedback on campus computing resources.',
    isActive: true,
    fields: [
      { name: 'department', label: 'Your Department', type: 'text', required: true },
      { name: 'laptop_os', label: 'Primary Laptop OS', type: 'text', required: true },
    ],
  });

  try {
    const ctx = createMockContext();
    await formsHandler(ctx);

    const text = ctx.getRepliedText() || ctx.getEditedText();
    assert.ok(text.includes('Dynamic Form Center'), 'Must render form center header');
    assert.ok(text.includes('Select an active form below'), 'Must render instruction prompt');

    // Test viewing form details via callback
    const ctxView = createMockContext({
      callbackQuery: { data: `form_view_${testForm._id}` },
    });
    await formCallbackHandler(ctxView);
    const viewText = ctxView.getRepliedText() || ctxView.getEditedText();
    assert.ok(viewText.includes('Student Technology Survey 2026'));
    assert.ok(viewText.includes('Your Department'));

    // Test initiating form fill
    const ctxFill = createMockContext({
      callbackQuery: { data: `form_fill_${testForm._id}` },
    });
    await formCallbackHandler(ctxFill);
    assert.strictEqual(ctxFill.session.step, 'filling_form');
    assert.strictEqual(ctxFill.session.formState.currentIndex, 0);
  } finally {
    await Form.deleteMany({ _id: testForm._id });
  }
});

test('/channels returns structured official channels, social links, and code repositories', async () => {
  const ctx = createMockContext({
    message: { text: '/channels' },
  });

  await channelsHandler(ctx);

  const text = ctx.getRepliedText() || ctx.getEditedText();
  assert.ok(text.includes('OFFICIAL PROJECT CHANNELS & REPOSITORIES'));
  assert.ok(text.includes('ijoolleeortodoksii'));
  assert.ok(text.includes('github.com/Shelema-bot'));
  assert.ok(text.includes('shelema-smart-bot'));
  assert.ok(text.includes('shelema-bot.github.io/portfolio'));
});

test('/contact queries admin profile from database and displays support routing', async () => {
  // Ensure an admin user exists
  let admin = await User.findOne({ role: 'admin' });
  let createdAdmin = false;
  if (!admin) {
    admin = await User.create({
      telegramId: '999888777',
      username: 'shelemaagari',
      firstName: 'Shelema',
      lastName: 'Agari',
      email: 'shelemaagari@gmail.com',
      role: 'admin',
    });
    createdAdmin = true;
  }

  try {
    const ctx = createMockContext({
      message: { text: '/contact' },
    });

    await contactHandler(ctx);

    const text = ctx.getRepliedText() || ctx.getEditedText();
    assert.ok(text.includes('ADMINISTRATOR CONTACT & SUPPORT ROUTING'));
    assert.ok(text.includes('Lead Administrator'));
    assert.ok(text.includes('shelemaagari@gmail.com') || text.includes('shelema'));
    assert.ok(text.includes('Support Routing Options'));
  } finally {
    if (createdAdmin && admin) {
      await User.deleteMany({ _id: admin._id });
    }
  }
});

test('/language renders English & Afaan Oromoo toggle and persists preference to MongoDB', async () => {
  const testTelegramId = '9876543210';
  await User.deleteMany({ telegramId: testTelegramId });

  // Create initial user with English
  let user = await User.create({
    telegramId: testTelegramId,
    username: 'langtester',
    firstName: 'Language',
    language: 'en',
  });

  try {
    // 1. Render Language Command Menu
    const ctx = createMockContext({
      from: { id: Number(testTelegramId), username: 'langtester' },
      user,
    });
    await languageCommandHandler(ctx);
    const text = ctx.getRepliedText() || ctx.getEditedText();
    assert.ok(text.includes('LANGUAGE LOCALIZATION SETTINGS'));
    assert.ok(text.includes('Current Active Language'));

    // 2. Switch language to Afaan Oromoo (om)
    const ctxSwitchOm = createMockContext({
      from: { id: Number(testTelegramId), username: 'langtester' },
      callbackQuery: { data: 'lang_om' },
      user,
    });
    await languageCallbackHandler(ctxSwitchOm);

    // Verify persisted directly in MongoDB Atlas
    const updatedUserOm = await User.findOne({ telegramId: testTelegramId });
    assert.strictEqual(updatedUserOm.language, 'om', 'MongoDB profile language must be persisted to om');
    assert.ok(ctxSwitchOm.getAnsweredToast().includes('Afaan Oromoo'));

    // 3. Switch back to English (en)
    const ctxSwitchEn = createMockContext({
      from: { id: Number(testTelegramId), username: 'langtester' },
      callbackQuery: { data: 'lang_en' },
      user: updatedUserOm,
    });
    await languageCallbackHandler(ctxSwitchEn);

    const updatedUserEn = await User.findOne({ telegramId: testTelegramId });
    assert.strictEqual(updatedUserEn.language, 'en', 'MongoDB profile language must be persisted to en');
    assert.ok(ctxSwitchEn.getAnsweredToast().includes('English'));
  } finally {
    await User.deleteMany({ telegramId: testTelegramId });
  }
});

test('/ai command handles prompt mode, interactive session, and cancel', async () => {
  // 1. Direct query mode (/ai what is binary search?)
  const ctxDirect = createMockContext({
    message: { text: '/ai What is binary search algorithm?' },
    user: { language: 'en' },
  });
  await aiCommandHandler(ctxDirect);
  const directText = ctxDirect.getRepliedText();
  assert.ok(directText.includes('AI Assistant Response:'), 'Must return AI response card');

  // 2. Interactive prompt mode (/ai without args)
  const ctxInteractive = createMockContext({
    message: { text: '/ai' },
  });
  await aiCommandHandler(ctxInteractive);
  assert.strictEqual(ctxInteractive.session.step, 'awaiting_ai_query');
  const promptText = ctxInteractive.getRepliedText() || ctxInteractive.getEditedText();
  assert.ok(promptText.includes('Shelema AI Assistant & Tutor'));

  // 3. Text follow-up answering
  const ctxText = createMockContext({
    message: { text: 'Explain time complexity of bubble sort' },
    session: { step: 'awaiting_ai_query' },
  });
  await aiTextHandler(ctxText);
  const answerText = ctxText.getRepliedText();
  assert.ok(answerText.includes('AI Assistant Response:'));

  // 4. Cancel AI session
  const ctxCancel = createMockContext({
    session: { step: 'awaiting_ai_query' },
    callbackQuery: { data: 'ai_cancel' },
  });
  await aiCancelHandler(ctxCancel);
  assert.strictEqual(ctxCancel.session.step, undefined);
  const cancelText = ctxCancel.getRepliedText() || ctxCancel.getEditedText();
  assert.ok(cancelText.includes('AI Assistant session closed'));
});

test('Football Center formats match times in USA Eastern Time (ET)', async () => {
  const matchesResult = await footballService.getMatches('epl');
  assert.ok(Array.isArray(matchesResult.matches));
  assert.ok(matchesResult.matches.length > 0);

  const sampleMatch = matchesResult.matches[0];
  assert.ok(sampleMatch.matchTime.includes('ET'), 'Match time must display USA Eastern Time (ET)');
  assert.ok(sampleMatch.matchTime.includes('EAT'), 'Match time must display secondary Addis Ababa count (EAT)');
});
