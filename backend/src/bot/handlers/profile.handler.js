/**
 * Handle /profile command
 */
const profileHandler = async (ctx) => {
  if (!ctx.user) {
    return ctx.reply('Profile information is currently unavailable.');
  }

  const u = ctx.user;
  const t = ctx.t;

  const langNames = {
    om: '🌳 Afaan Oromo',
    am: '🇪🇹 አማርኛ',
    en: '🇬🇧 English',
  };

  const message = [
    t('profileTitle'),
    `━━━━━━━━━━━━━━━━━━━`,
    `🏷️ *${t('name')}:* ${u.fullName}`,
    `👤 *${t('username')}:* ${u.username ? '@' + u.username : t('notSet')}`,
    `🆔 *${t('telegramId')}:* \`${u.telegramId}\``,
    `🌐 *${t('language')}:* ${langNames[u.language] || u.language}`,
    `🛡️ *${t('role')}:* \`${u.role.toUpperCase()}\``,
    `⚽ *${t('favouriteClub')}:* ${u.favouriteClub || t('notSet')}`,
    `━━━━━━━━━━━━━━━━━━━`,
  ].join('\n');

  await ctx.replyWithMarkdown(message);
};

module.exports = profileHandler;
