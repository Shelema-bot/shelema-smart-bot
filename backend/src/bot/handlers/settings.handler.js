const { Markup } = require('telegraf');
const User = require('../../models/User');

/**
 * Handle /settings command & Settings Menu
 */
const settingsHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const telegramId = String(ctx.from?.id || '');
  let u = ctx.user;
  if (!u && telegramId) {
    u = await User.findOne({ telegramId });
  }

  if (!u) {
    return ctx.reply('⚠️ Please register or log in before managing account settings.');
  }

  const langNames = {
    om: '🌳 Afaan Oromo',
    am: '🇪🇹 አማርኛ',
    en: '🇬🇧 English',
  };

  const cleanName = (u.fullName || 'User').replace(/[_*`\[\]]/g, ' ');
  const cleanUsername = (u.username || 'Not set').replace(/[_*`\[\]]/g, ' ');

  const text = [
    `⚙️ *Account Settings & Preferences*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👤 *Name:* ${cleanName}`,
    `🏷️ *Username:* @${cleanUsername}`,
    `🆔 *Telegram ID:* \`${u.telegramId}\``,
    `📧 *Email:* ${u.email ? `\`${u.email}\`` : '⚠️ _Not set yet_'}`,
    `🔑 *Password:* ${u.passwordHash ? '•••••••• _(Active)_' : '⚠️ _Not set yet_'}`,
    `🛡️ *Role:* \`${u.role.toUpperCase()}\``,
    `🌐 *Language:* ${langNames[u.language] || u.language}`,
    `🔔 *Football Alerts:* ${u.footballAlertsEnabled ? '🔔 *Active*' : '🔕 *Muted*'}`,
    `⚽ *Favourite Club:* ${u.favouriteClub ? u.favouriteClub.replace(/[_*`\[\]]/g, ' ') : '_Not set_'}`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👇 *Tap an option below to update your profile or security:*`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🔑 Set / Change Password', 'settings_password'),
      Markup.button.callback('📧 Set / Update Email', 'settings_email'),
    ],
    [
      Markup.button.callback('👤 Edit Profile Name', 'settings_name'),
      Markup.button.callback('⚽ Favourite Club', 'settings_club'),
    ],
    [
      Markup.button.callback('🌐 Change Language', 'menu_language'),
      Markup.button.callback(
        u.footballAlertsEnabled ? '🔕 Mute Match Alerts' : '🔔 Enable Match Alerts',
        'settings_toggle_alerts'
      ),
    ],
    [
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
      Markup.button.callback('🚪 Log Out', 'auth_logout'),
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
 * Handle settings_* callbacks
 */
const settingsCallbackHandler = async (ctx) => {
  const data = ctx.callbackQuery?.data || '';
  try {
    await ctx.answerCbQuery();
  } catch (e) {}

  if (data === 'settings_password') {
    if (ctx.session) ctx.session.step = 'settings_awaiting_new_password';
    const msg = [
      `🔑 *Set / Change Password*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Please reply with your new password (minimum 4 characters).`,
      ``,
      `_This password will be securely hashed and allows you to log in anytime with your email._`,
      `_Send /cancel to return to Settings._`,
    ].join('\n');

    const cancelKb = Markup.inlineKeyboard([[Markup.button.callback('❌ Cancel', 'settings_cancel')]]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(msg, { parse_mode: 'Markdown', ...cancelKb });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(msg, cancelKb);
  }

  if (data === 'settings_email') {
    if (ctx.session) ctx.session.step = 'settings_awaiting_email';
    const msg = [
      `📧 *Set / Update Email Address*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Please reply with your email address (e.g. \`student@shelema.edu\` or \`user@gmail.com\`).`,
      ``,
      `_Send /cancel to return to Settings._`,
    ].join('\n');

    const cancelKb = Markup.inlineKeyboard([[Markup.button.callback('❌ Cancel', 'settings_cancel')]]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(msg, { parse_mode: 'Markdown', ...cancelKb });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(msg, cancelKb);
  }

  if (data === 'settings_name') {
    if (ctx.session) ctx.session.step = 'settings_awaiting_name';
    const msg = [
      `👤 *Edit Profile Name*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Please reply with your updated Full Name (e.g. \`Abebe Bikila\`).`,
      ``,
      `_Send /cancel to return to Settings._`,
    ].join('\n');

    const cancelKb = Markup.inlineKeyboard([[Markup.button.callback('❌ Cancel', 'settings_cancel')]]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(msg, { parse_mode: 'Markdown', ...cancelKb });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(msg, cancelKb);
  }

  if (data === 'settings_club') {
    if (ctx.session) ctx.session.step = 'settings_awaiting_club';
    const msg = [
      `⚽ *Set Favourite Football Club*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Please reply with your favourite team (e.g. \`Arsenal\`, \`Real Madrid\`, \`St. George\`).`,
      ``,
      `_Send /cancel to return to Settings._`,
    ].join('\n');

    const cancelKb = Markup.inlineKeyboard([[Markup.button.callback('❌ Cancel', 'settings_cancel')]]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(msg, { parse_mode: 'Markdown', ...cancelKb });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(msg, cancelKb);
  }

  if (data === 'settings_toggle_alerts') {
    const telegramId = String(ctx.from?.id || '');
    let u = ctx.user;
    if (!u && telegramId) {
      u = await User.findOne({ telegramId });
    }
    if (u) {
      u.footballAlertsEnabled = !u.footballAlertsEnabled;
      await u.save();
      ctx.user = u;
    }
    return settingsHandler(ctx);
  }

  if (data === 'settings_cancel' || data === 'settings_main') {
    if (ctx.session) delete ctx.session.step;
    return settingsHandler(ctx);
  }

  return settingsHandler(ctx);
};

/**
 * Handle user text replies during conversational settings updates
 */
const settingsTextHandler = async (ctx) => {
  const step = ctx.session?.step;
  const text = ctx.message?.text?.trim() || '';

  if (text === '/cancel' || text.toLowerCase() === 'cancel') {
    delete ctx.session.step;
    await ctx.reply('❌ Settings update cancelled.');
    return settingsHandler(ctx);
  }

  const telegramId = String(ctx.from?.id || '');
  let u = ctx.user;
  if (!u && telegramId) {
    u = await User.findOne({ telegramId });
  }

  if (!u) {
    delete ctx.session.step;
    return ctx.reply('⚠️ User session not found. Please run /start.');
  }

  if (step === 'settings_awaiting_new_password') {
    if (text.length < 4) {
      return ctx.reply('⚠️ Password must be at least 4 characters long. Please try again or send /cancel:');
    }
    u.setPassword(text);
    await u.save();
    ctx.user = u;
    delete ctx.session.step;

    await ctx.replyWithMarkdown(
      `✅ *Password Configured Successfully!*\nYour account password has been updated. You can now log into the bot or dashboard using your email and password.`
    );
    return settingsHandler(ctx);
  }

  if (step === 'settings_awaiting_email') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(text)) {
      return ctx.reply('⚠️ Please enter a valid email address (e.g. user@gmail.com) or send /cancel:');
    }
    u.email = text.toLowerCase().trim();
    await u.save();
    ctx.user = u;
    delete ctx.session.step;

    await ctx.replyWithMarkdown(
      `✅ *Email Address Saved!*\nYour profile email is set to \`${u.email}\`.`
    );
    return settingsHandler(ctx);
  }

  if (step === 'settings_awaiting_name') {
    const parts = text.split(/\s+/);
    u.firstName = parts[0] || '';
    u.lastName = parts.slice(1).join(' ') || '';
    await u.save();
    ctx.user = u;
    delete ctx.session.step;

    await ctx.replyWithMarkdown(
      `✅ *Profile Name Updated!*\nName set to: *${u.fullName}*`
    );
    return settingsHandler(ctx);
  }

  if (step === 'settings_awaiting_club') {
    u.favouriteClub = text.trim();
    await u.save();
    ctx.user = u;
    delete ctx.session.step;

    await ctx.replyWithMarkdown(
      `✅ *Favourite Club Saved!*\nClub set to: *${u.favouriteClub}*`
    );
    return settingsHandler(ctx);
  }

  delete ctx.session.step;
  return settingsHandler(ctx);
};

module.exports = {
  settingsHandler,
  settingsCallbackHandler,
  settingsTextHandler,
};
