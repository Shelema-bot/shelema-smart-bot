/**
 * Handle /help command
 */
const helpHandler = async (ctx) => {
  const t = ctx.t;
  const message = [t('helpTitle'), '\n' + t('helpCommands')].join('\n');
  await ctx.replyWithMarkdown(message);
};

module.exports = helpHandler;
