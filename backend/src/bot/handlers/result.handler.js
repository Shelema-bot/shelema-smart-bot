const { Markup } = require('telegraf');
const Result = require('../../models/Result');

/**
 * Handle "Check Result" command or button click
 * Prompts student to enter University ID or Email
 */
const checkResultPromptHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  if (ctx.session) {
    ctx.session.step = 'awaiting_result_query';
  }

  const promptText = [
    `🎓 *Student Academic Grade Report Desk*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `You can quickly look up your official semester course grades, GPA, and academic status here.`,
    ``,
    `✍️ *Please enter your University Student ID or Email:*`,
    `• Example ID: \`RU/1234/16\` or \`UGR/1234/15\``,
    `• Example Email: \`student@haramaya.edu.et\``,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `_Send your ID or email as a reply below:_`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('❌ Cancel', 'result_cancel'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(promptText, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
        ...keyboard,
      });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(promptText, {
    disable_web_page_preview: true,
    ...keyboard,
  });
};

/**
 * Handle Cancel Result Lookup
 */
const resultCancelHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery('Result check cancelled');
    } catch (e) {}
  }

  if (ctx.session) {
    delete ctx.session.step;
  }

  const text = '❌ *Result lookup cancelled.*\n\nYou can check your grades anytime from the CS Education Center or Main Menu.';
  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🎓 CS Education', 'menu_edu'),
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
 * Handle text input when student submits their Student ID or Email
 */
const resultQueryTextHandler = async (ctx) => {
  const rawQuery = ctx.message?.text?.trim() || '';
  if (!rawQuery) return;

  if (ctx.session) {
    delete ctx.session.step;
  }

  // Clean query for matching
  const sanitized = rawQuery.replace(/[^a-zA-Z0-9@._/-]/g, '');
  const isEmail = sanitized.includes('@');

  let filter;
  if (isEmail) {
    filter = { email: sanitized.toLowerCase() };
  } else {
    const escaped = sanitized.replace('/', '\\/');
    filter = {
      $or: [
        { studentId: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { email: sanitized.toLowerCase() },
      ],
    };
  }

  try {
    const result = await Result.findOne(filter).sort({ createdAt: -1 }).lean();

    // 1. Result NOT found -> Polite error handling
    if (!result) {
      const cleanInput = rawQuery.replace(/[_*`\[\]]/g, ' ');
      const notFoundMsg = [
        `⚠️ *No result found for this email/ID.*`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `We could not locate an official grade report matching:`,
        `> \`${cleanInput}\``,
        ``,
        `*Please verify:*`,
        `1. Check your student ID format (e.g. \`RU/1234/16\`).`,
        `2. Ensure you entered the email address registered with the university.`,
        `3. If your semester grades have not been uploaded yet, please check with the faculty administration.`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      ].join('\n');

      const keyboard = Markup.inlineKeyboard([
        [
          Markup.button.callback('🔄 Try Again', 'menu_result'),
          Markup.button.callback('💬 Contact Admin', 'menu_support'),
        ],
        [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
      ]);

      return await ctx.replyWithMarkdown(notFoundMsg, keyboard);
    }

    // 2. Result FOUND -> Format professional grade report
    const cleanStudentName = (result.fullName || 'Student').replace(/[_*`\[\]]/g, ' ');
    const cleanUni = (result.university || 'Haramaya University').replace(/[_*`\[\]]/g, ' ');
    const cleanDept = (result.department || 'Computer Science').replace(/[_*`\[\]]/g, ' ');
    const cleanSem = (result.semester || 'Semester 1').replace(/[_*`\[\]]/g, ' ');

    const coursesList = (result.courses || [])
      .map((c, i) => {
        const cCode = (c.courseCode || `COURSE ${i + 1}`).replace(/[_*`\[\]]/g, ' ');
        const cName = (c.courseName || '').replace(/[_*`\[\]]/g, ' ');
        return `• *${cCode}:* ${cName}\n   ↳ Credits: \`${c.creditHours}\` | Grade: *${c.grade}*`;
      })
      .join('\n');

    const gpaFormatted = typeof result.gpa === 'number' ? result.gpa.toFixed(2) : String(result.gpa);
    const cgpaFormatted = typeof result.cgpa === 'number' ? result.cgpa.toFixed(2) : gpaFormatted;
    const cleanStatus = (result.status || 'PROMOTED').toUpperCase();

    const reportMsg = [
      `🎓 *Official University Academic Grade Report*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👤 *Student Name:* ${cleanStudentName}`,
      `🆔 *University ID:* \`${result.studentId}\``,
      `📧 *Email:* ${result.email || 'Not recorded'}`,
      `🏛️ *Institution:* ${cleanUni}`,
      `📚 *Program:* ${cleanDept}`,
      `📅 *Term:* ${result.academicYear || '2025/2026'} | *${cleanSem}*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📊 *Course Breakdown & Grades:*`,
      coursesList || 'No courses listed.',
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🏆 *Semester GPA:* \`${gpaFormatted}\``,
      `📈 *Cumulative CGPA:* \`${cgpaFormatted}\``,
      `📌 *Academic Standing:* \`${cleanStatus}\``,
      result.remarks ? `💬 *Remarks:* _${result.remarks.replace(/[_*`\[\]]/g, ' ')}_\n` : '',
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `_Report verified from official department registrar database._`,
    ].filter(Boolean).join('\n');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('🔍 Check Another Result', 'menu_result'),
        Markup.button.callback('🎓 CS Education', 'menu_edu'),
      ],
      [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
    ]);

    await ctx.replyWithMarkdown(reportMsg, keyboard);
  } catch (err) {
    console.error('❌ [Result Query Error]:', err);
    await ctx.reply('⚠️ Database error while retrieving academic results. Please try again later.');
  }
};

module.exports = {
  checkResultPromptHandler,
  resultCancelHandler,
  resultQueryTextHandler,
};
