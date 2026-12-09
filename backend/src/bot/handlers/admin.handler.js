const { Markup } = require('telegraf');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const config = require('../../config/env');
const { formatDateET, logET } = require('../../utils/timeLogger');
const User = require('../../models/User');
const Form = require('../../models/Form');
const FormSubmission = require('../../models/FormSubmission');
const LearningResource = require('../../models/education/LearningResource');
const Course = require('../../models/education/Course');
const University = require('../../models/education/University');
const Program = require('../../models/education/Program');
const Assessment = require('../../models/education/Assessment');
const Project = require('../../models/education/Project');
const Conversation = require('../../models/messaging/Conversation');
const Message = require('../../models/messaging/Message');
const messagingService = require('../../services/messaging.service');
const Result = require('../../models/Result');
const { uploadDir } = require('../../utils/fileUpload');

/**
 * Check if the context user is an authorized admin
 */
const verifyAdminAccess = async (ctx) => {
  if (ctx.user && (ctx.user.role === 'admin' || ctx.user.isAdmin === true)) {
    return true;
  }
  if (ctx.session?.role === 'admin') {
    return true;
  }
  const telegramId = String(ctx.from?.id || '');
  const username = (ctx.from?.username || '').toLowerCase();
  const isOwner =
    (config.auth.adminTelegramId && String(config.auth.adminTelegramId) === telegramId) ||
    telegramId === '8324873349' ||
    username === 'shelemaagari';
  if (isOwner) {
    return true;
  }
  if (telegramId) {
    try {
      const dbUser = await User.findOne({ telegramId });
      if (dbUser && (dbUser.role === 'admin' || dbUser.isAdmin === true)) {
        ctx.user = dbUser;
        return true;
      }
    } catch (e) {}
  }
  return false;
};

/**
 * Handle /admin command - Restricted Admin Control Panel
 * Admins act as BOTH admin and student with full capabilities
 */
const adminPanelHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    const errorMsg =
      '⛔ *Access Restricted: Administrator Privileges Required*\n\nThis control panel is reserved for verified administrators.';
    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(errorMsg, { parse_mode: 'Markdown' });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(errorMsg);
  }

  const u = ctx.user || {
    fullName: ctx.from?.first_name || 'Admin',
    username: ctx.from?.username || '',
    telegramId: String(ctx.from?.id || 'admin'),
    role: 'admin',
    isAdmin: true,
  };
  const cleanName = (u.fullName || ctx.from?.first_name || 'Admin').replace(/[_*`\[\]]/g, ' ');

  const text = [
    `👑 *Administrator Control Panel*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👤 *User:* ${cleanName} (@${u.username || u.telegramId})`,
    `🆔 *Telegram ID:* \`${u.telegramId}\``,
    `🛡️ *Role:* \`ADMINISTRATOR & STUDENT (DUAL ACCESS)\``,
    `⚡ *Privilege:* Super Administrator (Platform & Curriculum Controls)`,
    ``,
    `✨ *Dual Role Active:*`,
    `You can manage the platform as an *Admin* AND learn, practice quizzes, and access curriculum documents as a *Student*.`,
    ``,
    `🛠️ *Quick Administrative Controls:*`,
    `• 📊 View live system & student metrics`,
    `• 👥 Browse & manage registered customers & students`,
    `• 🛡️ Manage user roles via \`/setrole <id> <role>\``,
    `• 📋 Manage dynamic forms & view student responses`,
    `• 💬 View student support inbox & reply directly`,
    `• 🎓 Switch to Student CS Center (Courses & Exams)`,
    `• 📊 Review published academic student grades`,
    `• 🚀 Generate 7-day Web Dashboard single sign-on link`,
    `• ➕ Create survey forms fast via \`/createform\``,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('📊 Platform Stats', 'admin_stats'),
      Markup.button.callback('👥 Students Directory', 'admin_students'),
    ],
    [
      Markup.button.callback('🎓 CS Curriculum & Files Manager', 'admin_edu_hub'),
      Markup.button.callback('💬 Support Inbox', 'admin_support'),
    ],
    [
      Markup.button.callback('📋 Dynamic Forms', 'admin_forms'),
      Markup.button.callback('📊 Academic Results', 'admin_results'),
    ],
    [
      Markup.button.callback('➕ Register User', 'admin_adduser_prompt'),
      Markup.button.callback('➕ Create Form Guide', 'admin_createform_info'),
    ],
    [
      Markup.button.callback('⚡ Role Change Guide', 'admin_role_guide'),
      Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
    ],
    [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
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
 * Handle /stats command - Administrative Statistics & Metrics
 */
const statsCommandHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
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
      totalUniversities,
      totalAssessments,
      totalProjects,
      totalResults,
      openTickets,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      Form.countDocuments(),
      FormSubmission.countDocuments(),
      LearningResource.countDocuments(),
      Course.countDocuments(),
      University.countDocuments(),
      Assessment.countDocuments(),
      Project.countDocuments(),
      Result.countDocuments(),
      Conversation.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
    ]);

    const statsMsg = [
      `📊 *Shelema Smart Bot — Platform Metrics*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👥 *User Base & Demographics:*`,
      `• Total Registered Accounts: *${totalUsers}*`,
      `• Platform Administrators: *${totalAdmins}*`,
      `• Students & Active Learners: *${totalUsers - totalAdmins}*`,
      ``,
      `📋 *Dynamic Forms & Surveys:*`,
      `• Active Published Forms: *${totalForms}*`,
      `• Total Student Submissions: *${totalSubmissions}*`,
      ``,
      `🎓 *Computer Science Education Center:*`,
      `• Accredited Ethiopian Universities: *${totalUniversities}*`,
      `• Curriculum Courses: *${totalCourses}*`,
      `• Verified Study Materials & Handouts: *${totalResources}*`,
      `• Practice Exams & Assessments: *${totalAssessments}*`,
      `• Worked Capstone Projects: *${totalProjects}*`,
      ``,
      `📊 *Student Academic Records:*`,
      `• Published Grade Reports: *${totalResults}*`,
      ``,
      `💬 *Support Desk:*`,
      `• Open Support Inquiries: *${openTickets}*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('👥 Students Directory', 'admin_students'),
        Markup.button.callback('📋 View Forms', 'admin_forms'),
      ],
      [
        Markup.button.callback('💬 Support Inbox', 'admin_support'),
        Markup.button.callback('🎓 Student Mode', 'admin_switch_student'),
      ],
      [
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
        Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
      ],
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
 * Handle student directory view for admins
 */
const adminStudentsHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Administrator privileges required.');
  }

  try {
    const totalUsers = await User.countDocuments();
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    const totalStudents = Math.max(0, totalUsers - totalAdmins);

    // Get recent student profiles
    const recentStudents = await User.find({ role: { $ne: 'admin' } })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();

    let studentListStr = '';
    if (recentStudents && recentStudents.length > 0) {
      studentListStr = recentStudents
        .map((s, idx) => {
          const rawName = (s.firstName ? `${s.firstName} ${s.lastName || ''}`.trim() : s.username || s.email || 'Student')
            .replace(/[_*`\[\]()~>#+=|{}.!-]/g, ' ');
          const handle = s.username
            ? `\`@${s.username.replace(/[`\\]/g, '')}\``
            : (s.email ? `\`${s.email.replace(/[`\\]/g, '')}\`` : `ID: \`${s.telegramId || 'N/A'}\``);
          const lang = s.language ? s.language.toUpperCase() : 'EN';
          const roleBadge = s.role ? s.role.toUpperCase() : 'USER';
          return `${idx + 1}. *${rawName}* (${handle}) — \`${roleBadge} | ${lang}\``;
        })
        .join('\n');
    } else {
      studentListStr = '_No non-admin students registered yet._';
    }

    const text = [
      `👥 *Student & Subscriber Directory (Customer Management)*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📊 *Overview:*`,
      `• Total Enrolled Students: *${totalStudents}*`,
      `• Platform Administrators: *${totalAdmins}*`,
      `• Total Accounts in Database: *${totalUsers}*`,
      ``,
      `🆕 *Recently Registered Customers & Students:*`,
      studentListStr,
      ``,
      `ℹ️ *Admin Action:*`,
      `Click any user below to change their role, or type:`,
      `\`/setrole <telegramId|username|email> <user|moderator|admin>\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const keyboardButtons = [];
    if (recentStudents && recentStudents.length > 0) {
      recentStudents.forEach((s) => {
        const displayName = (s.firstName ? `${s.firstName} ${s.lastName || ''}`.trim() : s.username || s.email || s.telegramId || 'User')
          .replace(/[_*`\[\]]/g, ' ')
          .slice(0, 18);
        const roleBadge = s.role === 'moderator' ? '🛡️ MOD' : '🎓 USER';
        keyboardButtons.push([
          Markup.button.callback(`👤 ${displayName} [${roleBadge}]`, `admin_manageuser_${s._id}`),
        ]);
      });
    }

    keyboardButtons.push([
      Markup.button.callback('⚡ Role Change Guide', 'admin_role_guide'),
      Markup.button.callback('📊 Platform Stats', 'admin_stats'),
    ]);
    keyboardButtons.push([
      Markup.button.callback('➕ Register User', 'admin_adduser_prompt'),
      Markup.button.callback('👑 Admin Panel', 'admin_panel'),
    ]);
    keyboardButtons.push([
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ]);

    const keyboard = Markup.inlineKeyboard(keyboardButtons);

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {
        console.warn('⚠️ [Admin Students] editMessageText with Markdown failed, falling back to plain text:', e.message);
        try {
          await ctx.editMessageText(text.replace(/[*`_]/g, ''), keyboard);
          return;
        } catch (e2) {}
      }
    }

    try {
      await ctx.replyWithMarkdown(text, keyboard);
    } catch (replyErr) {
      console.warn('⚠️ [Admin Students] replyWithMarkdown failed, falling back to plain text:', replyErr.message);
      await ctx.reply(text.replace(/[*`_]/g, ''), keyboard);
    }
  } catch (err) {
    console.error('❌ [Admin Students Error]:', err);
    await ctx.reply('⚠️ Failed to load students directory. Please try again.');
  }
};

/**
 * Handle support desk inbox view inside Telegram
 */
const adminSupportInboxHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Administrator privileges required.');
  }

  try {
    const openConversations = await Conversation.find({
      status: { $in: ['open', 'in_progress'] },
    })
      .populate('user', 'firstName lastName username telegramId language')
      .sort({ lastMessageAt: -1 })
      .limit(5)
      .lean();

    const totalOpen = await Conversation.countDocuments({ status: { $in: ['open', 'in_progress'] } });

    let ticketsStr = '';
    if (openConversations.length > 0) {
      ticketsStr = openConversations
        .map((conv, idx) => {
          const u = conv.user;
          const uName = (u?.firstName ? `${u.firstName} ${u.lastName || ''}` : u?.username || 'User')
            .trim()
            .replace(/[_*`\[\]]/g, ' ');
          const uId = u?.telegramId || conv.telegramChatId || 'N/A';
          const lastMsg = (conv.lastMessage?.text || 'No message content').replace(/[_*`\[\]]/g, ' ').slice(0, 80);
          const time = conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleDateString() : 'Recent';
          return `${idx + 1}. *${uName}* (\`${uId}\`) [${time}]:\n   💬 _"${lastMsg}"_`;
        })
        .join('\n\n');
    } else {
      ticketsStr = '✅ *Inbox Zero!* No pending student support tickets at this time.';
    }

    const text = [
      `💬 *Support Desk — Admin Inbox*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📩 *Active / Open Tickets:* *${totalOpen}*`,
      ``,
      ticketsStr,
      ``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `✍️ *Direct Reply from Telegram:*`,
      `\`/adminreply <telegramId> <your message>\``,
      `*Example:*`,
      `\`/adminreply 12345678 Hello, your grade report has been updated!\``,
      ``,
      `_You can also manage conversations with full thread history in the Web Dashboard._`,
    ].join('\n');

    // One button per open conversation so the admin can open the full thread inline
    const convRows = openConversations.map((conv) => {
      const u = conv.user;
      const uName = (u?.firstName ? u.firstName : u?.username || 'User')
        .replace(/[_*`\[\]]/g, ' ')
        .slice(0, 18);
      const unread = conv.unreadByAdminCount > 0 ? ` 🔴${conv.unreadByAdminCount}` : '';
      return [Markup.button.callback(`💬 ${uName}${unread}`, `admin_view_conv_${conv._id}`)];
    });

    const keyboard = Markup.inlineKeyboard([
      ...convRows,
      [
        Markup.button.callback('🔄 Refresh Inbox', 'admin_support'),
        Markup.button.callback('🔐 Dashboard Inbox', 'auth_login'),
      ],
      [
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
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
  } catch (err) {
    console.error('❌ [Admin Support Inbox Error]:', err);
    await ctx.reply('⚠️ Failed to load support inbox.');
  }
};

/**
 * View a single support conversation thread (admin)
 * Triggered by admin_view_conv_<conversationId>
 */
const adminViewConversationHandler = async (ctx, conversationId) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Administrator privileges required.');
  }

  try {
    const conversation = await Conversation.findById(conversationId)
      .populate('user', 'firstName lastName username telegramId language')
      .populate('assignedAdmin', 'firstName lastName username')
      .lean();

    if (!conversation) {
      return ctx.reply('⚠️ Conversation not found. It may have been removed.');
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'firstName lastName username role')
      .sort({ sentAt: 1 })
      .lean();

    // Mark the thread read by admin now that it has been viewed
    await Conversation.findByIdAndUpdate(conversationId, { unreadByAdminCount: 0 });
    await Message.updateMany(
      { conversation: conversationId, senderRole: 'user', isRead: false },
      { isRead: true }
    );

    const u = conversation.user;
    const uName = (u?.firstName ? `${u.firstName} ${u.lastName || ''}` : u?.username || 'User')
      .trim()
      .replace(/[_*`\[\]]/g, ' ');
    const uId = u?.telegramId || conversation.telegramChatId || 'N/A';
    const statusEmoji = {
      open: '🟢',
      in_progress: '🔵',
      resolved: '✅',
      closed: '🔒',
    }[conversation.status] || '💬';

    let text = `💬 *Support Thread* ${statusEmoji}\n`;
    text += `━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `👤 *User:* ${uName} (\`${uId}\`)\n`;
    text += `📌 *Status:* ${conversation.status.replace('_', ' ')}\n`;
    if (conversation.assignedAdmin) {
      text += `🛡️ *Assigned:* ${conversation.assignedAdmin.username || 'Admin'}\n`;
    }
    text += `━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

    if (messages.length === 0) {
      text += `_No messages in this thread yet._`;
    } else {
      // Show the most recent ~8 messages to stay within Telegram message limits
      const recent = messages.slice(-8);
      if (messages.length > recent.length) {
        text += `_${messages.length - recent.length} earlier message(s) omitted}_\n\n`;
      }
      recent.forEach((m) => {
        const time = m.sentAt ? new Date(m.sentAt).toLocaleString() : '';
        const content = (m.content || '').replace(/[_*`\[\]]/g, ' ');
        if (m.senderRole === 'user') {
          text += `👤 *User* [${time}]:\n${content}\n\n`;
        } else {
          text += `🛡️ *Admin* [${time}]:\n${content}\n\n`;
        }
      });
    }

    const isClosed = conversation.status === 'resolved' || conversation.status === 'closed';
    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('💬 Reply Here', `admin_reply_conv_${conversationId}`)],
      [
        isClosed
          ? Markup.button.callback('🔁 Reopen', `admin_reopen_conv_${conversationId}`)
          : Markup.button.callback('✅ Mark Resolved', `admin_resolve_conv_${conversationId}`),
      ],
      [
        Markup.button.callback('⬅️ Back to Inbox', 'admin_support'),
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
      ],
    ]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(text, keyboard);
  } catch (err) {
    console.error('❌ [Admin View Conversation Error]:', err);
    return ctx.reply('⚠️ Failed to load conversation thread.');
  }
};

/**
 * Start an inline admin reply to a conversation (sets a session step)
 * Triggered by admin_reply_conv_<conversationId>
 */
const adminReplyConvHandler = async (ctx, conversationId) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Administrator privileges required.');
  }

  if (ctx.session) {
    ctx.session.step = 'awaiting_admin_reply';
    ctx.session.replyConvId = conversationId;
  }

  const text = [
    '✍️ *Reply to Support Thread*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Type your reply message below and send it.',
    'It will be delivered to the student and recorded in the conversation history.',
    '',
    '_Send /cancel to cancel and return to the inbox._',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback('❌ Cancel', 'admin_support')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  return ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Handle the conversational text input while awaiting an admin reply
 */
const adminReplyTextHandler = async (ctx) => {
  const text = ctx.message?.text?.trim() || '';
  const conversationId = ctx.session?.replyConvId;

  // Cancel (typed)
  if (!text || text === '/cancel' || text.toLowerCase() === 'cancel') {
    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.replyConvId;
    }
    return adminSupportInboxHandler(ctx);
  }

  if (!conversationId) {
    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.replyConvId;
    }
    return ctx.reply('⚠️ Reply session expired. Please reopen the conversation from the inbox.');
  }

  if (!ctx.user || !(ctx.user.role === 'admin' || ctx.user.isAdmin === true)) {
    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.replyConvId;
    }
    return ctx.reply('⛔ Administrator privileges required to reply.');
  }

  try {
    const result = await messagingService.sendReplyFromAdmin({
      conversationId,
      adminUser: ctx.user,
      replyText: text,
    });

    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.replyConvId;
    }

    const u = result?.conversation?.user;
    const name = u?.fullName || u?.firstName || 'the student';
    const confirm = [
      '✅ *Reply Sent & Recorded*',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
      `Your reply was delivered to ${name} and saved to the support thread.`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('⬅️ Back to Inbox', 'admin_support')],
      [Markup.button.callback('👑 Admin Panel', 'admin_panel')],
    ]);

    return ctx.replyWithMarkdown(confirm, keyboard);
  } catch (err) {
    console.error('❌ [Admin Reply Text Error]:', err);
    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.replyConvId;
    }
    return ctx.reply(`⚠️ Failed to send reply: ${err.message}`);
  }
};

/**
 * Mark a conversation as resolved (or reopen it)
 * Triggered by admin_resolve_conv_<id> / admin_reopen_conv_<id>
 */
const adminResolveConversationHandler = async (ctx, conversationId, newStatus) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery(newStatus === 'resolved' ? 'Marked resolved' : 'Reopened');
    } catch (e) {}
  }

  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Administrator privileges required.');
  }

  try {
    await messagingService.updateStatus(conversationId, newStatus);
  } catch (e) {
    console.error('❌ [Admin Resolve Conversation Error]:', e);
  }
  return adminSupportInboxHandler(ctx);
};

/**
 * Handle student academic results overview in Admin Panel
 */
const adminResultsHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Administrator privileges required.');
  }

  try {
    const totalResults = await Result.countDocuments();
    const universitiesWithResults = await Result.distinct('university');
    const departmentsWithResults = await Result.distinct('department');

    // Get 3 sample recent grade publications
    const recentResults = await Result.find()
      .sort({ createdAt: -1 })
      .limit(3)
      .lean();

    let sampleStr = '';
    if (recentResults.length > 0) {
      sampleStr = recentResults
        .map((r, i) => {
          const sName = (r.fullName || 'Student').replace(/[_*`\[\]]/g, ' ');
          return `${i + 1}. *${sName}* (\`${r.studentId}\`) — GPA: *${r.gpa}* (${r.status || 'Pass'})`;
        })
        .join('\n');
    } else {
      sampleStr = '_No results currently published in database._';
    }

    const text = [
      `📊 *Academic Results Administration*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🎓 *Total Published Results:* *${totalResults}*`,
      `🏛️ *Universities Represented:* *${universitiesWithResults.length}* (${universitiesWithResults.slice(0, 3).join(', ') || 'N/A'})`,
      `📚 *Departments:* *${departmentsWithResults.length}* (${departmentsWithResults.slice(0, 3).join(', ') || 'N/A'})`,
      ``,
      `📋 *Recent Result Entries:*`,
      sampleStr,
      ``,
      `🔍 *Student Access:*`,
      `Students look up their grades by typing \`/result\` or by their Student ID / Email.`,
      `As an admin acting as a student, you can also test student result lookups anytime.`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('🔍 Test Student Result Search', 'menu_result'),
        Markup.button.callback('🔐 Dashboard Manager', 'auth_login'),
      ],
      [
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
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
  } catch (err) {
    console.error('❌ [Admin Results Error]:', err);
    await ctx.reply('⚠️ Failed to load academic results data.');
  }
};

/**
 * Handle switching seamlessly to Student Mode
 */
const adminSwitchStudentHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery('🎓 Switched to Student Mode');
    } catch (e) {}
  }

  const { educationHandler } = require('./education.handler');
  return educationHandler(ctx);
};

/**
 * Handle /createform guidance info
 */
const adminCreateFormInfoHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const helpMsg = [
    `📝 *Dynamic Form Creation Guide (Fast Telegram Builder)*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `You can create and publish survey or application forms directly from Telegram in one command!`,
    ``,
    `*Syntax:*`,
    `\`/createform <Title> | <Question 1>, <Question 2>, <Question 3>\``,
    ``,
    `*Examples:*`,
    `• \`/createform Campus CS Feedback | Full Name, University, Course Rating, Suggestions\``,
    `• \`/createform 2026 CS Registration | Student ID, Academic Year, Project Topic\``,
    ``,
    `📌 Submissions are automatically recorded in MongoDB Atlas and available in real-time in both Telegram and the Web Dashboard.`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('📋 View Active Forms', 'admin_forms'),
      Markup.button.callback('👑 Admin Panel', 'admin_panel'),
    ],
    [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(helpMsg, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }

  return ctx.replyWithMarkdown(helpMsg, keyboard);
};

/**
 * Handle promotion guidance info
 */
const adminPromoteGuideHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const text = [
    `⚡ *Administrator Role Promotion Guide*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `As a Super Administrator, you can grant administrator privileges to any registered user or student.`,
    ``,
    `*Command Syntax:*`,
    `\`/promote <telegramId>\``,
    ``,
    `*Example:*`,
    `\`/promote 8324873349\``,
    ``,
    `📌 Once promoted, the user immediately gains access to:`,
    `• 👑 Administrator Control Panel (\`/admin\`)`,
    `• 📊 System & student metrics (\`/stats\`)`,
    `• 📋 Dynamic form creation (\`/createform\`)`,
    `• 🔐 React Web Dashboard with JWT token (\`/login\`)`,
    `• 💬 Direct support inbox & user replying (\`/adminreply\`)`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('👥 View Student List', 'admin_students'),
      Markup.button.callback('👑 Admin Panel', 'admin_panel'),
    ],
    [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }

  return ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Handle /createform command - Fast Telegram form creator
 * Syntax: /createform <Title> | <Field 1>, <Field 2>, <Field 3>
 */
const createFormCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Only administrators can create dynamic forms.');
  }

  const text = ctx.message?.text || '';
  const args = text.replace(/^\/createform(@\w+)?\s*/i, '').trim();

  if (!args) {
    return adminCreateFormInfoHandler(ctx);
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
      [
        Markup.button.callback('📋 All Forms', 'menu_forms'),
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
      ],
    ]);

    await ctx.replyWithMarkdown(successMsg, keyboard);
  } catch (err) {
    console.error('❌ [Create Form Error]:', err);
    await ctx.reply('⚠️ Failed to save form to MongoDB. Please try again.');
  }
};

/**
 * Handle /promote command (Admin only)
 * Syntax: /promote <telegramId>
 */
const promoteCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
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

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
        Markup.button.callback('👥 Students Directory', 'admin_students'),
      ],
    ]);

    await ctx.replyWithMarkdown(
      `✅ *User Promoted Successfully!*\n\n👤 *Name:* ${targetUser.fullName}\n🆔 *Telegram ID:* \`${targetUser.telegramId}\`\n🛡️ *New Role:* \`ADMINISTRATOR & STUDENT\``,
      keyboard
    );
  } catch (err) {
    console.error('❌ [Promote Command Error]:', err);
    await ctx.reply('⚠️ Failed to promote user.');
  }
};

/**
 * Handle /setrole and /changerole commands (Admin only)
 * Syntax: /setrole <telegramId|username|email> <user|moderator|admin>
 */
const setRoleCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Only administrators can manage customer/user roles.');
  }

  const text = ctx.message?.text || '';
  const args = text.replace(/^\/(setrole|changerole)(@\w+)?\s*/i, '').trim();

  if (!args) {
    const usage = [
      `ℹ️ *Customer Role Management Syntax:*`,
      `\`/setrole <identifier> <role>\``,
      ``,
      `*Parameters:*`,
      `• *Identifier:* Telegram ID (e.g. \`12345678\`), @username, or registered email`,
      `• *Role:* \`admin\`, \`moderator\`, or \`user\` (student)`,
      ``,
      `*Examples:*`,
      `• \`/setrole 8324873349 admin\``,
      `• \`/setrole @shelemaagari moderator\``,
      `• \`/setrole student@gmail.com user\``,
    ].join('\n');
    return ctx.replyWithMarkdown(usage);
  }

  const parts = args.split(/\s+/);
  if (parts.length < 2) {
    return ctx.replyWithMarkdown('⚠️ Please provide both the user identifier and the target role (admin, moderator, user).');
  }

  const identifier = parts[0].trim().replace(/^@/, '');
  const targetRole = parts[1].trim().toLowerCase();

  const validRoles = ['user', 'moderator', 'admin'];
  if (!validRoles.includes(targetRole)) {
    return ctx.replyWithMarkdown(`⚠️ Invalid role *${targetRole}*. Allowed roles are: \`user\`, \`moderator\`, \`admin\`.`);
  }

  try {
    let targetUser = await User.findOne({
      $or: [
        { telegramId: identifier },
        { username: new RegExp(`^${identifier}$`, 'i') },
        { email: identifier.toLowerCase() },
      ],
    });

    if (!targetUser) {
      return ctx.replyWithMarkdown(`❌ No user found matching identifier \`${identifier}\`.`);
    }

    const oldRole = targetUser.role;
    targetUser.role = targetRole;
    targetUser.isAdmin = targetRole === 'admin';
    await targetUser.save();

    console.log(`🛡️ [Role Change] ${ctx.user.fullName} changed ${targetUser.fullName}'s role from ${oldRole} to ${targetRole}`);

    const cleanName = (targetUser.fullName || 'User').replace(/[_*`\[\]]/g, ' ');

    const roleLabels = {
      admin: '👑 Super Administrator (Dual Role)',
      moderator: '🛡️ Platform Moderator',
      user: '🎓 Student / Customer User',
    };

    const replyMsg = [
      `✅ *Customer Role Updated Successfully!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👤 *User:* ${cleanName}`,
      `🆔 *Telegram ID:* \`${targetUser.telegramId}\``,
      `📧 *Email:* ${targetUser.email ? `\`${targetUser.email}\`` : 'Not configured'}`,
      `🔄 *Previous Role:* \`${oldRole.toUpperCase()}\``,
      `🛡️ *New Role:* *${roleLabels[targetRole]}*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('👥 User Directory', 'admin_students'),
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
      ],
    ]);

    await ctx.replyWithMarkdown(replyMsg, keyboard);
  } catch (err) {
    console.error('❌ [SetRole Error]:', err);
    await ctx.reply('⚠️ Failed to update user role in database.');
  }
};

/**
 * Handle individual user dossier and interactive role manager in Telegram
 */
const adminManageUserHandler = async (ctx, userId) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Administrator privileges required.');
  }

  try {
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return ctx.reply('❌ User not found in MongoDB Atlas.');
    }

    const cleanName = (targetUser.fullName || 'User').replace(/[_*`\[\]()~>#+=|{}.!-]/g, ' ');
    const cleanUsername = (targetUser.username || 'Not set').replace(/[`\\]/g, '');

    const statusBadge = targetUser.isBlocked ? '🔴 BLOCKED' : '🟢 ACTIVE';
    const roleLabels = {
      admin: '👑 Super Administrator',
      moderator: '🛡️ Moderator',
      user: '🎓 Student / User',
    };

    const dossierMsg = [
      `👤 *User Dossier & Role Management*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👤 *Full Name:* ${cleanName}`,
      `🏷️ *Username:* \`@${cleanUsername}\``,
      `🆔 *Telegram ID:* \`${targetUser.telegramId || 'N/A'}\``,
      `📧 *Email:* \`${targetUser.email || 'Not set'}\``,
      `🛡️ *Current Role:* *${roleLabels[targetUser.role] || (targetUser.role ? targetUser.role.toUpperCase() : 'USER')}*`,
      `📌 *Account Status:* ${statusBadge}`,
      `🌐 *Language:* \`${(targetUser.language || 'en').toUpperCase()}\``,
      `📅 *Joined:* ${targetUser.createdAt ? new Date(targetUser.createdAt).toLocaleDateString() : 'N/A'}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👇 *Select an action to change role or access status:*`,
    ].join('\n');

    const roleButtons = [];
    if (targetUser.role !== 'admin') {
      roleButtons.push(Markup.button.callback('👑 Set as Admin', `admin_setrole_${targetUser._id}_admin`));
    }
    if (targetUser.role !== 'moderator') {
      roleButtons.push(Markup.button.callback('🛡️ Set as Moderator', `admin_setrole_${targetUser._id}_moderator`));
    }
    if (targetUser.role !== 'user') {
      roleButtons.push(Markup.button.callback('🎓 Set as Student', `admin_setrole_${targetUser._id}_user`));
    }

    const keyboard = Markup.inlineKeyboard([
      roleButtons,
      [
        Markup.button.callback(
          targetUser.isBlocked ? '🟢 Unblock User' : '🔴 Block User',
          `admin_toggleblock_${targetUser._id}`
        ),
      ],
      [
        Markup.button.callback('👥 Back to Users List', 'admin_students'),
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
      ],
    ]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(dossierMsg, { parse_mode: 'Markdown', ...keyboard });
      } catch (e) {
        try {
          return await ctx.editMessageText(dossierMsg.replace(/[*`_]/g, ''), keyboard);
        } catch (e2) {}
      }
    }

    try {
      return await ctx.replyWithMarkdown(dossierMsg, keyboard);
    } catch (replyErr) {
      return await ctx.reply(dossierMsg.replace(/[*`_]/g, ''), keyboard);
    }
  } catch (err) {
    console.error('❌ [Admin Manage User Error]:', err);
    await ctx.reply('⚠️ Failed to load user dossier.');
  }
};

/**
 * Handle /adduser command (Admin only)
 * Syntax: /adduser <email> <password> [role] [fullName]
 */
const addUserCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.replyWithMarkdown('⛔ *Access Restricted:* Only administrators can register new users.');
  }

  const text = ctx.message?.text || '';
  const args = text.replace(/^\/adduser(@\w+)?\s*/i, '').trim();

  if (!args) {
    if (ctx.session) {
      ctx.session.step = 'admin_awaiting_adduser_email';
      delete ctx.session.addUserEmail;
      delete ctx.session.addUserPassword;
    }

    const promptMsg = [
      `👤 *Admin User Registration Wizard (Step 1/3)*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🕒 *System Time (ET):* \`${formatDateET(new Date())}\``,
      ``,
      `Please reply with the new user's *Email Address*:`,
      `_(e.g. newstudent@shelema.edu or teacher@shelema.org)_`,
      ``,
      `_Send /cancel to return to Admin Panel._`,
    ].join('\n');

    const cancelKb = Markup.inlineKeyboard([[Markup.button.callback('❌ Cancel', 'admin_panel')]]);

    return await ctx.replyWithMarkdown(promptMsg, cancelKb);
  }

  const parts = args.split(/\s+/);
  if (parts.length < 2) {
    return ctx.replyWithMarkdown(
      '⚠️ *Usage:* `/adduser <email> <password> [role]`\nExample: `/adduser student@shelema.edu mypass123 user`'
    );
  }

  const email = parts[0].toLowerCase().trim();
  const password = parts[1].trim();
  const role = (parts[2] || 'user').toLowerCase().trim();
  const fullName = parts.slice(3).join(' ') || '';

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return ctx.reply('⚠️ Please provide a valid email address.');
  }

  if (password.length < 4) {
    return ctx.reply('⚠️ Password must be at least 4 characters.');
  }

  const validRoles = ['user', 'moderator', 'admin'];
  const targetRole = validRoles.includes(role) ? role : 'user';

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      return ctx.replyWithMarkdown(`❌ A user account with email \`${email}\` is already registered.`);
    }

    const pendingTelegramId = `pending_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const nameParts = fullName.trim().split(/\s+/);

    const newUser = new User({
      telegramId: pendingTelegramId,
      email,
      role: targetRole,
      isAdmin: targetRole === 'admin',
      firstName: nameParts[0] || email.split('@')[0],
      lastName: nameParts.slice(1).join(' ') || '',
      language: 'en',
    });

    await newUser.setPassword(password); // Uses bcryptjs
    await newUser.save();

    logET('ADMIN_ADD_USER', `Admin ${ctx.user?.telegramId || 'admin'} registered user ${email} (${targetRole})`);

    const cleanName = (newUser.fullName || 'User').replace(/[_*`\[\]]/g, ' ');
    const successMsg = [
      `✅ *New User Account Registered Successfully!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🕒 *Registration Timestamp (ET):* \`${formatDateET(new Date())}\``,
      `👤 *Name:* ${cleanName}`,
      `📧 *Email:* \`${newUser.email}\``,
      `🛡️ *Assigned Role:* \`${newUser.role.toUpperCase()}\``,
      `🔑 *Password:* \`[Encrypted with bcrypt]\``,
      `🆔 *Temporary ID:* \`${newUser.telegramId}\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📌 *Instructions:*`,
      `The new user can now open @ShelemaSmartBot, click */start*, and log in with this email and password. Their Telegram account will link automatically.`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('👥 View Users List', 'admin_students'),
        Markup.button.callback('👑 Admin Panel', 'admin_panel'),
      ],
    ]);

    return await ctx.replyWithMarkdown(successMsg, keyboard);
  } catch (err) {
    console.error('❌ [AddUser Error]:', err);
    return ctx.reply('⚠️ Failed to save user to MongoDB.');
  }
};

/**
 * Handle conversational user registration steps in Telegram
 */
const adminAddUserTextHandler = async (ctx) => {
  const step = ctx.session?.step;
  const text = ctx.message?.text?.trim() || '';

  if (text === '/cancel' || text.toLowerCase() === 'cancel') {
    delete ctx.session.step;
    delete ctx.session.addUserEmail;
    delete ctx.session.addUserPassword;
    await ctx.reply('❌ User registration cancelled.');
    return adminPanelHandler(ctx);
  }

  if (step === 'admin_awaiting_adduser_email') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(text)) {
      return ctx.reply('⚠️ Please enter a valid email address (or /cancel):');
    }

    const existing = await User.findOne({ email: text.toLowerCase() });
    if (existing) {
      return ctx.reply(`⚠️ Email ${text} is already registered. Please enter a different email or /cancel:`);
    }

    ctx.session.addUserEmail = text.toLowerCase().trim();
    ctx.session.step = 'admin_awaiting_adduser_password';

    const promptPass = [
      `🔑 *Admin User Registration Wizard (Step 2/3)*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Account Email: \`${ctx.session.addUserEmail}\``,
      ``,
      `Please reply with a secure *Password* for this user (minimum 4 characters):`,
      `_(Send /cancel to return)_`,
    ].join('\n');

    return ctx.replyWithMarkdown(promptPass);
  }

  if (step === 'admin_awaiting_adduser_password') {
    if (text.length < 4) {
      return ctx.reply('⚠️ Password must be at least 4 characters long. Please try again:');
    }

    ctx.session.addUserPassword = text;
    ctx.session.step = 'admin_awaiting_adduser_role';

    const promptRole = [
      `🛡️ *Admin User Registration Wizard (Step 3/3)*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Account: \`${ctx.session.addUserEmail}\``,
      ``,
      `Please select the user's *Role*:`,
    ].join('\n');

    const roleKb = Markup.inlineKeyboard([
      [
        Markup.button.callback('🎓 Student / User', 'admin_adduser_role_user'),
        Markup.button.callback('🛡️ Moderator', 'admin_adduser_role_moderator'),
      ],
      [Markup.button.callback('👑 Super Administrator', 'admin_adduser_role_admin')],
      [Markup.button.callback('❌ Cancel', 'admin_panel')],
    ]);

    return ctx.replyWithMarkdown(promptRole, roleKb);
  }

  if (step === 'admin_awaiting_adduser_role') {
    const roleInput = text.toLowerCase();
    const validRoles = ['user', 'moderator', 'admin'];
    const chosenRole = validRoles.includes(roleInput) ? roleInput : 'user';

    const email = ctx.session.addUserEmail;
    const password = ctx.session.addUserPassword;

    delete ctx.session.step;
    delete ctx.session.addUserEmail;
    delete ctx.session.addUserPassword;

    const pendingTelegramId = `pending_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newUser = new User({
      telegramId: pendingTelegramId,
      email,
      role: chosenRole,
      isAdmin: chosenRole === 'admin',
      firstName: email.split('@')[0],
      language: 'en',
    });

    await newUser.setPassword(password); // Uses bcrypt
    await newUser.save();

    logET('ADMIN_ADD_USER', `Admin ${ctx.user?.telegramId || 'admin'} registered user ${email} (${chosenRole})`);

    const successMsg = [
      `✅ *New User Account Registered Successfully!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🕒 *Timestamp (ET):* \`${formatDateET(new Date())}\``,
      `📧 *Email:* \`${newUser.email}\``,
      `🛡️ *Role:* \`${newUser.role.toUpperCase()}\``,
      `🔑 *Password:* \`[Encrypted with bcrypt]\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    return ctx.replyWithMarkdown(
      successMsg,
      Markup.inlineKeyboard([[Markup.button.callback('👑 Admin Panel', 'admin_panel')]])
    );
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

  if (data === 'admin_panel' || data === 'admin') {
    return adminPanelHandler(ctx);
  }
  if (data === 'admin_adduser_prompt') {
    return addUserCommandHandler(ctx);
  }
  if (data.startsWith('admin_adduser_role_')) {
    const chosenRole = data.replace('admin_adduser_role_', '');
    if (ctx.session?.addUserEmail && ctx.session?.addUserPassword) {
      const email = ctx.session.addUserEmail;
      const password = ctx.session.addUserPassword;

      delete ctx.session.step;
      delete ctx.session.addUserEmail;
      delete ctx.session.addUserPassword;

      try {
        const pendingTelegramId = `pending_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const newUser = new User({
          telegramId: pendingTelegramId,
          email,
          role: chosenRole,
          isAdmin: chosenRole === 'admin',
          firstName: email.split('@')[0],
          language: 'en',
        });

        await newUser.setPassword(password); // Uses bcrypt
        await newUser.save();

        logET('ADMIN_ADD_USER', `Admin ${ctx.user?.telegramId || 'admin'} registered user ${email} (${chosenRole})`);

        const successMsg = [
          `✅ *New User Account Registered Successfully!*`,
          `━━━━━━━━━━━━━━━━━━━━━━━━━`,
          `🕒 *Timestamp (ET):* \`${formatDateET(new Date())}\``,
          `📧 *Email:* \`${newUser.email}\``,
          `🛡️ *Role:* \`${newUser.role.toUpperCase()}\``,
          `🔑 *Password:* \`[Encrypted with bcrypt]\``,
          `━━━━━━━━━━━━━━━━━━━━━━━━━`,
        ].join('\n');

        if (ctx.callbackQuery) {
          try {
            return await ctx.editMessageText(successMsg, {
              parse_mode: 'Markdown',
              ...Markup.inlineKeyboard([[Markup.button.callback('👑 Admin Panel', 'admin_panel')]]),
            });
          } catch (e) {}
        }
        return await ctx.replyWithMarkdown(successMsg);
      } catch (err) {
        console.error('❌ [AddUser Callback Error]:', err);
        return ctx.reply('⚠️ Failed to register user.');
      }
    }
    return adminPanelHandler(ctx);
  }
  if (data === 'admin_stats') {
    return statsCommandHandler(ctx);
  }
  if (data === 'admin_students' || data === 'admin_users') {
    return adminStudentsHandler(ctx);
  }
  if (data.startsWith('admin_manageuser_')) {
    const userId = data.replace('admin_manageuser_', '');
    return adminManageUserHandler(ctx, userId);
  }
  if (data.startsWith('admin_setrole_')) {
    const parts = data.replace('admin_setrole_', '').split('_');
    const userId = parts[0];
    const newRole = parts[1];
    if (userId && newRole && ['admin', 'moderator', 'user'].includes(newRole)) {
      try {
        const u = await User.findById(userId);
        if (u) {
          u.role = newRole;
          u.isAdmin = newRole === 'admin';
          await u.save();
        }
      } catch (e) {
        console.error('❌ [SetRole Callback Error]:', e);
      }
    }
    return adminManageUserHandler(ctx, userId);
  }
  if (data.startsWith('admin_toggleblock_')) {
    const userId = data.replace('admin_toggleblock_', '');
    try {
      const u = await User.findById(userId);
      if (u) {
        u.isBlocked = !u.isBlocked;
        await u.save();
      }
    } catch (e) {
      console.error('❌ [ToggleBlock Callback Error]:', e);
    }
    return adminManageUserHandler(ctx, userId);
  }
  if (data === 'admin_role_guide' || data === 'admin_promote_guide') {
    return adminPromoteGuideHandler(ctx);
  }
  if (data === 'admin_support' || data === 'admin_inbox') {
    return adminSupportInboxHandler(ctx);
  }
  if (data.startsWith('admin_view_conv_')) {
    const convId = data.replace('admin_view_conv_', '');
    return adminViewConversationHandler(ctx, convId);
  }
  if (data.startsWith('admin_reply_conv_')) {
    const convId = data.replace('admin_reply_conv_', '');
    return adminReplyConvHandler(ctx, convId);
  }
  if (data.startsWith('admin_resolve_conv_')) {
    const convId = data.replace('admin_resolve_conv_', '');
    return adminResolveConversationHandler(ctx, convId, 'resolved');
  }
  if (data.startsWith('admin_reopen_conv_')) {
    const convId = data.replace('admin_reopen_conv_', '');
    return adminResolveConversationHandler(ctx, convId, 'open');
  }
  if (data === 'admin_results') {
    return adminResultsHandler(ctx);
  }
  if (data === 'admin_switch_student') {
    return adminSwitchStudentHandler(ctx);
  }
  if (data === 'admin_createform_info') {
    return adminCreateFormInfoHandler(ctx);
  }
  if (data === 'admin_forms') {
    const { formsHandler } = require('./form.handler');
    return formsHandler(ctx);
  }

  // -------------------------------------------------------------
  // CS Education & Curriculum Management Callbacks
  // -------------------------------------------------------------
  if (data === 'admin_edu_hub') {
    return adminEduHubHandler(ctx);
  }
  if (data === 'admin_edu_courses') {
    return adminEduCoursesHandler(ctx);
  }
  if (data.startsWith('admin_del_course_')) {
    const courseId = data.replace('admin_del_course_', '');
    return adminDeleteCourseHandler(ctx, courseId);
  }
  if (data === 'admin_edu_resources') {
    return adminEduResourcesHandler(ctx);
  }
  if (data.startsWith('admin_del_res_')) {
    const resId = data.replace('admin_del_res_', '');
    return adminDeleteResourceHandler(ctx, resId);
  }
  if (data === 'admin_edu_addcourse_prompt') {
    if (ctx.session) ctx.session.step = 'admin_awaiting_addcourse';
    return ctx.replyWithMarkdown(
      `➕ *Add New Course to Curriculum*\n━━━━━━━━━━━━━━━━━━━━━━━━━\nPlease reply with the course details in this format:\n\`<Code> | <Title> | <Year/Grade 1-10> | <Semester 1-2> | [Credits] | [Level]\`\n\n*Levels:* \`grade_9_10\`, \`remedial\`, \`freshman\`, \`university\`\n*Example:*\n\`CoSc3051 | Artificial Intelligence | 3 | 2 | 3 | university\`\n\`MATH0901 | Mathematics Grade 9 | 9 | 1 | 4 | grade_9_10\`\n\nOr reply \`/cancel\` to abort.`,
      Markup.inlineKeyboard([[Markup.button.callback('⬅️ Education Admin Hub', 'admin_edu_hub')]])
    );
  }
  if (data === 'admin_edu_addvideo_prompt') {
    if (ctx.session) ctx.session.step = 'admin_awaiting_addvideo';
    return ctx.replyWithMarkdown(
      `🎥 *Add Video Tutorial Guide*\n━━━━━━━━━━━━━━━━━━━━━━━━━\nPlease reply with the video details in this format:\n\`<CourseCode> | <Title> | <YouTube or Video URL> | [Instructor] | [Mins]\`\n\n*Example:*\n\`CoSc2031 | Trees Masterclass | https://youtu.be/dQw4w9WgXcQ | Dr. Abebe | 45\`\n\n*Tip:* You can also send an MP4 video file directly to this chat!`,
      Markup.inlineKeyboard([[Markup.button.callback('⬅️ CS Admin Hub', 'admin_edu_hub')]])
    );
  }
  if (data === 'admin_edu_uploaddoc_prompt') {
    if (ctx.session) ctx.session.step = 'admin_awaiting_uploaddoc';
    return ctx.replyWithMarkdown(
      `📤 *Upload Document Guide*\n━━━━━━━━━━━━━━━━━━━━━━━━━\n1. Simply *attach and send* any \`.pdf\`, \`.docx\`, or \`.pptx\` file to this chat right now (with optional caption for title).\n2. Or reply with an online link:\n\`<CourseCode> | <Title> | <DocumentURL> | [Category]\`\n\n*Example:*\n\`CoSc2031 | Heaps & Trees Handout | https://t.me/ethio_cs/123 | lecture_notes\``,
      Markup.inlineKeyboard([[Markup.button.callback('⬅️ CS Admin Hub', 'admin_edu_hub')]])
    );
  }
  if (data === 'admin_edu_addexam_prompt') {
    if (ctx.session) ctx.session.step = 'admin_awaiting_addexam';
    return ctx.replyWithMarkdown(
      `📝 *Create Practice Exam Guide*\n━━━━━━━━━━━━━━━━━━━━━━━━━\nPlease reply with exam details:\n\`<CourseCode> | <Title> | <Type> | [TimeMins]\`\n\n*Types:* \`quiz\`, \`midterm\`, \`final\`, \`exit_exam\`, \`mock_exam\`\n*Example:*\n\`CoSc2031 | Data Structures Midterm | midterm | 60\`\n\n*Tip:* To upload a past paper PDF, attach it with caption "Past Exam".`,
      Markup.inlineKeyboard([[Markup.button.callback('⬅️ CS Admin Hub', 'admin_edu_hub')]])
    );
  }

  return adminPanelHandler(ctx);
};

// =========================================================================
// CS Education Bot Administration Suite (Courses, Files, Videos, Exams)
// =========================================================================

const downloadTelegramFile = async (fileUrl, destinationPath) => {
  const response = await axios({
    method: 'GET',
    url: fileUrl,
    responseType: 'stream',
  });
  return new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(destinationPath);
    response.data.pipe(writer);
    writer.on('finish', resolve);
    writer.on('error', reject);
  });
};

/**
 * 🎓 CS Education & Curriculum Admin Hub
 */
const adminEduHubHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try { await ctx.answerCbQuery(); } catch (e) {}
  }
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) {
    return ctx.reply('⛔ Administrator privileges required.');
  }

  const [totalUnis, totalCourses, totalDocs, totalVideos, totalExams] = await Promise.all([
    University.countDocuments(),
    Course.countDocuments(),
    LearningResource.countDocuments({ documentType: { $ne: 'video_tutorial' } }),
    LearningResource.countDocuments({
      $or: [{ documentType: 'video_tutorial' }, { fileFormat: 'youtube' }, { fileFormat: 'video' }],
    }),
    Assessment.countDocuments(),
  ]);

  const text = [
    `🎓 *CS Education & Curriculum Administrator Hub*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `📊 *Live Curriculum Catalog:*`,
    `• 🏛️ Universities: *${totalUnis}*`,
    `• 📚 Active Courses: *${totalCourses}*`,
    `• 📖 Documents & Handouts: *${totalDocs}*`,
    `• 🎥 Video Tutorials: *${totalVideos}*`,
    `• 📝 Practice Exams & Quizzes: *${totalExams}*`,
    ``,
    `⚡ *Administrative Fast Commands via Chat:*`,
    `• ➕ *Add Course:*`,
    `  \`/addcourse <Code> | <Title> | <Year> | <Sem> | [Credits]\``,
    `  _Example:_ \`/addcourse CoSc3051 | Artificial Intelligence | 3 | 2 | 3\``,
    ``,
    `• 🗑️ *Delete Course:*`,
    `  \`/deletecourse <Code>\` _(e.g. /deletecourse CoSc3051)_`,
    ``,
    `• 🎥 *Add Video Tutorial:*`,
    `  \`/addvideo <CourseCode> | <Title> | <URL> | [Instructor] | [Mins]\``,
    `  _Example:_ \`/addvideo CoSc2031 | Trees Masterclass | https://youtu.be/xyz | Dr. Abebe | 45\``,
    ``,
    `• 📤 *Upload Document / Past Exam File:*`,
    `  _Simply send any .pdf, .docx, or .pptx file directly to this chat!_`,
    `  _Or use:_ \`/uploaddoc <CourseCode> | <Title> | <URL>\``,
    ``,
    `• 📝 *Create Practice Exam:*`,
    `  \`/addexam <CourseCode> | <Title> | <quiz|midterm|final|exit_exam> | [TimeMins]\``,
    `  _Example:_ \`/addexam CoSc2031 | Data Structures Midterm | midterm | 60\``,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👇 *Quick Action Buttons:*`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('➕ Add New Course', 'admin_edu_addcourse_prompt'),
      Markup.button.callback('📚 View & Delete Courses', 'admin_edu_courses'),
    ],
    [
      Markup.button.callback('📤 Upload Document Guide', 'admin_edu_uploaddoc_prompt'),
      Markup.button.callback('🎥 Add Video Guide', 'admin_edu_addvideo_prompt'),
    ],
    [
      Markup.button.callback('📝 Add Exam Guide', 'admin_edu_addexam_prompt'),
      Markup.button.callback('📂 Manage Learning Files', 'admin_edu_resources'),
    ],
    [
      Markup.button.callback('👑 Admin Panel', 'admin_panel'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  return await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Browse courses with inline delete buttons
 */
const adminEduCoursesHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try { await ctx.answerCbQuery(); } catch (e) {}
  }
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  const courses = await Course.find()
    .sort({ academicYear: 1, semester: 1, courseCode: 1 })
    .limit(15)
    .lean();

  if (courses.length === 0) {
    return ctx.reply('No courses found.');
  }

  let text = `📚 *CS Curricula Courses Management*\nShowing latest courses. Tap 🗑️ to delete:\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  courses.forEach((c) => {
    text += `• \`${c.courseCode}\` — *${c.title}* (Y${c.academicYear}S${c.semester}, ${c.creditHours}cr)\n`;
  });

  const buttons = courses.slice(0, 8).map((c) => [
    Markup.button.callback(`📚 ${c.courseCode}`, `edu_set_course_${c._id}`),
    Markup.button.callback(`🗑️ Del ${c.courseCode}`, `admin_del_course_${c._id}`),
  ]);

  buttons.push([
    Markup.button.callback('➕ Add New Course', 'admin_edu_addcourse_prompt'),
    Markup.button.callback('⬅️ CS Admin Hub', 'admin_edu_hub'),
  ]);

  const keyboard = Markup.inlineKeyboard(buttons);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  return await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Delete course from Telegram button
 */
const adminDeleteCourseHandler = async (ctx, courseId) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  try {
    const course = await Course.findById(courseId);
    if (!course) {
      return ctx.reply('⚠️ Course not found.');
    }
    const code = course.courseCode;
    await Promise.all([
      LearningResource.deleteMany({ course: course._id }),
      Assessment.deleteMany({ course: course._id }),
      Course.findByIdAndDelete(courseId),
    ]);
    await ctx.answerCbQuery(`Deleted ${code}`);
    return adminEduCoursesHandler(ctx);
  } catch (err) {
    return ctx.reply('❌ Failed to delete course: ' + err.message);
  }
};

/**
 * Browse resources with inline delete buttons
 */
const adminEduResourcesHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try { await ctx.answerCbQuery(); } catch (e) {}
  }
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  const resources = await LearningResource.find()
    .populate('course', 'courseCode')
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  let text = `📂 *Learning Resources & Videos Catalog*\nShowing latest uploaded materials. Tap 🗑️ to delete:\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  if (resources.length === 0) {
    text += `No uploaded files or videos yet.\n`;
  } else {
    resources.forEach((r, idx) => {
      const typeLabel = r.documentType === 'video_tutorial' ? '🎥 Video' : `📄 ${r.fileFormat.toUpperCase()}`;
      text += `${idx + 1}. *${r.title}* [${r.course?.courseCode || 'CS'}]\n   🏷️ ${typeLabel} | ID: \`${r._id}\`\n\n`;
    });
  }

  const buttons = resources.map((r) => [
    Markup.button.callback(
      `🗑️ Delete: ${r.title.slice(0, 20)}...`,
      `admin_del_res_${r._id}`
    ),
  ]);

  buttons.push([
    Markup.button.callback('📤 Upload Document', 'admin_edu_uploaddoc_prompt'),
    Markup.button.callback('🎥 Add Video', 'admin_edu_addvideo_prompt'),
  ]);
  buttons.push([
    Markup.button.callback('⬅️ CS Admin Hub', 'admin_edu_hub'),
    Markup.button.callback('👑 Admin Panel', 'admin_panel'),
  ]);

  const keyboard = Markup.inlineKeyboard(buttons);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  return await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Delete resource from Telegram button
 */
const adminDeleteResourceHandler = async (ctx, resId) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  try {
    const r = await LearningResource.findById(resId);
    if (!r) return ctx.reply('⚠️ Resource not found.');

    if (r.fileUrl && r.fileUrl.startsWith('/uploads/education/')) {
      const filename = path.basename(r.fileUrl);
      const filePath = path.join(uploadDir, filename);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) {}
      }
    }

    await LearningResource.findByIdAndDelete(resId);
    await ctx.answerCbQuery('Deleted resource');
    return adminEduResourcesHandler(ctx);
  } catch (err) {
    return ctx.reply('❌ Failed to delete resource: ' + err.message);
  }
};

/**
 * Handle /addcourse command
 */
const addCourseCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  const rawText = ctx.message?.text || '';
  const args = rawText.replace(/^\/addcourse(@\w+)?\s*/i, '').trim();

  if (!args) {
    if (ctx.session) ctx.session.step = 'admin_awaiting_addcourse';
    return ctx.replyWithMarkdown(
      `📚 *Add Course to Education Curriculum*\n━━━━━━━━━━━━━━━━━━━━━━━━━\nPlease reply with the course details in this format:\n\`<Code> | <Title> | <Year/Grade 1-10> | <Semester 1-2> | [Credits] | [Level]\`\n\n*Levels:* \`grade_9_10\`, \`remedial\`, \`freshman\`, \`university\`\n*Example:*\n\`CoSc3051 | Artificial Intelligence | 3 | 2 | 3 | university\`\n\nOr reply \`/cancel\` to abort.`
    );
  }

  const parts = args.split('|').map((p) => p.trim());
  if (parts.length < 4) {
    return ctx.replyWithMarkdown(
      `⚠️ *Invalid Format.*\nUsage: \`/addcourse <Code> | <Title> | <Year/Grade> | <Semester> | [Credits] | [Level]\`\nExample: \`/addcourse CoSc3051 | Artificial Intelligence | 3 | 2 | 3 | university\``
    );
  }

  const courseCode = parts[0].toUpperCase();
  const title = parts[1];
  const academicYear = parseInt(parts[2], 10) || 1;
  const semester = parseInt(parts[3], 10) || 1;
  const creditHours = parts[4] ? parseInt(parts[4], 10) : 3;
  const rawLevel = (parts[5] || '').toLowerCase();
  const educationLevel = ['grade_9_10', 'remedial', 'freshman', 'university'].includes(rawLevel)
    ? rawLevel
    : academicYear === 9 || academicYear === 10
    ? 'grade_9_10'
    : 'university';

  try {
    let university = await University.findOne();
    if (ctx.user?.selectedUniversity) {
      const u = await University.findById(ctx.user.selectedUniversity);
      if (u) university = u;
    }

    if (!university) {
      university = await University.create({
        name: 'Addis Ababa University',
        shortCode: 'AAU',
        location: 'Addis Ababa',
        verificationStatus: 'verified',
      });
    }

    let program = await Program.findOne({ university: university._id });
    if (!program) {
      program = await Program.create({
        name: 'Computer Science',
        code: 'CS',
        degreeLevel: 'BSc',
        department: 'Department of Computer Science',
        durationYears: 4,
        university: university._id,
        curriculumVersion: 'Ethiopian Harmonized Modular Curriculum',
        verificationStatus: 'verified',
      });
    }

    const course = await Course.create({
      title,
      courseCode,
      educationLevel,
      academicYear,
      semester,
      creditHours,
      ects: creditHours + 2,
      university: university._id,
      program: program._id,
      verificationStatus: 'verified',
      verifiedBy: ctx.user?._id,
      verifiedAt: new Date(),
    });

    const successText = [
      `✅ *Course Added Successfully!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📚 *Code:* \`${course.courseCode}\``,
      `🏷️ *Title:* *${course.title}*`,
      `🏛️ *University:* ${university.name} (${university.shortCode})`,
      `📅 *Schedule:* Year ${course.academicYear}, Semester ${course.semester}`,
      `⚡ *Credits:* ${course.creditHours} Credit Hours (${course.ects} ECTS)`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('📚 View Courses', 'admin_edu_courses')],
      [Markup.button.callback('🎓 CS Admin Hub', 'admin_edu_hub')],
    ]);

    return ctx.replyWithMarkdown(successText, keyboard);
  } catch (err) {
    return ctx.reply('❌ Failed to add course: ' + err.message);
  }
};

/**
 * Handle /deletecourse command
 */
const deleteCourseCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  const rawText = ctx.message?.text || '';
  const code = rawText.replace(/^\/deletecourse(@\w+)?\s*/i, '').trim().toUpperCase();

  if (!code) {
    return ctx.replyWithMarkdown('⚠️ *Usage:* `/deletecourse <CourseCode>`\nExample: `/deletecourse CoSc3051`');
  }

  try {
    const course = await Course.findOne({ courseCode: new RegExp('^' + code + '$', 'i') });
    if (!course) {
      return ctx.reply(`⚠️ Course with code \`${code}\` not found.`);
    }

    await Promise.all([
      LearningResource.deleteMany({ course: course._id }),
      Assessment.deleteMany({ course: course._id }),
      Course.findByIdAndDelete(course._id),
    ]);

    return ctx.replyWithMarkdown(
      `🗑️ *Course Deleted Successfully:*\nCourse \`${course.courseCode}\` (*${course.title}*) and all its materials have been removed from the platform.`,
      Markup.inlineKeyboard([[Markup.button.callback('📚 View Courses', 'admin_edu_courses')]])
    );
  } catch (err) {
    return ctx.reply('❌ Failed to delete course: ' + err.message);
  }
};

/**
 * Handle /addvideo command
 */
const addVideoCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  const rawText = ctx.message?.text || '';
  const args = rawText.replace(/^\/addvideo(@\w+)?\s*/i, '').trim();

  if (!args) {
    if (ctx.session) ctx.session.step = 'admin_awaiting_addvideo';
    return ctx.replyWithMarkdown(
      `🎥 *Add Video Tutorial to CS Center*\n━━━━━━━━━━━━━━━━━━━━━━━━━\nPlease reply with video tutorial details in this format:\n\`<CourseCode> | <Title> | <YouTube or Video URL> | [Instructor] | [DurationMins]\`\n\n*Example:*\n\`CoSc2031 | Trees & Heaps Masterclass | https://youtu.be/dQw4w9WgXcQ | Dr. Gemechu | 45\`\n\nOr reply \`/cancel\` to abort.`
    );
  }

  const parts = args.split('|').map((p) => p.trim());
  if (parts.length < 3) {
    return ctx.replyWithMarkdown(
      `⚠️ *Invalid Format.*\nUsage: \`/addvideo <CourseCode> | <Title> | <VideoURL> | [Instructor] | [Duration]\`\nExample: \`/addvideo CoSc2031 | Trees Masterclass | https://youtu.be/123 | Dr. Abebe | 45\``
    );
  }

  const courseCode = parts[0].toUpperCase();
  const title = parts[1];
  const videoUrl = parts[2];
  const instructorName = parts[3] || 'Lecturer';
  const durationMinutes = parts[4] ? parseInt(parts[4], 10) : 0;

  try {
    const course = await Course.findOne({ courseCode: new RegExp('^' + courseCode + '$', 'i') });
    if (!course) {
      return ctx.reply(`⚠️ Course \`${courseCode}\` not found. Please create course first via /addcourse.`);
    }

    const isYT = /youtu\.?be/i.test(videoUrl);
    const fileFormat = isYT ? 'youtube' : 'video';

    const resource = await LearningResource.create({
      title,
      description: `Video Tutorial for ${course.title} (${course.courseCode}) by ${instructorName}`,
      university: course.university,
      program: course.program,
      course: course._id,
      academicYear: course.academicYear,
      semester: course.semester,
      documentType: 'video_tutorial',
      fileFormat,
      fileUrl: videoUrl,
      videoUrl,
      instructorName,
      durationMinutes,
      originalFileName: title,
      sourceUrl: videoUrl,
      sourceDocument: `Video Lecture by ${instructorName}`,
      provenanceType: isYT ? 'youtube_channel' : 'admin_uploaded',
      verificationStatus: 'verified',
      uploadedBy: ctx.user?._id || course.university,
      verifiedAt: new Date(),
    });

    const replyMsg = [
      `🎥 *Video Tutorial Published Successfully!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `▶️ *Title:* *${resource.title}*`,
      `📚 *Course:* \`${course.courseCode}\` — ${course.title}`,
      `👨‍🏫 *Instructor:* ${instructorName}`,
      `⏱️ *Duration:* ${durationMinutes || 'Standard'} mins`,
      `🔗 [Click here to Watch Video](${videoUrl})`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Students can now watch this in the Web Dashboard or under /education!`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.url('▶️ Open Video', videoUrl)],
      [Markup.button.callback('🎓 CS Admin Hub', 'admin_edu_hub')],
    ]);

    return ctx.replyWithMarkdown(replyMsg, keyboard);
  } catch (err) {
    return ctx.reply('❌ Failed to add video tutorial: ' + err.message);
  }
};

/**
 * Handle /uploaddoc command (link mode)
 */
const uploadDocCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  const rawText = ctx.message?.text || '';
  const args = rawText.replace(/^\/uploaddoc(@\w+)?\s*/i, '').trim();

  if (!args) {
    if (ctx.session) ctx.session.step = 'admin_awaiting_uploaddoc';
    return ctx.replyWithMarkdown(
      `📄 *Upload / Add Learning Document Link*\n━━━━━━━━━━━━━━━━━━━━━━━━━\nReply with document details in this format:\n\`<CourseCode> | <Title> | <Document URL> | [Category]\`\n\n*Categories:* \`lecture_notes\`, \`student_handout\`, \`past_exam\`, \`lab_manual\`\n*Example:*\n\`CoSc2031 | Trees & Heaps Notes | https://t.me/ethio_cs/123 | lecture_notes\`\n\n*Tip:* You can also simply attach and send any document file (.pdf, .docx, .pptx) directly to this chat!`
    );
  }

  const parts = args.split('|').map((p) => p.trim());
  if (parts.length < 3) {
    return ctx.replyWithMarkdown(
      `⚠️ *Invalid Format.*\nUsage: \`/uploaddoc <CourseCode> | <Title> | <DocumentURL> | [Category]\``
    );
  }

  const courseCode = parts[0].toUpperCase();
  const title = parts[1];
  const fileUrl = parts[2];
  const documentType = parts[3] || 'lecture_notes';

  try {
    const course = await Course.findOne({ courseCode: new RegExp('^' + courseCode + '$', 'i') });
    if (!course) {
      return ctx.reply(`⚠️ Course \`${courseCode}\` not found.`);
    }

    const ext = path.extname(fileUrl).replace('.', '').toLowerCase() || 'pdf';

    const resource = await LearningResource.create({
      title,
      description: `Learning material for ${course.title} (${course.courseCode})`,
      university: course.university,
      program: course.program,
      course: course._id,
      academicYear: course.academicYear,
      semester: course.semester,
      documentType,
      fileFormat: ['pdf', 'doc', 'docx', 'ppt', 'pptx'].includes(ext) ? ext : 'pdf',
      fileUrl,
      originalFileName: title,
      sourceUrl: fileUrl,
      sourceDocument: fileUrl.includes('t.me') ? `Telegram Channel (${fileUrl})` : 'Online Document',
      provenanceType: 'official_university',
      verificationStatus: 'verified',
      uploadedBy: ctx.user?._id || course.university,
      verifiedAt: new Date(),
    });

    return ctx.replyWithMarkdown(
      `✅ *Document Published to CS Education Center!*\n📄 *${resource.title}*\n📚 Course: \`${course.courseCode}\`\n🏷️ Type: \`${documentType}\``,
      Markup.inlineKeyboard([[Markup.button.callback('🎓 CS Admin Hub', 'admin_edu_hub')]])
    );
  } catch (err) {
    return ctx.reply('❌ Failed to publish document: ' + err.message);
  }
};

/**
 * Handle /addexam command
 */
const addExamCommandHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return ctx.reply('⛔ Administrator privileges required.');

  const rawText = ctx.message?.text || '';
  const args = rawText.replace(/^\/addexam(@\w+)?\s*/i, '').trim();

  if (!args) {
    if (ctx.session) ctx.session.step = 'admin_awaiting_addexam';
    return ctx.replyWithMarkdown(
      `📝 *Create Practice Exam / Quiz*\n━━━━━━━━━━━━━━━━━━━━━━━━━\nPlease reply with exam details in this format:\n\`<CourseCode> | <Title> | <Type> | [TimeMins]\`\n\n*Types:* \`quiz\`, \`midterm\`, \`final\`, \`exit_exam\`, \`mock_exam\`\n*Example:*\n\`CoSc2031 | Data Structures Midterm Examination | midterm | 60\`\n\nOr reply \`/cancel\` to abort.`
    );
  }

  const parts = args.split('|').map((p) => p.trim());
  if (parts.length < 3) {
    return ctx.replyWithMarkdown(
      `⚠️ *Invalid Format.*\nUsage: \`/addexam <CourseCode> | <Title> | <Type> | [TimeMins]\`\nExample: \`/addexam CoSc2031 | DS Midterm 2026 | midterm | 60\``
    );
  }

  const courseCode = parts[0].toUpperCase();
  const title = parts[1];
  const assessmentType = parts[2].toLowerCase();
  const timeLimitMinutes = parts[3] ? parseInt(parts[3], 10) : 30;

  try {
    const course = await Course.findOne({ courseCode: new RegExp('^' + courseCode + '$', 'i') });
    if (!course) {
      return ctx.reply(`⚠️ Course \`${courseCode}\` not found.`);
    }

    const assessment = await Assessment.create({
      title,
      instructions: `Practice assessment for ${course.title} (${course.courseCode})`,
      university: course.university,
      program: course.program,
      course: course._id,
      academicYear: course.academicYear,
      semester: course.semester,
      assessmentType,
      timeLimitMinutes,
      difficulty: 'intermediate',
      verificationStatus: 'verified',
      createdBy: ctx.user?._id || course.university,
    });

    const replyMsg = [
      `📝 *Interactive Assessment Created!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🏆 *Title:* *${assessment.title}*`,
      `📚 *Course:* \`${course.courseCode}\` — ${course.title}`,
      `⏱️ *Time Limit:* ${assessment.timeLimitMinutes} minutes`,
      `🏷️ *Type:* \`${assessment.assessmentType.toUpperCase()}\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Students can now practice this in /education or the Web Dashboard!`,
    ].join('\n');

    return ctx.replyWithMarkdown(
      replyMsg,
      Markup.inlineKeyboard([[Markup.button.callback('🎓 CS Admin Hub', 'admin_edu_hub')]])
    );
  } catch (err) {
    return ctx.reply('❌ Failed to create assessment: ' + err.message);
  }
};

/**
 * Handle document attachments sent directly by Admin to Telegram
 */
const adminDocumentHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return; // Ignore non-admin document uploads

  const doc = ctx.message?.document;
  if (!doc) return;

  const caption = (ctx.message?.caption || '').trim();
  const fileName = doc.file_name || 'document.pdf';
  const ext = path.extname(fileName).replace('.', '').toLowerCase();

  await ctx.reply('⏳ *Processing and ingesting document file...*', { parse_mode: 'Markdown' });

  try {
    // 1. Get direct download link from Telegram
    const fileLink = await ctx.telegram.getFileLink(doc.file_id);
    const downloadUrl = fileLink.href || String(fileLink);

    // 2. Save file locally into uploads/education
    const cleanBase = path.basename(fileName, path.extname(fileName)).replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e6);
    const savedFileName = `${cleanBase}-${uniqueSuffix}.${ext || 'pdf'}`;
    const destinationPath = path.join(uploadDir, savedFileName);

    await downloadTelegramFile(downloadUrl, destinationPath);

    // 3. Resolve course
    let course = null;
    if (ctx.user?.selectedCourse) {
      course = await Course.findById(ctx.user.selectedCourse);
    }
    if (!course) {
      course = await Course.findOne().sort({ createdAt: -1 });
    }

    if (!course) {
      return ctx.reply('⚠️ Please create at least one course first via /addcourse before uploading documents.');
    }

    // 4. Create LearningResource in MongoDB
    const docType = ctx.session?.step === 'admin_awaiting_exam_upload' ? 'past_exam' : 'lecture_notes';
    const resource = await LearningResource.create({
      title: caption || fileName.replace(/\.[^.]+$/, '').replace(/[_.-]/g, ' '),
      description: `Official course material for ${course.title} (${course.courseCode}) uploaded via Telegram by Administrator`,
      university: course.university,
      program: course.program,
      course: course._id,
      academicYear: course.academicYear,
      semester: course.semester,
      documentType: docType,
      fileFormat: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt'].includes(ext) ? ext : 'pdf',
      fileUrl: `/uploads/education/${savedFileName}`,
      originalFileName: fileName,
      fileSizeBytes: doc.file_size || 0,
      mimeType: doc.mime_type || 'application/pdf',
      sourceDocument: `Telegram Admin Upload (@${ctx.from?.username || 'admin'})`,
      provenanceType: 'official_university',
      verificationStatus: 'verified',
      uploadedBy: ctx.user?._id || course.university,
      verifiedAt: new Date(),
    });

    delete ctx.session?.step;

    const successText = [
      `✅ *Document Uploaded & Published to CS Education Center!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📄 *File:* *${fileName}*`,
      `🏷️ *Title:* *${resource.title}*`,
      `📚 *Course:* \`${course.courseCode}\` — ${course.title}`,
      `📦 *Size:* \`${(doc.file_size / 1024).toFixed(1)} KB\` | Format: \`${(ext || 'pdf').toUpperCase()}\``,
      `📂 *Category:* \`${docType}\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `✨ Instantly available on Telegram (/materials) and the Web Dashboard.`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('📂 View Learning Files', 'admin_edu_resources')],
      [Markup.button.callback('🎓 CS Admin Hub', 'admin_edu_hub')],
    ]);

    return ctx.replyWithMarkdown(successText, keyboard);
  } catch (err) {
    console.error('❌ [Admin Document Upload Error]:', err);
    return ctx.reply('❌ Failed to upload document: ' + err.message);
  }
};

/**
 * Handle video media sent directly by Admin to Telegram
 */
const adminVideoMediaHandler = async (ctx) => {
  const isAuthorized = await verifyAdminAccess(ctx);
  if (!isAuthorized) return;

  const video = ctx.message?.video;
  if (!video) return;

  const caption = (ctx.message?.caption || '').trim();
  await ctx.reply('⏳ *Processing and downloading video lecture...*', { parse_mode: 'Markdown' });

  try {
    const fileLink = await ctx.telegram.getFileLink(video.file_id);
    const downloadUrl = fileLink.href || String(fileLink);

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e6);
    const savedFileName = `lecture-video-${uniqueSuffix}.mp4`;
    const destinationPath = path.join(uploadDir, savedFileName);

    await downloadTelegramFile(downloadUrl, destinationPath);

    let course = null;
    if (ctx.user?.selectedCourse) {
      course = await Course.findById(ctx.user.selectedCourse);
    }
    if (!course) {
      course = await Course.findOne().sort({ createdAt: -1 });
    }

    if (!course) {
      return ctx.reply('⚠️ Please create at least one course first via /addcourse.');
    }

    const durationMins = video.duration ? Math.round(video.duration / 60) : 0;
    const resource = await LearningResource.create({
      title: caption || `Video Lecture: ${course.title}`,
      description: `Video lecture for ${course.title} (${course.courseCode})`,
      university: course.university,
      program: course.program,
      course: course._id,
      academicYear: course.academicYear,
      semester: course.semester,
      documentType: 'video_tutorial',
      fileFormat: 'mp4',
      fileUrl: `/uploads/education/${savedFileName}`,
      videoUrl: `/uploads/education/${savedFileName}`,
      instructorName: ctx.from?.first_name || 'Admin Lecturer',
      durationMinutes: durationMins,
      originalFileName: savedFileName,
      fileSizeBytes: video.file_size || 0,
      mimeType: 'video/mp4',
      sourceDocument: `Telegram Video Upload (@${ctx.from?.username || 'admin'})`,
      provenanceType: 'official_university',
      verificationStatus: 'verified',
      uploadedBy: ctx.user?._id || course.university,
      verifiedAt: new Date(),
    });

    return ctx.replyWithMarkdown(
      `🎥 *Video Tutorial Published to CS Education Center!*\n\n▶️ *Title:* *${resource.title}*\n📚 *Course:* \`${course.courseCode}\` — ${course.title}\n⏱️ *Duration:* ${durationMins} mins\n📦 *Size:* \`${(video.file_size / (1024 * 1024)).toFixed(1)} MB\``,
      Markup.inlineKeyboard([[Markup.button.callback('🎓 CS Admin Hub', 'admin_edu_hub')]])
    );
  } catch (err) {
    return ctx.reply('❌ Failed to upload video: ' + err.message);
  }
};

/**
 * Conversational text wizard for CS Education Admin actions
 */
const adminEduTextHandler = async (ctx) => {
  const step = ctx.session?.step;
  if (!step || !step.startsWith('admin_awaiting_')) return false;

  const rawText = ctx.message?.text?.trim() || '';
  if (rawText === '/cancel') {
    delete ctx.session.step;
    await ctx.reply('❌ Action cancelled.');
    return adminEduHubHandler(ctx);
  }

  if (step === 'admin_awaiting_addcourse') {
    delete ctx.session.step;
    ctx.message.text = `/addcourse ${rawText}`;
    return addCourseCommandHandler(ctx);
  }

  if (step === 'admin_awaiting_addvideo') {
    delete ctx.session.step;
    ctx.message.text = `/addvideo ${rawText}`;
    return addVideoCommandHandler(ctx);
  }

  if (step === 'admin_awaiting_uploaddoc') {
    delete ctx.session.step;
    ctx.message.text = `/uploaddoc ${rawText}`;
    return uploadDocCommandHandler(ctx);
  }

  if (step === 'admin_awaiting_addexam') {
    delete ctx.session.step;
    ctx.message.text = `/addexam ${rawText}`;
    return addExamCommandHandler(ctx);
  }

  return false;
};

module.exports = {
  adminPanelHandler,
  createFormCommandHandler,
  statsCommandHandler,
  promoteCommandHandler,
  setRoleCommandHandler,
  adminManageUserHandler,
  adminActionHandler,
  adminStudentsHandler,
  adminSupportInboxHandler,
  adminResultsHandler,
  adminSwitchStudentHandler,
  adminCreateFormInfoHandler,
  adminPromoteGuideHandler,
  addUserCommandHandler,
  adminAddUserTextHandler,
  adminReplyTextHandler,
  adminEduHubHandler,
  adminEduCoursesHandler,
  adminDeleteCourseHandler,
  adminEduResourcesHandler,
  adminDeleteResourceHandler,
  addCourseCommandHandler,
  deleteCourseCommandHandler,
  addVideoCommandHandler,
  uploadDocCommandHandler,
  addExamCommandHandler,
  adminDocumentHandler,
  adminVideoMediaHandler,
  adminEduTextHandler,
};
