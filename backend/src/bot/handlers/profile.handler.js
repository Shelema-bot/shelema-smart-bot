const { Markup } = require('telegraf');

/**
 * Handle /profile command
 */
const profileHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  if (!ctx.user) {
    return ctx.reply('Profile information is currently unavailable.');
  }

  const u = ctx.user;
  const t = ctx.t;
  const isAdmin = u.role === 'admin' || u.isAdmin === true;

  const langNames = {
    om: '🌳 Afaan Oromo',
    am: '🇪🇹 አማርኛ',
    en: '🇬🇧 English',
  };

  const roleText = isAdmin ? '`ADMINISTRATOR & STUDENT (DUAL ACCESS)`' : `\`${u.role.toUpperCase()}\``;

  const profileLines = [
    t ? t('profileTitle') : '👤 *User Profile*',
    `━━━━━━━━━━━━━━━━━━━`,
    `🏷️ *${t ? t('name') : 'Name'}:* ${u.fullName}`,
    `👤 *${t ? t('username') : 'Username'}:* ${u.username ? '@' + u.username : (t ? t('notSet') : 'Not set')}`,
    `🆔 *${t ? t('telegramId') : 'Telegram ID'}:* \`${u.telegramId}\``,
    `🌐 *${t ? t('language') : 'Language'}:* ${langNames[u.language] || u.language}`,
    `🛡️ *${t ? t('role') : 'Role'}:* ${roleText}`,
  ];

  if (isAdmin) {
    profileLines.push(`👑 *Admin Privilege:* Full root permissions, form creator, student management & support inbox`);
    profileLines.push(`🎓 *Student Persona:* Unrestricted access to take exams, AI CS tutor, curriculum materials & capstones`);
  }

  if (u.favouriteClub) {
    profileLines.push(`⚽ *${t ? t('favouriteClub') : 'Favourite Club'}:* ${u.favouriteClub}`);
  }

  profileLines.push(`━━━━━━━━━━━━━━━━━━━`);

  const keyboardButtons = [];
  if (isAdmin) {
    keyboardButtons.push([
      Markup.button.callback('👑 Admin Control Panel', 'admin_panel'),
      Markup.button.callback('🎓 Student CS Center', 'menu_edu'),
    ]);
  } else {
    keyboardButtons.push([
      Markup.button.callback('🎓 CS Education Center', 'menu_edu'),
      Markup.button.callback('📊 Check Result', 'menu_result'),
    ]);
  }
  keyboardButtons.push([
    Markup.button.callback('⚙️ Settings', 'menu_settings'),
    Markup.button.callback('🌐 Change Language', 'menu_language'),
  ]);
  keyboardButtons.push([
    Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    Markup.button.callback('🚪 Log Out', 'auth_logout'),
  ]);

  const keyboard = Markup.inlineKeyboard(keyboardButtons);
  const message = profileLines.join('\n');

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(message, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(message, keyboard);
};

module.exports = profileHandler;
