const { Markup } = require('telegraf');
const Form = require('../../models/Form');
const FormSubmission = require('../../models/FormSubmission');

/**
 * Handle /forms command or "Dynamic Forms" button click
 */
const formsHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  // Clear stale in-progress form filling state
  if (ctx.session?.formState && ctx.session?.step !== 'filling_form') {
    delete ctx.session.formState;
  }

  try {
    const activeForms = await Form.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    if (!activeForms || activeForms.length === 0) {
      const emptyText = [
        `📋 *Dynamic Form Center*`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `There are currently no active surveys or dynamic forms published by administrators.`,
        ``,
        `Administrators can publish new surveys, event registrations, or questionnaires via the /createform command or React Dashboard.`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      ].join('\n');

      const emptyKeyboard = Markup.inlineKeyboard([
        [Markup.button.callback('🎓 CS Education', 'menu_edu')],
        [Markup.button.callback('⬅️ Main Menu', 'menu_main')],
      ]);

      if (ctx.callbackQuery) {
        try {
          await ctx.editMessageText(emptyText, { parse_mode: 'Markdown', ...emptyKeyboard });
          return;
        } catch (e) {}
      }
      return await ctx.replyWithMarkdown(emptyText, emptyKeyboard);
    }

    const text = [
      `📋 *Dynamic Form Center*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Select an active form below to complete and submit your response directly in Telegram:`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const buttons = activeForms.map((f) => [
      Markup.button.callback(`📝 ${f.title}`, `form_view_${f._id}`),
    ]);

    buttons.push([Markup.button.callback('⬅️ Main Menu', 'menu_main')]);

    const keyboard = Markup.inlineKeyboard(buttons);

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {}
    }

    await ctx.replyWithMarkdown(text, keyboard);
  } catch (err) {
    console.error('❌ [Forms Handler Error]:', err);
    await ctx.reply('⚠️ Failed to load dynamic forms. Please try again later.');
  }
};

/**
 * Render prompt and keyboard for current question or submit if complete
 */
const renderFormStep = async (ctx, editMessage = false) => {
  const state = ctx.session?.formState;
  if (!state || !Array.isArray(state.fields)) {
    if (ctx.session) delete ctx.session.step;
    return;
  }

  if (state.currentIndex >= state.fields.length) {
    return finalizeFormSubmission(ctx);
  }

  const field = state.fields[state.currentIndex];
  const cleanTitle = (state.title || 'Form').replace(/[_*`\[\]]/g, ' ');
  const cleanLabel = (field.label || `Question ${state.currentIndex + 1}`).replace(/[_*`\[\]]/g, ' ');

  const prompt = [
    `📝 *${cleanTitle}*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `*Question ${state.currentIndex + 1} of ${state.fields.length}:*`,
    `❓ *${cleanLabel}* ${field.required ? '*(Required)*' : '*(Optional)*'}`,
    field.placeholder ? `💡 _Hint: ${field.placeholder}_` : '',
    '',
    field.options && field.options.length > 0
      ? `👇 _Select an option below or type your response:_`
      : `✍️ _Please type your answer below:_`,
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
  ]
    .filter(Boolean)
    .join('\n');

  const buttons = [];
  if (Array.isArray(field.options) && field.options.length > 0) {
    for (let i = 0; i < field.options.length; i += 2) {
      const row = [Markup.button.callback(field.options[i], `form_opt_${i}`)];
      if (field.options[i + 1]) {
        row.push(Markup.button.callback(field.options[i + 1], `form_opt_${i + 1}`));
      }
      buttons.push(row);
    }
  }

  buttons.push([Markup.button.callback('❌ Cancel Form', 'form_cancel')]);
  const keyboard = Markup.inlineKeyboard(buttons);

  if (editMessage && ctx.callbackQuery) {
    try {
      await ctx.editMessageText(prompt, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }
  return await ctx.replyWithMarkdown(prompt, keyboard);
};

/**
 * Finalize form submission, persist to MongoDB Atlas, and send receipt
 */
const finalizeFormSubmission = async (ctx) => {
  const state = ctx.session?.formState;
  if (!state) return;

  try {
    const submission = await FormSubmission.create({
      form: state.formId,
      user: ctx.user ? ctx.user._id : undefined,
      telegramId: String(ctx.from.id),
      telegramUsername: ctx.from.username || '',
      fullName: ctx.user ? ctx.user.fullName : ctx.from.first_name || 'Telegram User',
      answers: state.answers,
    });

    await Form.findByIdAndUpdate(state.formId, { $inc: { submissionsCount: 1 } });
    console.log(`✅ [Form] Submission #${submission._id} recorded for form "${state.title}" from ${ctx.from.id}`);

    const cleanTitle = (state.title || 'Form').replace(/[_*`\[\]]/g, ' ');

    const successMsg = [
      `🎉 *Form Submitted Successfully!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Thank you! Your response to *${cleanTitle}* has been submitted to the administration.`,
      '',
      `🧾 *Receipt ID:* \`${submission._id}\``,
      `⏰ *Timestamp:* ${new Date().toLocaleString()}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('📋 View Other Forms', 'menu_forms'),
        Markup.button.callback('🎛️ Main Menu', 'menu_main'),
      ],
      [Markup.button.callback('🎓 CS Education', 'menu_edu')],
    ]);

    delete ctx.session.step;
    delete ctx.session.formState;

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(successMsg, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {}
    }
    await ctx.replyWithMarkdown(successMsg, keyboard);
  } catch (err) {
    console.error('❌ [Form Submission Error]:', err);
    delete ctx.session.step;
    delete ctx.session.formState;
    await ctx.reply('⚠️ Failed to save form submission to database. Please try again later.');
  }
};

/**
 * Handle form_* inline callbacks
 */
const formCallbackHandler = async (ctx) => {
  const data = ctx.callbackQuery?.data || '';
  try {
    await ctx.answerCbQuery();
  } catch (e) {}

  // 1. Cancel form filling
  if (data === 'form_cancel') {
    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.formState;
    }
    const cancelText = '❌ *Form filling cancelled.*\n\nYou can access active forms anytime from the Dynamic Forms menu.';
    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('📋 Back to Forms', 'menu_forms')],
      [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
    ]);

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(cancelText, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {}
    }
    return await ctx.replyWithMarkdown(cancelText, keyboard);
  }

  // 2. View Form Details
  if (data.startsWith('form_view_')) {
    const formId = data.replace('form_view_', '').trim();
    try {
      const form = await Form.findById(formId).lean();
      if (!form) {
        return ctx.reply('⚠️ Form not found or has been removed by administrators.');
      }

      const cleanTitle = (form.title || 'Form').replace(/[_*`\[\]]/g, ' ');
      const cleanDesc = (form.description || 'No description provided.').replace(/[_*`\[\]]/g, ' ');

      const fieldList = (form.fields || [])
        .map((f, i) => `${i + 1}. *${f.label}* ${f.required ? '_(Required)_' : '_(Optional)_'}`)
        .join('\n');

      const detailText = [
        `📋 *${cleanTitle}*`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━`,
        cleanDesc,
        '',
        `📌 *Questions / Fields (${form.fields ? form.fields.length : 0}):*`,
        fieldList || 'No specific questions configured.',
        '━━━━━━━━━━━━━━━━━━━━━━━━━',
      ].join('\n');

      const keyboard = Markup.inlineKeyboard([
        [Markup.button.callback('✍️ Start Filling Form', `form_fill_${form._id}`)],
        [Markup.button.callback('⬅️ Back to Forms', 'menu_forms')],
      ]);

      if (ctx.callbackQuery) {
        try {
          await ctx.editMessageText(detailText, { parse_mode: 'Markdown', ...keyboard });
          return;
        } catch (e) {}
      }
      return await ctx.replyWithMarkdown(detailText, keyboard);
    } catch (err) {
      console.error('❌ [Form View Error]:', err);
      return ctx.reply('⚠️ Could not load form details.');
    }
  }

  // 3. Option Selection Click
  if (data.startsWith('form_opt_')) {
    const optIdx = parseInt(data.replace('form_opt_', ''), 10);
    const state = ctx.session?.formState;
    if (state && Array.isArray(state.fields)) {
      const currentField = state.fields[state.currentIndex];
      if (currentField && Array.isArray(currentField.options) && currentField.options[optIdx] !== undefined) {
        state.answers[currentField.name] = currentField.options[optIdx];
        state.currentIndex += 1;
        return renderFormStep(ctx, true);
      }
    }
  }

  // 4. Start Filling Form
  if (data.startsWith('form_fill_')) {
    const formId = data.replace('form_fill_', '').trim();
    try {
      const form = await Form.findById(formId).lean();
      if (!form || !form.isActive) {
        return ctx.reply('⚠️ This form is no longer accepting submissions.');
      }

      if (!form.fields || form.fields.length === 0) {
        return ctx.reply('⚠️ This form has no input fields configured.');
      }

      if (ctx.session) {
        ctx.session.step = 'filling_form';
        ctx.session.formState = {
          formId: String(form._id),
          title: form.title,
          fields: form.fields,
          currentIndex: 0,
          answers: {},
        };
      }

      return renderFormStep(ctx, true);
    } catch (err) {
      console.error('❌ [Form Fill Init Error]:', err);
      return ctx.reply('⚠️ Could not start form filling.');
    }
  }

  return formsHandler(ctx);
};

/**
 * Handle conversational user text input during active form filling
 */
const formTextHandler = async (ctx) => {
  const state = ctx.session?.formState;
  if (!state || !Array.isArray(state.fields)) {
    if (ctx.session) delete ctx.session.step;
    return;
  }

  const userText = ctx.message?.text?.trim() || '';
  const currentField = state.fields[state.currentIndex];

  if (!currentField) {
    delete ctx.session.step;
    delete ctx.session.formState;
    return;
  }

  // Store user's response
  state.answers[currentField.name] = userText;
  state.currentIndex += 1;

  // Advance to next question or finalize
  return renderFormStep(ctx, false);
};

module.exports = {
  formsHandler,
  formCallbackHandler,
  formTextHandler,
  renderFormStep,
  finalizeFormSubmission,
};
