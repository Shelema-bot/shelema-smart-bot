const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Form = require('../src/models/Form');
const { formsHandler, formCallbackHandler } = require('../src/bot/handlers/form.handler');
const { channelsHandler } = require('../src/bot/handlers/social.handler');
const { contactHandler, supportCommandHandler } = require('../src/bot/handlers/messaging.handler');
const { languageCommandHandler, languageCallbackHandler } = require('../src/bot/handlers/language.handler');
const { aiCommandHandler, aiTextHandler, aiCancelHandler } = require('../src/bot/handlers/ai.handler');
const {
  adminPanelHandler,
  adminActionHandler,
  statsCommandHandler,
  setRoleCommandHandler,
  adminStudentsHandler,
  addUserCommandHandler,
} = require('../src/bot/handlers/admin.handler');
const {
  formatDateET,
  getNowETString,
} = require('../src/utils/timeLogger');
const {
  menuHandler,
  startHandler,
  registerHandler,
  loginHandler,
  logoutHandler,
  startEmailPasswordLogin,
  handleLoginEmailInput,
  handleLoginPasswordInput,
} = require('../src/bot/handlers/core.handler');
const {
  settingsHandler,
  settingsCallbackHandler,
  settingsTextHandler,
} = require('../src/bot/handlers/settings.handler');
const {
  educationHandler,
  courseUnitsHandler,
  unitDetailHandler,
  educationCallbackHandler,
} = require('../src/bot/handlers/education.handler');
const Course = require('../src/models/education/Course');
const authGateMiddleware = require('../src/bot/middlewares/authGate.middleware');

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
  let repliedKeyboard = null;
  let editedKeyboard = null;

  const ctx = {
    from: options.from || { id: 12345678, username: 'testuser', first_name: 'Test' },
    chat: { id: 12345678 },
    message: options.message || null,
    callbackQuery: options.callbackQuery || null,
    session: Object.assign({ isAuthenticated: true }, options.session || {}),
    user: options.user || null,
    reply: async (text, keyboard) => {
      repliedText = text;
      repliedKeyboard = keyboard;
      return { message_id: 111 };
    },
    replyWithMarkdown: async (text, keyboard) => {
      repliedText = text;
      repliedKeyboard = keyboard;
      return { message_id: 111 };
    },
    editMessageText: async (text, keyboard) => {
      editedText = text;
      editedKeyboard = keyboard;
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
    getRepliedKeyboard: () => repliedKeyboard,
    getEditedKeyboard: () => editedKeyboard,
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

test('Strict Admin-Only /channels Lockdown blocks non-admins and allows administrators', async () => {
  // 1. Non-admin attempting to access /channels is blocked with required warning
  const ctxNonAdmin = createMockContext({
    from: { id: 77711122, username: 'regular_student' },
    user: { role: 'user', isAdmin: false },
    message: { text: '/channels' },
  });

  await channelsHandler(ctxNonAdmin);

  const blockedText = ctxNonAdmin.getRepliedText() || ctxNonAdmin.getEditedText();
  assert.strictEqual(
    blockedText,
    '⚠️ Access restricted. This command is restricted to administrators only.',
    'Non-admin must receive exact restriction message'
  );

  // 2. Administrator successfully accesses /channels
  const ctxAdmin = createMockContext({
    from: { id: 8324873349, username: 'shelemaagari' },
    user: { role: 'admin', isAdmin: true },
    message: { text: '/channels' },
  });

  await channelsHandler(ctxAdmin);

  const adminText = ctxAdmin.getRepliedText() || ctxAdmin.getEditedText();
  assert.ok(adminText.includes('OFFICIAL PROJECT CHANNELS & REPOSITORIES'));
  assert.ok(adminText.includes('ijoolleeortodoksii'));
  assert.ok(adminText.includes('github.com/Shelema-bot'));
  assert.ok(adminText.includes('shelema-smart-bot'));
  assert.ok(adminText.includes('shelema-bot.github.io/portfolio'));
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

test('/ask and direct messages route to AI and process questions correctly', async () => {
  // 1. Test /ask command extracts query directly
  const ctxAsk = createMockContext({
    message: { text: '/ask What is an algorithm?' },
    user: { language: 'en' },
  });
  await aiCommandHandler(ctxAsk);
  const askText = ctxAsk.getRepliedText();
  assert.ok(askText.includes('AI Assistant Response:'), 'Must return AI response for /ask');

  // 2. Test direct message in 1-on-1 private chat (unsolicited conversational text without command)
  const ctxDm = createMockContext({
    chat: { id: 12345678, type: 'private' },
    message: { text: 'How does quicksort divide and conquer?' },
    user: { language: 'en' },
  });
  await aiTextHandler(ctxDm);
  const dmResponse = ctxDm.getRepliedText();
  assert.ok(dmResponse.includes('AI Assistant Response:'), 'Must answer direct message queries with AI');
  assert.strictEqual(ctxDm.session.step, 'awaiting_ai_query', 'Should keep session in AI follow-up state');
});

test('/dm and /directmessage commands trigger support messaging', async () => {
  const ctxDmSupport = createMockContext({
    message: { text: '/dm I need assistance with course materials' },
    user: { _id: new mongoose.Types.ObjectId(), fullName: 'Test Student', telegramId: '12345678' },
  });
  await supportCommandHandler(ctxDmSupport);
  const supportText = ctxDmSupport.getRepliedText();
  assert.ok(supportText.includes('Support Inquiry Dispatched!') || supportText.includes('Direct Administrator Support Desk'));
});

test('Admin acts as both Administrator and Student with interactive Admin Panel', async () => {
  const adminUser = {
    _id: new mongoose.Types.ObjectId(),
    telegramId: '8324873349',
    username: 'shelemaagari',
    fullName: 'Shelema Agari',
    role: 'admin',
    isAdmin: true,
    language: 'en',
  };

  const studentUser = {
    _id: new mongoose.Types.ObjectId(),
    telegramId: '123456789',
    username: 'regular_student',
    fullName: 'Regular Student',
    role: 'user',
    isAdmin: false,
    language: 'en',
  };

  // 1. Admin access to Admin Panel
  const ctxAdmin = createMockContext({
    user: adminUser,
    from: { id: 8324873349, username: 'shelemaagari' },
  });
  await adminPanelHandler(ctxAdmin);
  const adminPanelText = ctxAdmin.getRepliedText() || ctxAdmin.getEditedText();
  assert.ok(adminPanelText.includes('Administrator Control Panel'), 'Must render control panel header');
  assert.ok(adminPanelText.includes('DUAL ACCESS'), 'Must display dual role');
  assert.ok(adminPanelText.includes('Student'), 'Must acknowledge student persona');

  // 2. Regular user blocked from Admin Panel
  const ctxStudent = createMockContext({
    user: studentUser,
    from: { id: 123456789, username: 'regular_student' },
  });
  await adminPanelHandler(ctxStudent);
  const studentBlockedText = ctxStudent.getRepliedText() || ctxStudent.getEditedText();
  assert.ok(studentBlockedText.includes('Access Restricted'), 'Regular user must be blocked');

  // 3. Admin Main Menu displays both Admin Panel and Student Center
  const ctxMenuAdmin = createMockContext({
    user: adminUser,
    from: { id: 8324873349, username: 'shelemaagari' },
  });
  await menuHandler(ctxMenuAdmin);
  const menuText = ctxMenuAdmin.getRepliedText() || ctxMenuAdmin.getEditedText();
  assert.ok(menuText.includes('ADMIN & STUDENT'), 'Menu must show dual status');

  // 4. Admin Start Command displays dual persona
  const ctxStartAdmin = createMockContext({
    user: adminUser,
    from: { id: 8324873349, username: 'shelemaagari' },
  });
  await startHandler(ctxStartAdmin);
  const startText = ctxStartAdmin.getRepliedText() || ctxStartAdmin.getEditedText();
  assert.ok(startText.includes('Dual Role Active'), 'Start must announce dual role');

  // 5. Admin can switch to student education mode via admin callback
  const ctxSwitch = createMockContext({
    user: adminUser,
    from: { id: 8324873349, username: 'shelemaagari' },
    callbackQuery: { data: 'admin_switch_student' },
  });
  await adminActionHandler(ctxSwitch);
  const switchText = ctxSwitch.getRepliedText() || ctxSwitch.getEditedText();
  assert.ok(switchText.includes('Education Center'), 'Must switch to education center');

  // 6. Admin can view students directory
  const ctxStudents = createMockContext({
    user: adminUser,
    from: { id: 8324873349, username: 'shelemaagari' },
    callbackQuery: { data: 'admin_students' },
  });
  await adminActionHandler(ctxStudents);
  const studentsText = ctxStudents.getRepliedText() || ctxStudents.getEditedText();
  assert.ok(studentsText.includes('Student & Subscriber Directory') || studentsText.includes('Directory'), 'Must show student directory');

  // 7. Admin can view support inbox
  const ctxSupportInbox = createMockContext({
    user: adminUser,
    from: { id: 8324873349, username: 'shelemaagari' },
    callbackQuery: { data: 'admin_support' },
  });
  await adminActionHandler(ctxSupportInbox);
  const supportInboxText = ctxSupportInbox.getRepliedText() || ctxSupportInbox.getEditedText();
  assert.ok(supportInboxText.includes('Support Desk — Admin Inbox'), 'Must show support inbox');
});

test('Every person after start must login or register before accessing bot features', async () => {
  const testStudentTelegramId = '8877665544';
  await User.deleteMany({ telegramId: testStudentTelegramId });

  try {
    // 1. Unauthenticated user runs /start -> sees Login & Register Gate
    const ctxStart = createMockContext({
      from: { id: Number(testStudentTelegramId), username: 'newstudent', first_name: 'New' },
      session: { isAuthenticated: false },
      user: null,
      message: { text: '/start' },
    });
    await startHandler(ctxStart);
    const gateText = ctxStart.getRepliedText() || ctxStart.getEditedText();
    assert.ok(gateText.includes('Access Required'), 'Must render Login & Register Gate on /start');
    assert.ok(gateText.includes('Log In'), 'Must prompt to Log In');
    assert.ok(gateText.includes('Register Account'), 'Must prompt to Register');

    // 2. Unauthenticated user tries to access protected command /menu via authGateMiddleware
    let nextCalled = false;
    const ctxProtected = createMockContext({
      from: { id: Number(testStudentTelegramId), username: 'newstudent' },
      session: { isAuthenticated: false },
      user: null,
      message: { text: '/menu' },
    });
    await authGateMiddleware(ctxProtected, async () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, false, 'authGateMiddleware must block unauthenticated access to /menu');
    const blockedText = ctxProtected.getRepliedText() || ctxProtected.getEditedText();
    assert.ok(blockedText.includes('Access Restricted: Authentication Required'), 'Must show authentication required alert');

    // 2.5 Admin runs /admin -> authGateMiddleware immediately permits without challenge
    let adminNextCalled = false;
    const ctxAdminGate = createMockContext({
      from: { id: 8324873349, username: 'shelemaagari' },
      session: { isAuthenticated: false },
      user: { role: 'admin', isAdmin: true },
      message: { text: '/admin' },
    });
    await authGateMiddleware(ctxAdminGate, async () => {
      adminNextCalled = true;
    });
    assert.strictEqual(adminNextCalled, true, 'authGateMiddleware must always allow admins to access /admin');

    // 3. User registers account via /register
    const ctxRegister = createMockContext({
      from: { id: Number(testStudentTelegramId), username: 'newstudent', first_name: 'New', last_name: 'Student' },
      session: { isAuthenticated: false },
      user: null,
      message: { text: '/register' },
    });
    await registerHandler(ctxRegister);
    assert.strictEqual(ctxRegister.session.isAuthenticated, true, 'Registration must authenticate session');
    const registerText = ctxRegister.getRepliedText() || ctxRegister.getEditedText();
    assert.ok(registerText.includes('Registration Confirmed') || registerText.includes('Registration Completed') || registerText.includes('Account Verified'), 'Must confirm registration');

    // Verify user is persisted in MongoDB
    const savedUser = await User.findOne({ telegramId: testStudentTelegramId });
    assert.ok(savedUser, 'User must be created in MongoDB');

    // 4. User logs out via /logout -> session is locked
    const ctxLogout = createMockContext({
      from: { id: Number(testStudentTelegramId), username: 'newstudent' },
      session: { isAuthenticated: true },
      user: savedUser,
      message: { text: '/logout' },
    });
    await logoutHandler(ctxLogout);
    assert.strictEqual(ctxLogout.session.isAuthenticated, false, 'Logout must clear session authentication');
    const logoutText = ctxLogout.getRepliedText() || ctxLogout.getEditedText();
    assert.ok(logoutText.includes('Session Logged Out'), 'Must display session logged out message');

    // 5. User logs back in via /login -> asks for email and password
    savedUser.setPassword('studentpass123');
    savedUser.email = 'newstudent@shelema.edu';
    await savedUser.save();

    const ctxLogin = createMockContext({
      from: { id: Number(testStudentTelegramId), username: 'newstudent' },
      session: { isAuthenticated: false },
      user: null,
      message: { text: '/login' },
    });
    await loginHandler(ctxLogin);
    assert.strictEqual(ctxLogin.session.step, 'awaiting_login_email', 'Unauthenticated /login must prompt for email');
    const loginPrompt = ctxLogin.getRepliedText() || ctxLogin.getEditedText();
    assert.ok(loginPrompt.includes('Account Login (Email & Password)'), 'Must prompt for email');

    // 6. User submits email -> prompts for password
    const ctxEmail = createMockContext({
      from: { id: Number(testStudentTelegramId) },
      session: ctxLogin.session,
      user: null,
      message: { text: 'newstudent@shelema.edu' },
    });
    await handleLoginEmailInput(ctxEmail);
    assert.strictEqual(ctxEmail.session.step, 'awaiting_login_password', 'Must transition to password step');

    // 7. User submits password -> confirms login and authenticates
    const ctxPass = createMockContext({
      from: { id: Number(testStudentTelegramId), first_name: 'New' },
      session: ctxEmail.session,
      user: null,
      message: { text: 'studentpass123' },
    });
    await handleLoginPasswordInput(ctxPass);
    assert.strictEqual(ctxPass.session.isAuthenticated, true, 'Login must re-authenticate session');
    const loginText = ctxPass.getRepliedText() || ctxPass.getEditedText();
    assert.ok(loginText.includes('Login Confirmed'), 'Must confirm student login');
  } finally {
    await User.deleteMany({ telegramId: testStudentTelegramId });
  }
});

test('Admin can manage customer roles via /setrole and interactive directory', async () => {
  const targetTelegramId = '9988776611';
  const adminTelegramId = '1122334455';

  try {
    await User.deleteMany({ telegramId: { $in: [targetTelegramId, adminTelegramId] } });

    const adminUser = await User.create({
      telegramId: adminTelegramId,
      username: 'superadmin',
      firstName: 'Admin',
      role: 'admin',
      isAdmin: true,
    });

    const targetUser = await User.create({
      telegramId: targetTelegramId,
      username: 'targetcustomer',
      firstName: 'Target',
      lastName: 'Customer',
      role: 'user',
      isAdmin: false,
    });

    // 1. Promote to moderator
    const ctxSetMod = createMockContext({
      from: { id: Number(adminTelegramId), username: 'superadmin' },
      user: adminUser,
      message: { text: `/setrole ${targetTelegramId} moderator` },
    });
    await setRoleCommandHandler(ctxSetMod);
    const modUser = await User.findOne({ telegramId: targetTelegramId });
    assert.strictEqual(modUser.role, 'moderator');
    assert.strictEqual(modUser.isAdmin, false);

    // 2. Promote to admin
    const ctxSetAdmin = createMockContext({
      from: { id: Number(adminTelegramId), username: 'superadmin' },
      user: adminUser,
      message: { text: `/setrole ${targetTelegramId} admin` },
    });
    await setRoleCommandHandler(ctxSetAdmin);
    const promotedUser = await User.findOne({ telegramId: targetTelegramId });
    assert.strictEqual(promotedUser.role, 'admin');
    assert.strictEqual(promotedUser.isAdmin, true);

    // 3. Demote back to user (student)
    const ctxSetUser = createMockContext({
      from: { id: Number(adminTelegramId), username: 'superadmin' },
      user: adminUser,
      message: { text: `/setrole ${targetTelegramId} user` },
    });
    await setRoleCommandHandler(ctxSetUser);
    const demotedUser = await User.findOne({ telegramId: targetTelegramId });
    assert.strictEqual(demotedUser.role, 'user');
    assert.strictEqual(demotedUser.isAdmin, false);

    // 4. View directory
    const ctxDir = createMockContext({
      from: { id: Number(adminTelegramId), username: 'superadmin' },
      user: adminUser,
    });
    await adminStudentsHandler(ctxDir);
    const dirText = ctxDir.getRepliedText() || ctxDir.getEditedText();
    assert.ok(dirText.includes('Management Directory') || dirText.includes('Directory'));
  } finally {
    await User.deleteMany({ telegramId: { $in: [targetTelegramId, adminTelegramId] } });
  }
});

test('Email & Password Login asks for email and password and authenticates user', async () => {
  const testId = '4455667788';
  const testEmail = 'studentlogin@shelema.edu';
  const testPassword = 'securepassword123';

  try {
    await User.deleteMany({ telegramId: testId });

    const user = new User({
      telegramId: testId,
      username: 'studenttest',
      firstName: 'Student',
      lastName: 'Tester',
      role: 'user',
      email: testEmail,
    });
    user.setPassword(testPassword);
    await user.save();

    // 1. User starts Email & Password login -> asks for email
    const ctxStep1 = createMockContext({
      from: { id: Number(testId), username: 'studenttest' },
      session: { isAuthenticated: false },
    });
    await startEmailPasswordLogin(ctxStep1);
    assert.strictEqual(ctxStep1.session.step, 'awaiting_login_email', 'Must set step to awaiting_login_email');
    const emailPrompt = ctxStep1.getRepliedText() || ctxStep1.getEditedText();
    assert.ok(emailPrompt.includes('Email Address'), 'Must prompt for email');

    // 2. User sends email -> asks for password
    const ctxStep2 = createMockContext({
      from: { id: Number(testId), username: 'studenttest' },
      session: { isAuthenticated: false, step: 'awaiting_login_email' },
      message: { text: testEmail },
    });
    await handleLoginEmailInput(ctxStep2);
    assert.strictEqual(ctxStep2.session.step, 'awaiting_login_password', 'Must set step to awaiting_login_password');
    assert.strictEqual(ctxStep2.session.loginEmail, testEmail, 'Must save loginEmail in session');
    const passPrompt = ctxStep2.getRepliedText() || ctxStep2.getEditedText();
    assert.ok(passPrompt.includes('Password'), 'Must prompt for password');

    // 3. User sends incorrect password -> rejected
    const ctxStep3Wrong = createMockContext({
      from: { id: Number(testId), username: 'studenttest' },
      session: { isAuthenticated: false, step: 'awaiting_login_password', loginEmail: testEmail },
      message: { text: 'wrongpassword' },
    });
    await handleLoginPasswordInput(ctxStep3Wrong);
    assert.strictEqual(ctxStep3Wrong.session.isAuthenticated, false, 'Must reject wrong password');

    // 4. User sends correct password -> authenticated!
    const ctxStep3Right = createMockContext({
      from: { id: Number(testId), username: 'studenttest' },
      session: { isAuthenticated: false, step: 'awaiting_login_password', loginEmail: testEmail },
      message: { text: testPassword },
    });
    await handleLoginPasswordInput(ctxStep3Right);
    assert.strictEqual(ctxStep3Right.session.isAuthenticated, true, 'Must authenticate session with correct password');
    const successText = ctxStep3Right.getRepliedText() || ctxStep3Right.getEditedText();
    assert.ok(successText.includes('Login Confirmed') || successText.includes('Administrator Login Confirmed'));
  } finally {
    await User.deleteMany({ telegramId: testId });
  }
});

test('Settings allows users to change password and update profile', async () => {
  const testId = '3344556677';

  try {
    await User.deleteMany({ telegramId: testId });

    const user = await User.create({
      telegramId: testId,
      username: 'settingsuser',
      firstName: 'Settings',
      lastName: 'User',
      role: 'user',
      email: 'initial@shelema.edu',
    });

    // 1. Open settings
    const ctxSettings = createMockContext({
      from: { id: Number(testId), username: 'settingsuser' },
      user,
    });
    await settingsHandler(ctxSettings);
    const settingsText = ctxSettings.getRepliedText() || ctxSettings.getEditedText();
    assert.ok(settingsText.includes('Account Settings'), 'Must display Account Settings menu');

    // 2. Change password via text step
    const ctxPass = createMockContext({
      from: { id: Number(testId), username: 'settingsuser' },
      user,
      session: { step: 'settings_awaiting_new_password' },
      message: { text: 'new_super_secret' },
    });
    await settingsTextHandler(ctxPass);
    const updatedUser = await User.findOne({ telegramId: testId });
    assert.ok(updatedUser.verifyPassword('new_super_secret'), 'Password must be updated and verifiable with pbkdf2');

    // 3. Update profile name
    const ctxName = createMockContext({
      from: { id: Number(testId), username: 'settingsuser' },
      user: updatedUser,
      session: { step: 'settings_awaiting_name' },
      message: { text: 'Abebe Bikila' },
    });
    await settingsTextHandler(ctxName);
    const userWithName = await User.findOne({ telegramId: testId });
    assert.strictEqual(userWithName.firstName, 'Abebe');
    assert.strictEqual(userWithName.lastName, 'Bikila');
  } finally {
    await User.deleteMany({ telegramId: testId });
  }
});

test('Admin can register users via /adduser with bcrypt hashing and USA Eastern Time logging', async () => {
  const adminId = '1199887766';
  const newStudentEmail = 'new_student_2026@shelema.edu';

  try {
    await User.deleteMany({
      $or: [{ telegramId: adminId }, { email: newStudentEmail }],
    });

    const admin = await User.create({
      telegramId: adminId,
      username: 'rootadmin',
      role: 'admin',
      isAdmin: true,
      email: 'rootadmin@shelema.edu',
    });

    // 1. Non-admin cannot run /adduser
    const ctxUnauthorized = createMockContext({
      from: { id: 99991111, username: 'stranger' },
      user: { role: 'user', isAdmin: false },
      message: { text: `/adduser ${newStudentEmail} pass123 user` },
    });
    await addUserCommandHandler(ctxUnauthorized);
    const unauthReply = ctxUnauthorized.getRepliedText();
    assert.ok(unauthReply.includes('Access Restricted'), 'Non-admin must be blocked from /adduser');

    // 2. Admin registers user via /adduser
    const ctxAddUser = createMockContext({
      from: { id: Number(adminId), username: 'rootadmin' },
      user: admin,
      message: { text: `/adduser ${newStudentEmail} StrongPassword2026! user Abebe Bikila` },
    });
    await addUserCommandHandler(ctxAddUser);
    const successReply = ctxAddUser.getRepliedText();
    assert.ok(successReply.includes('Registered Successfully'), 'Must confirm user registration');
    assert.ok(successReply.includes('Timestamp (ET)'), 'Must include USA Eastern Time timestamp');

    // 3. Verify user in MongoDB has bcrypt hash
    const createdUser = await User.findOne({ email: newStudentEmail });
    assert.ok(createdUser, 'User must exist in MongoDB');
    assert.strictEqual(createdUser.role, 'user');
    assert.strictEqual(createdUser.firstName, 'Abebe');
    assert.strictEqual(createdUser.lastName, 'Bikila');
    assert.ok(
      createdUser.passwordHash.startsWith('$2a$') || createdUser.passwordHash.startsWith('$2b$'),
      'Password must be hashed with bcrypt ($2a$ or $2b$)'
    );

    // 4. Verify user can log in with bcrypt password
    const isCorrect = await createdUser.verifyPassword('StrongPassword2026!');
    assert.strictEqual(isCorrect, true, 'bcrypt must successfully verify the user password');

    const isWrong = await createdUser.verifyPassword('WrongPassword');
    assert.strictEqual(isWrong, false, 'bcrypt must reject incorrect password');

    // 5. Test USA Eastern Time logging utility
    const etTimeStr = formatDateET(new Date());
    assert.ok(
      etTimeStr.includes('EDT') || etTimeStr.includes('EST') || etTimeStr.includes('AM') || etTimeStr.includes('PM'),
      'ET timestamp must be valid USA Eastern Time string'
    );
  } finally {
    await User.deleteMany({
      $or: [{ telegramId: adminId }, { email: newStudentEmail }],
    });
  }
});

test('Mandatory /start gate, conversational login, MongoDB Session lifecycle, and /logout flow', async () => {
  const testTelegramId = '9911223344';
  const testEmail = 'authed_user_2026@shelema.edu';
  const rawPassword = 'SecureStudentPass2026!';

  try {
    await User.deleteMany({ $or: [{ telegramId: testTelegramId }, { email: testEmail }] });
    await Session.deleteMany({ telegramId: testTelegramId });

    // 1. Create registered user in MongoDB with bcrypt password
    const userDoc = new User({
      telegramId: testTelegramId,
      username: 'authed_user',
      firstName: 'Student',
      lastName: 'Tester',
      email: testEmail,
      role: 'user',
    });
    userDoc.setPassword(rawPassword);
    await userDoc.save();

    // 2. Unauthenticated user runs /start -> intercepted and challenged
    const ctxStart = createMockContext({
      from: { id: Number(testTelegramId), username: 'authed_user', first_name: 'Student' },
      user: null,
      session: { isAuthenticated: false },
      message: { text: '/start' },
    });
    await startHandler(ctxStart);

    assert.strictEqual(ctxStart.session.step, 'awaiting_login_email', 'Unauthenticated /start must set step to awaiting_login_email');
    const startReply = ctxStart.getRepliedText();
    assert.ok(startReply.includes('Access Required (Mandatory Authentication)'), 'Must render access challenge');
    assert.ok(startReply.includes('System Time (ET)'), 'Must display USA Eastern Time');

    // 3. User submits Email -> moves to awaiting_login_password
    const ctxEmail = createMockContext({
      from: { id: Number(testTelegramId) },
      session: { step: 'awaiting_login_email' },
      message: { text: testEmail },
    });
    await handleLoginEmailInput(ctxEmail);
    assert.strictEqual(ctxEmail.session.step, 'awaiting_login_password', 'Must transition to password step');
    assert.strictEqual(ctxEmail.session.loginEmail, testEmail, 'Must preserve email in session');

    // 4. User submits wrong password -> rejected
    const ctxBadPass = createMockContext({
      from: { id: Number(testTelegramId) },
      session: { step: 'awaiting_login_password', loginEmail: testEmail },
      message: { text: 'WrongPassword123' },
    });
    await handleLoginPasswordInput(ctxBadPass);
    assert.ok(ctxBadPass.getRepliedText().includes('Incorrect Password'), 'Wrong password must be rejected');

    // 5. User submits correct password -> authenticated and Session record created in MongoDB
    const ctxGoodPass = createMockContext({
      from: { id: Number(testTelegramId), first_name: 'Student' },
      session: { step: 'awaiting_login_password', loginEmail: testEmail },
      message: { text: rawPassword },
    });
    await handleLoginPasswordInput(ctxGoodPass);

    assert.strictEqual(ctxGoodPass.session.isAuthenticated, true, 'User session must be authenticated');
    assert.strictEqual(ctxGoodPass.session.role, 'user', 'Session role must match');
    assert.ok(ctxGoodPass.getRepliedText().includes('Login Confirmed!'), 'Must display login confirmation');
    assert.ok(ctxGoodPass.getRepliedText().includes('Timestamp (ET)'), 'Must display USA Eastern Time login timestamp');
    assert.ok(ctxGoodPass.getRepliedText().includes('Student Center — All Features Unlocked'), 'Must immediately take user to student main menu');
    assert.ok(ctxGoodPass.getRepliedKeyboard(), 'Must render interactive main menu keyboard');

    // Verify Session in MongoDB Atlas
    const activeSession = await Session.getActiveSession(testTelegramId);
    assert.ok(activeSession, 'Active session record must be present in MongoDB Session collection');
    assert.strictEqual(activeSession.isActive, true, 'Session must be active');
    assert.strictEqual(activeSession.email, testEmail, 'Session email must match');
    assert.ok(activeSession.loginAtET, 'Session must record loginAtET');

    // 6. User runs /logout -> session destroyed in MongoDB and memory
    const ctxLogout = createMockContext({
      from: { id: Number(testTelegramId) },
      user: userDoc,
      session: { isAuthenticated: true, userId: userDoc._id, role: 'user' },
      message: { text: '/logout' },
    });
    await logoutHandler(ctxLogout);

    assert.strictEqual(ctxLogout.session.isAuthenticated, false, 'Session must be set to unauthenticated');
    assert.ok(ctxLogout.getRepliedText().includes('Session Logged Out'), 'Must confirm logout');
    assert.ok(ctxLogout.getRepliedText().includes('Timestamp (ET)'), 'Must log logout in USA Eastern Time');

    // Verify Session is deactivated in MongoDB
    const deactivatedSession = await Session.getActiveSession(testTelegramId);
    assert.strictEqual(deactivatedSession, null, 'Active session must be cleared from MongoDB Session collection');

    const dbSessionRecord = await Session.findOne({ telegramId: testTelegramId });
    assert.ok(dbSessionRecord, 'Session record must exist in MongoDB history');
    assert.strictEqual(dbSessionRecord.isActive, false, 'Session record must have isActive === false');
    assert.ok(dbSessionRecord.logoutAtET, 'Session record must have logoutAtET set');
  } finally {
    await User.deleteMany({ $or: [{ telegramId: testTelegramId }, { email: testEmail }] });
    await Session.deleteMany({ telegramId: testTelegramId });
  }
});

test('Conversational login with username accepts handle and takes user directly to Main Menu with all features unlocked', async () => {
  const testId = '7788990011';
  const testUsername = 'shelemastudent';
  const testPass = 'StudentSecret2026!';

  try {
    await User.deleteMany({ $or: [{ telegramId: testId }, { username: testUsername }] });
    await Session.deleteMany({ telegramId: testId });

    // 1. Create student in MongoDB with username (no email yet)
    const student = new User({
      telegramId: testId,
      username: testUsername,
      firstName: 'Shelema',
      lastName: 'Student',
      role: 'user',
    });
    student.setPassword(testPass);
    await student.save();

    // 2. User submits their username without @ at awaiting_login_email step
    const ctxEmailStep = createMockContext({
      from: { id: Number(testId) },
      session: { step: 'awaiting_login_email' },
      message: { text: testUsername },
    });
    await handleLoginEmailInput(ctxEmailStep);

    assert.strictEqual(ctxEmailStep.session.step, 'awaiting_login_password', 'Must transition to password step');
    assert.strictEqual(ctxEmailStep.session.loginEmail, testUsername, 'Must store username in session');

    // 3. User submits password -> Authenticates and directly takes them to student main menu
    const ctxPassStep = createMockContext({
      from: { id: Number(testId), first_name: 'Shelema' },
      session: { step: 'awaiting_login_password', loginEmail: testUsername },
      message: { text: testPass },
    });
    await handleLoginPasswordInput(ctxPassStep);

    assert.strictEqual(ctxPassStep.session.isAuthenticated, true, 'User must be authenticated');
    const replyText = ctxPassStep.getRepliedText();
    assert.ok(replyText.includes('Login Confirmed!'), 'Must confirm login');
    assert.ok(replyText.includes('Student Center — All Features Unlocked'), 'Must take user directly to Student Main Menu');
    assert.ok(ctxPassStep.getRepliedKeyboard(), 'Must return full student interactive keyboard');

    // 4. Test Super Admin login with configured credentials immediately taking to Admin Main Menu
    const adminCtx = createMockContext({
      from: { id: 8324873349, first_name: 'Shelema', username: 'shelemaagari' },
      session: { step: 'awaiting_login_password', loginEmail: 'shelemaagari' },
      message: { text: 'admin123' },
    });
    await handleLoginPasswordInput(adminCtx);

    assert.strictEqual(adminCtx.session.isAuthenticated, true, 'Admin must be authenticated');
    assert.strictEqual(adminCtx.session.role, 'admin', 'Admin session role must be admin');
    const adminReply = adminCtx.getRepliedText();
    assert.ok(adminReply.includes('Administrator Login Confirmed!'), 'Must confirm admin login');
    assert.ok(adminReply.includes('Main Control Menu — All Features Unlocked'), 'Must take admin directly to Admin Main Menu');
    assert.ok(adminCtx.getRepliedKeyboard(), 'Must return full admin interactive keyboard');
  } finally {
    await User.deleteMany({ $or: [{ telegramId: testId }, { username: testUsername }] });
    await Session.deleteMany({ telegramId: testId });
  }
});

test('/education supports Grade 9-10, Remedial, and Freshman class selection', async () => {
  const testId = '5544332211';
  await User.deleteMany({ telegramId: testId });

  try {
    const user = await User.create({
      telegramId: testId,
      username: 'edustudent',
      firstName: 'Edu',
      role: 'user',
      language: 'en',
    });

    // 1. Open /education menu
    const ctxMenu = createMockContext({
      from: { id: Number(testId), username: 'edustudent' },
      user,
    });
    await educationHandler(ctxMenu);
    const menuText = ctxMenu.getRepliedText() || ctxMenu.getEditedText();
    assert.ok(menuText.includes('Education Center'), 'Must render Education Center welcome');

    // 2. Select Grade 9-10 level
    const ctxG910 = createMockContext({
      from: { id: Number(testId) },
      user,
      callbackQuery: { data: 'edu_set_level_grade_9_10' },
    });
    await educationCallbackHandler(ctxG910);
    let updated = await User.findOne({ telegramId: testId });
    assert.strictEqual(updated.educationLevel, 'grade_9_10');
    const g910Text = ctxG910.getRepliedText() || ctxG910.getEditedText();
    assert.ok(g910Text.includes('Grade 9') && g910Text.includes('Grade 10'), 'Must prompt Grade 9 or Grade 10');

    // 3. Select Grade 10
    const ctxG10 = createMockContext({
      from: { id: Number(testId) },
      user: updated,
      callbackQuery: { data: 'edu_set_year_10' },
    });
    await educationCallbackHandler(ctxG10);
    updated = await User.findOne({ telegramId: testId });
    assert.strictEqual(updated.academicYear, 10);
    assert.strictEqual(updated.educationLevel, 'grade_9_10');

    // 4. Select Remedial level
    const ctxRem = createMockContext({
      from: { id: Number(testId) },
      user: updated,
      callbackQuery: { data: 'edu_set_level_remedial' },
    });
    await educationCallbackHandler(ctxRem);
    updated = await User.findOne({ telegramId: testId });
    assert.strictEqual(updated.educationLevel, 'remedial');

    // 5. Select Freshman level
    const ctxFrsh = createMockContext({
      from: { id: Number(testId) },
      user: updated,
      callbackQuery: { data: 'edu_set_level_freshman' },
    });
    await educationCallbackHandler(ctxFrsh);
    updated = await User.findOne({ telegramId: testId });
    assert.strictEqual(updated.educationLevel, 'freshman');

    // 6. Browse unit lessons & worked example for a Freshman course (if seeded)
    const frshCourse = await Course.findOne({ courseCode: 'MATH1011F', educationLevel: 'freshman' });
    if (frshCourse && frshCourse.units?.length > 0) {
      const ctxUnits = createMockContext({
        from: { id: Number(testId) },
        user: updated,
      });
      await courseUnitsHandler(ctxUnits, frshCourse._id);
      const unitsText = ctxUnits.getRepliedText() || ctxUnits.getEditedText();
      assert.ok(unitsText.includes('Low-Data Lessons'), 'Must render unit lessons list');

      const ctxUnitDetail = createMockContext({
        from: { id: Number(testId) },
        user: updated,
      });
      await unitDetailHandler(ctxUnitDetail, frshCourse._id, 0);
      const unitDetailText = ctxUnitDetail.getRepliedText() || ctxUnitDetail.getEditedText();
      assert.ok(unitDetailText.includes('Whiteboard Worked Example'), 'Must render whiteboard worked example');
    }
  } finally {
    await User.deleteMany({ telegramId: testId });
  }
});
