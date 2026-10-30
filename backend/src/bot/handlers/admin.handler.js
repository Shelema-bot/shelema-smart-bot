const { Markup } = require('telegraf');
const User = require('../../models/User');
const Form = require('../../models/Form');
const FormSubmission = require('../../models/FormSubmission');
const LearningResource = require('../../models/education/LearningResource');
const Course = require('../../models/education/Course');
const Conversation = require('../../models/messaging/Conversation');

/**
 * Check if the context user is an authorized admin
 */
const verifyAdminAccess = (ctx) => {
  if (!ctx.user) return false;
  return ctx.user.role === 'admin' || ctx.user.isAdmin === true;
};

/**
 * Handle /admin command - Restricted Admin Control Panel
 */
const adminPanelHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  if (!verifyAdminAccess(ctx)) {
    const errorMsg = '⛔ *Access Restricted: Administrator Privileges Required*\n\nThis command is reserved for verified administrators.';
    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(errorMsg, { parse_mode: 'Markdown' });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(errorMsg);
  }

  const u = ctx.user;
  const cleanName = (u.fullName || 'Admin').replace(/[_*`\[\]]/g, ' ');

  const text = [
    `👑 *Administrator Control Panel*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👤 *Administrator:* ${cleanName} (@${u.username || u.telegramId})`,
    `🆔 *Telegram ID:* \`${u.telegramId}\``,
    `🛡️ *Role:* \`ADMINISTRATOR\``,
    ``,
    `📊 *Available Administrative Commands:*`,
    `• \`/createform <Title> | <Field1, Field2...>\` - Create survey form`,
    `• \`/stats\` - View platform & student metrics`,
    `• \`/promote <telegramId>\` - Promote user to administrator`,
    `• \`/forms\` - View and test published forms`,
    `• \`/login\` - Launch React Admin Dashboard with JWT token`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('📊 System Stats', 'admin_stats'),
      Markup.button.callback('📋 View Active Forms', 'admin_forms'),
    ],
    [
      Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Handle /createform command - Fast Telegram form creator
 * Syntax: /createform <Title> | <Field 1>, <Field 2>, <Field 3>
 */
const createFormCommandHandler = async (ctx) => {
  if (!verifyAdminAccess(ctx)) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Only administrators can create dynamic forms.');
  }

  const text = ctx.message?.text || '';
  const args = text.replace(/^\/createform(@\w+)?\s*/i, '').trim();

  if (!args) {
    const helpMsg = [
      `📝 *Dynamic Form Creation Guide*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `*Syntax:*`,
      `\`/createform <Form Title> | <Question 1>, <Question 2>, <Question 3>\``,
      ``,
      `*Examples:*`,
      `\`/createform Student Feedback | Full Name, University, Course Rating, Suggestions\``,
      `\`/createform 2026 CS Registration | Student ID, Preferred Semester, Project Topic\``,
      ``,
      `_You can also use the full visual Form Builder in the Web Dashboard._`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    return ctx.replyWithMarkdown(helpMsg);
  }

  const parts = args.split('|');
  const title = parts[0].trim();
  const fieldsRaw = parts[1] ? parts[1].split(',') : [];

  if (!title) {
    return ctx.reply('⚠️ Please provide a form title.');
  }

  const parsedFields = fieldsRaw.map((f, idx) => {
    const cleanLabel = f.trim();
    return {
      name: `field_${idx + 1}`,
      label: cleanLabel || `Question ${idx + 1}`,
      type: 'text',
      required: true,
      placeholder: `Enter your ${cleanLabel || 'answer'}`,
    };
  });

  // Default fallback if no fields were parsed
  if (parsedFields.length === 0) {
    parsedFields.push(
      { name: 'full_name', label: 'Full Name', type: 'text', required: true },
      { name: 'response', label: 'Your Response / Feedback', type: 'textarea', required: true }
    );
  }

  try {
    const form = await Form.create({
      title,
      description: `Created via Telegram Bot by ${ctx.user.fullName}`,
      creator: ctx.user._id,
      creatorTelegramId: ctx.user.telegramId,
      creatorName: ctx.user.fullName,
      fields: parsedFields,
      isActive: true,
    });

    console.log(`✨ [Admin] Created new form "${form.title}" (#${form._id}) with ${parsedFields.length} fields`);

    const cleanTitle = (form.title || 'Form').replace(/[_*`\[\]]/g, ' ');

    const successMsg = [
      `✅ *Dynamic Form Created & Published!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📋 *Title:* ${cleanTitle}`,
      `❓ *Questions (${parsedFields.length}):*`,
      parsedFields.map((f, i) => `${i + 1}. ${f.label}`).join('\n'),
      `📌 *Status:* \`ACTIVE (Accepting Submissions)\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Subscribers can now fill this out via the /forms command.`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('📝 Test This Form', `form_view_${form._id}`)],
      [Markup.button.callback('📋 All Forms', 'menu_forms')],
    ]);

    await ctx.replyWithMarkdown(successMsg, keyboard);
  } catch (err) {
    console.error('❌ [Create Form Error]:', err);
    await ctx.reply('⚠️ Failed to save form to MongoDB. Please try again.');
  }
};

/**
 * Handle /stats command - Restricted Administrative Statistics
 */
const statsCommandHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  if (!verifyAdminAccess(ctx)) {
    const errorMsg = '⛔ *Access Restricted: Administrator Privileges Required*';
    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(errorMsg, { parse_mode: 'Markdown' });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(errorMsg);
  }

  try {
    const [
      totalUsers,
      totalAdmins,
      totalForms,
      totalSubmissions,
      totalResources,
      totalCourses,
      openTickets,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      Form.countDocuments(),
      FormSubmission.countDocuments(),
      LearningResource.countDocuments(),
      Course.countDocuments(),
      Conversation.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
    ]);

    const statsMsg = [
      `📊 *Shelema Smart Bot — Platform Metrics*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👥 *User Base:*`,
      `• Total Registered Users: *${totalUsers}*`,
      `• Platform Administrators: *${totalAdmins}*`,
      `• Students & Subscribers: *${totalUsers - totalAdmins}*`,
      ``,
      `📋 *Dynamic Forms & Surveys:*`,
      `• Active & Total Forms: *${totalForms}*`,
      `• Total Form Responses: *${totalSubmissions}*`,
      ``,
      `🎓 *Computer Science Education Center:*`,
      `• Verified Study Materials: *${totalResources}*`,
      `• Curriculum Courses: *${totalCourses}*`,
      ``,
      `💬 *Support Desk:*`,
      `• Open Support Inquiries: *${openTickets}*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('👑 Admin Panel', 'admin_panel')],
      [Markup.button.callback('🔐 Dashboard Login', 'auth_login')],
    ]);

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(statsMsg, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {}
    }

    await ctx.replyWithMarkdown(statsMsg, keyboard);
  } catch (err) {
    console.error('❌ [Stats Command Error]:', err);
    await ctx.reply('⚠️ Failed to fetch statistics.');
  }
};

/**
 * Handle /promote command (Admin only)
 * Syntax: /promote <telegramId>
 */
const promoteCommandHandler = async (ctx) => {
  if (!verifyAdminAccess(ctx)) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Only administrators can promote users.');
  }

  const text = ctx.message?.text || '';
  const targetId = text.replace(/^\/promote(@\w+)?\s*/i, '').trim();

  if (!targetId) {
    return ctx.replyWithMarkdown('ℹ️ *Usage:* `/promote <telegramId>`\nExample: `/promote 8324873349`');
  }

  try {
    const targetUser = await User.findOne({ telegramId: targetId });
    if (!targetUser) {
      return ctx.reply(`❌ User with Telegram ID ${targetId} was not found in MongoDB.`);
    }

    targetUser.role = 'admin';
    targetUser.isAdmin = true;
    await targetUser.save();

    console.log(`👑 [Promote] ${ctx.user.fullName} promoted ${targetUser.fullName} (${targetId}) to ADMIN`);

    await ctx.replyWithMarkdown(
      `✅ *User Promoted Successfully!*\n\n👤 *Name:* ${targetUser.fullName}\n🆔 *Telegram ID:* \`${targetUser.telegramId}\`\n🛡️ *New Role:* \`ADMIN\``
    );
  } catch (err) {
    console.error('❌ [Promote Command Error]:', err);
    await ctx.reply('⚠️ Failed to promote user.');
  }
};

/**
 * Handle admin_* callbacks
 */
const adminActionHandler = async (ctx) => {
  const data = ctx.callbackQuery?.data || '';
  try {
    await ctx.answerCbQuery();
  } catch (e) {}

  if (data === 'admin_panel') {
    return adminPanelHandler(ctx);
  }
  if (data === 'admin_stats') {
    return statsCommandHandler(ctx);
  }
  if (data === 'admin_forms') {
    const { formsHandler } = require('./form.handler');
    return formsHandler(ctx);
  }

  return adminPanelHandler(ctx);
};

module.exports = {
  adminPanelHandler,
  createFormCommandHandler,
  statsCommandHandler,
  promoteCommandHandler,
  adminActionHandler,
};
