const { Markup } = require('telegraf');
const University = require('../../models/education/University');
const Course = require('../../models/education/Course');
const LearningResource = require('../../models/education/LearningResource');
const Assessment = require('../../models/education/Assessment');
const Question = require('../../models/education/Question');
const Project = require('../../models/education/Project');
const StudentProgress = require('../../models/education/StudentProgress');
const aiTutorService = require('../../services/aiTutor.service');

const LEVEL_LABELS = {
  grade_9_10: '🏫 Grade 9-10 (Secondary)',
  remedial: '📘 Remedial Program',
  freshman: '🎓 Freshman Program',
  university: '🏛️ University CS (Years 1-4)',
};

const formatYearLabel = (level, year, semester) => {
  if (!year && !level) return '';
  if (level === 'grade_9_10' || year === 9 || year === 10) {
    return `Grade ${year || '9-10'}${semester ? `, Semester ${semester}` : ''}`;
  }
  if (level === 'remedial') {
    return `Remedial${semester ? `, Semester ${semester}` : ''}`;
  }
  if (level === 'freshman') {
    return `Freshman${semester ? `, Semester ${semester}` : ''}`;
  }
  return `Year ${year}${semester ? `, Semester ${semester}` : ''}`;
};

/**
 * Main /education command
 */
const educationHandler = async (ctx) => {
  const t = ctx.t;
  const user = ctx.user;

  let selectionInfo = '';
  if (user && user.educationLevel) {
    selectionInfo += `\n🎯 *Class / Track:* ${LEVEL_LABELS[user.educationLevel] || user.educationLevel}`;
  }
  if (user && user.selectedUniversity) {
    const uni = await University.findById(user.selectedUniversity).lean();
    if (uni) {
      selectionInfo += `\n🏛️ *Institution:* ${uni.name} (${uni.shortCode})`;
    }
  }
  if (user && (user.academicYear || user.educationLevel === 'remedial' || user.educationLevel === 'freshman')) {
    const yrText = formatYearLabel(user.educationLevel, user.academicYear, user.semester);
    if (yrText) {
      selectionInfo += `\n📅 *Level / Term:* ${yrText}`;
    }
  }
  if (user && user.selectedCourse) {
    const course = await Course.findById(user.selectedCourse).lean();
    if (course) {
      selectionInfo += `\n📚 *Active Subject:* ${course.title} (\`${course.courseCode}\`)`;
    }
  }

  const message = [
    t ? t('educationWelcome') : '🎓 *Ethiopian Education Center (Grade 9-10, Remedial, Freshman & CS)*',
    selectionInfo,
    '\nChoose a section below to navigate:',
  ].join('\n');

  const keyboardButtons = [
    [
      Markup.button.callback('🎯 Select Class / Level', 'edu_levels'),
      Markup.button.callback('🏛️ Select University', 'edu_unis'),
    ],
    [
      Markup.button.callback('📅 Grade / Year & Sem', 'edu_year_prompt'),
      Markup.button.callback('📚 Subjects & Courses', 'edu_courses'),
    ],
    [
      Markup.button.callback('📖 Learning Documents', 'edu_materials'),
      Markup.button.callback('📝 Exam Practice & Quizzes', 'edu_practice'),
    ],
    [
      Markup.button.callback('💻 Worked Projects', 'edu_projects'),
      Markup.button.callback('🤖 Ask AI Tutor', 'edu_tutor_info'),
    ],
    [
      Markup.button.callback('📊 My Quiz Progress', 'edu_progress'),
      Markup.button.callback('📊 Check Exam Result', 'menu_result'),
    ],
  ];

  if (user?.role === 'admin' || user?.isAdmin) {
    keyboardButtons.push([
      Markup.button.callback('👑 Admin Control Panel', 'admin_panel'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ]);
  } else {
    keyboardButtons.push([
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ]);
  }

  const keyboard = Markup.inlineKeyboard(keyboardButtons);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(message, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {
      // Fallback to reply
    }
  }

  await ctx.replyWithMarkdown(message, keyboard);
};

/**
 * /universities command: Step 1 of Cascading Flow
 */
const universitiesHandler = async (ctx) => {
  const universities = await University.find({ verificationStatus: 'verified' })
    .sort({ name: 1 })
    .lean();

  if (universities.length === 0) {
    return ctx.reply('No universities found.');
  }

  const buttons = universities.map((u) => [
    Markup.button.callback(`🏛️ ${u.name} (${u.shortCode})`, `edu_set_uni_${u._id}`),
  ]);

  buttons.push([Markup.button.callback('⬅️ Education Menu', 'edu_menu')]);

  const text = '🏛️ *Verified Ethiopian Universities*\nSelect your university to configure your curriculum:';
  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, Markup.inlineKeyboard(buttons));
};

/**
 * Select Education Class / Level (Grade 9-10, Remedial, Freshman, University)
 */
const levelsHandler = async (ctx) => {
  const text = [
    '🎯 *Select Your Education Class / Level*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Choose your academic track to browse tailored subjects, notes, quizzes, and AI tutoring:',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🏫 Grade 9-10 (High School)', 'edu_set_level_grade_9_10'),
    ],
    [
      Markup.button.callback('📘 Remedial Program', 'edu_set_level_remedial'),
      Markup.button.callback('🎓 Freshman Program', 'edu_set_level_freshman'),
    ],
    [
      Markup.button.callback('🏛️ University CS (Years 1-4)', 'edu_set_level_university'),
    ],
    [Markup.button.callback('⬅️ Education Menu', 'edu_menu')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Step 2 of Cascading Flow: Select Grade / Academic Year
 */
const yearPromptHandler = async (ctx, uniName = '') => {
  const level = ctx.user?.educationLevel;

  if (level === 'grade_9_10') {
    const text = '🏫 *Select Your Grade Level (Secondary School)*:\n\nChoose Grade 9 or Grade 10 to view subjects, study notes, and quizzes:';
    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('9️⃣ Grade 9', 'edu_set_year_9'),
        Markup.button.callback('🔟 Grade 10', 'edu_set_year_10'),
      ],
      [
        Markup.button.callback('🎯 Change Class / Level', 'edu_levels'),
        Markup.button.callback('⬅️ Menu', 'edu_menu'),
      ],
    ]);
    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(text, keyboard);
  }

  if (level === 'remedial' || level === 'freshman') {
    return semesterPromptHandler(ctx, 1);
  }

  const text = `📅 *Select Your Grade / Academic Year*${uniName ? ` for ${uniName}` : ''}:\n\nSelect Grade 9-10, Remedial, Freshman, or University Year 1-4:`;

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('9️⃣ Grade 9', 'edu_set_year_9'),
      Markup.button.callback('🔟 Grade 10', 'edu_set_year_10'),
    ],
    [
      Markup.button.callback('📘 Remedial', 'edu_set_level_remedial'),
      Markup.button.callback('🎓 Freshman', 'edu_set_level_freshman'),
    ],
    [
      Markup.button.callback('1️⃣ Year 1 (CS)', 'edu_set_year_1'),
      Markup.button.callback('2️⃣ Year 2 (Sophomore)', 'edu_set_year_2'),
    ],
    [
      Markup.button.callback('3️⃣ Year 3 (Junior)', 'edu_set_year_3'),
      Markup.button.callback('4️⃣ Year 4 (Senior / Exit)', 'edu_set_year_4'),
    ],
    [
      Markup.button.callback('🏛️ Change University', 'edu_unis'),
      Markup.button.callback('⬅️ Menu', 'edu_menu'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Step 3 of Cascading Flow: Select Semester (1 or 2)
 */
const semesterPromptHandler = async (ctx, year = 1) => {
  const level = ctx.user?.educationLevel;
  const label =
    level === 'grade_9_10' || year === 9 || year === 10
      ? `Grade ${year}`
      : level === 'remedial'
      ? 'Remedial Program'
      : level === 'freshman'
      ? 'Freshman Program'
      : `Year ${year}`;

  const text = `🗓️ *Select Semester for ${label}*:\n\nPlease select the semester you want to browse:`;

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('1️⃣ Semester 1', 'edu_set_sem_1'),
      Markup.button.callback('2️⃣ Semester 2', 'edu_set_sem_2'),
    ],
    [
      Markup.button.callback('🎯 Change Class / Level', 'edu_levels'),
      Markup.button.callback('📅 Change Grade / Year', 'edu_year_prompt'),
    ],
    [Markup.button.callback('⬅️ Menu', 'edu_menu')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * /courses command: Step 4 of Cascading Flow (Shows courses for selected Class/Year & Semester)
 */
const coursesHandler = async (ctx) => {
  const filter = {};
  let uniObj = null;
  const level = ctx.user?.educationLevel;

  if (level) {
    filter.educationLevel = level;
  }

  if (ctx.user && ctx.user.selectedUniversity && (!level || level === 'university')) {
    filter.university = ctx.user.selectedUniversity;
    uniObj = await University.findById(ctx.user.selectedUniversity).lean();
  }

  if (ctx.user && ctx.user.academicYear) {
    filter.academicYear = ctx.user.academicYear;
  }

  if (ctx.user && ctx.user.semester) {
    filter.semester = ctx.user.semester;
  }

  let courses = await Course.find(filter)
    .sort({ academicYear: 1, semester: 1, courseCode: 1 })
    .lean();

  // If no courses matched with semester filter on national tracks, relax semester filter
  if (courses.length === 0 && filter.semester && level && level !== 'university') {
    const relaxed = { ...filter };
    delete relaxed.semester;
    courses = await Course.find(relaxed)
      .sort({ academicYear: 1, semester: 1, courseCode: 1 })
      .lean();
  }

  if (courses.length === 0) {
    const text = 'ℹ️ No subjects found matching your current selection.\nPlease choose your Class / Level or Grade / Year first:';
    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('🎯 Select Class / Level', 'edu_levels')],
      [Markup.button.callback('🏛️ Select University', 'edu_unis')],
      [Markup.button.callback('📅 Select Grade / Year', 'edu_year_prompt')],
      [Markup.button.callback('⬅️ Education Menu', 'edu_menu')],
    ]);
    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(text, keyboard);
      } catch (e) {}
    }
    return ctx.reply(text, keyboard);
  }

  const yearSemLabel = formatYearLabel(level, ctx.user?.academicYear, ctx.user?.semester) || 'All Levels';
  const uniLabel =
    level && level !== 'university'
      ? LEVEL_LABELS[level]
      : uniObj
      ? `${uniObj.name} (${uniObj.shortCode})`
      : 'Harmonized Curriculum';

  const buttons = courses.map((c) => {
    const tag =
      c.educationLevel === 'grade_9_10'
        ? `G${c.academicYear}S${c.semester}`
        : c.educationLevel === 'remedial'
        ? `REM-S${c.semester}`
        : c.educationLevel === 'freshman'
        ? `FRSH-S${c.semester}`
        : `Y${c.academicYear}S${c.semester}`;
    return [
      Markup.button.callback(
        `📚 [${tag}] ${c.courseCode} - ${c.title.slice(0, 24)}`,
        `edu_set_course_${c._id}`
      ),
    ];
  });

  buttons.push([
    Markup.button.callback('🎯 Class / Level', 'edu_levels'),
    Markup.button.callback('📅 Grade / Year', 'edu_year_prompt'),
  ]);
  buttons.push([Markup.button.callback('⬅️ Education Menu', 'edu_menu')]);

  const text = `📚 *Courses & Subjects*\n🏷️ *Track:* ${uniLabel}\n📅 *Catalog:* ${yearSemLabel}\n\nSelect a subject to access its learning documents, quizzes, and AI tutor:`;

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, Markup.inlineKeyboard(buttons));
};

/**
 * /materials command: Step 5 with Document Format Selection (PDF, PPT, DOC)
 */
const materialsHandler = async (ctx, format = 'all') => {
  let filter = { isPublic: true };
  let headerNote = '';

  if (ctx.user && ctx.user.selectedCourse) {
    filter.course = ctx.user.selectedCourse;
    const crs = await Course.findById(ctx.user.selectedCourse).lean();
    if (crs) {
      headerNote = `📖 *Course Documents for ${crs.title} (\`${crs.courseCode}\`)*\n\n`;
    }
  } else if (ctx.user && ctx.user.educationLevel && ctx.user.educationLevel !== 'university') {
    filter.educationLevel = ctx.user.educationLevel;
    headerNote = `📖 *Verified Materials for ${LEVEL_LABELS[ctx.user.educationLevel]}*\n\n`;
  } else if (ctx.user && ctx.user.selectedUniversity) {
    filter.university = ctx.user.selectedUniversity;
    const uni = await University.findById(ctx.user.selectedUniversity).lean();
    if (uni) {
      headerNote = `📖 *Verified Materials for ${uni.name} (${uni.shortCode})*\n\n`;
    }
  }

  if (!headerNote) {
    headerNote = '📖 *Verified Ethiopian Education Learning Documents*\n\n';
  }

  // Format filtering (ppt/pptx, doc/docx, pdf, video/youtube, exam)
  if (format && format !== 'all') {
    if (format === 'ppt') {
      filter.fileFormat = { $in: ['ppt', 'pptx'] };
    } else if (format === 'doc') {
      filter.fileFormat = { $in: ['doc', 'docx'] };
    } else if (format === 'video') {
      filter.$or = [
        { fileFormat: { $in: ['mp4', 'webm', 'mkv', 'video', 'youtube'] } },
        { documentType: 'video_tutorial' },
      ];
    } else if (format === 'exam') {
      filter.documentType = { $in: ['exam_prep', 'past_exam', 'exam_solution', 'model_exam'] };
    } else {
      filter.fileFormat = format.toLowerCase();
    }
  }

  const resources = await LearningResource.find(filter)
    .populate('course', 'title courseCode')
    .populate('university', 'name shortCode')
    .sort({ verificationStatus: 1, createdAt: -1 })
    .limit(8)
    .lean();

  let text = headerNote;
  if (resources.length === 0) {
    text += `ℹ️ No documents found with format filter: \`${format.toUpperCase()}\`.\nTry choosing "All Formats" or select another course.`;
  } else {
    resources.forEach((r, idx) => {
      const verifiedIcon = r.verificationStatus === 'verified' ? '✅ Verified' : '⏳ Review';
      const uniTag = r.university?.shortCode ? `[${r.university.shortCode}] ` : '';
      const courseTag = r.course?.courseCode ? `(${r.course.courseCode}) ` : '';
      const isVideo = r.documentType === 'video_tutorial' || r.fileFormat === 'youtube' || r.fileFormat === 'video' || r.videoUrl;
      const docTypeTag = isVideo ? '🎥 Video Tutorial' : (r.documentType === 'past_exam' || r.documentType === 'exam_prep' ? '📝 Exam Paper' : `📄 ${r.fileFormat.toUpperCase()}`);

      text += `${idx + 1}. *${uniTag}${r.title}* ${courseTag}\n`;
      text += `   🏷️ ${docTypeTag} | ${verifiedIcon}\n`;
      if (r.instructorName) {
        text += `   👨‍🏫 Instructor: _${r.instructorName}_\n`;
      }
      if (r.videoUrl) {
        text += `   ▶️ Watch: [Watch Video Tutorial](${r.videoUrl})\n`;
      } else if (r.sourceDocument) {
        text += `   📢 Source: _${r.sourceDocument}_\n`;
      } else if (r.sourceUrl) {
        text += `   🔗 Link: [Official Resource](${r.sourceUrl})\n`;
      } else if (r.fileUrl) {
        text += `   📥 Link: [Download Resource](${r.fileUrl})\n`;
      }
      text += '\n';
    });
  }

  // Format filter row buttons: [All] [PDF] [PPT] [DOC] [Video] [Exams]
  const formatButtonsRow1 = [
    Markup.button.callback(format === 'all' ? '🔘 All' : 'All', 'edu_mat_fmt_all'),
    Markup.button.callback(format === 'pdf' ? '📄 PDF ✓' : '📄 PDF', 'edu_mat_fmt_pdf'),
    Markup.button.callback(format === 'ppt' ? '📊 PPT ✓' : '📊 PPT', 'edu_mat_fmt_ppt'),
    Markup.button.callback(format === 'doc' ? '📝 DOC ✓' : '📝 DOC', 'edu_mat_fmt_doc'),
  ];
  const formatButtonsRow2 = [
    Markup.button.callback(format === 'video' ? '🎥 Videos ✓' : '🎥 Videos', 'edu_mat_fmt_video'),
    Markup.button.callback(format === 'exam' ? '📝 Past Exams ✓' : '📝 Past Exams', 'edu_mat_fmt_exam'),
  ];

  const keyboard = Markup.inlineKeyboard([
    formatButtonsRow1,
    formatButtonsRow2,
    [
      Markup.button.callback('📚 Select Course', 'edu_courses'),
      Markup.button.callback('🏛️ Change University', 'edu_unis'),
    ],
    [Markup.button.callback('⬅️ Education Menu', 'edu_menu')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * /practice command: Practice Quizzes & Midterm/Final Exams
 */
const practiceHandler = async (ctx) => {
  const filter = {};
  let courseTitle = '';
  if (ctx.user && ctx.user.selectedCourse) {
    filter.course = ctx.user.selectedCourse;
    const c = await Course.findById(ctx.user.selectedCourse).lean();
    if (c) courseTitle = `${c.title} (${c.courseCode})`;
  } else if (ctx.user && ctx.user.educationLevel && ctx.user.educationLevel !== 'university') {
    filter.educationLevel = ctx.user.educationLevel;
    courseTitle = LEVEL_LABELS[ctx.user.educationLevel] || '';
  }

  let assessments = await Assessment.find(filter)
    .populate('course', 'title courseCode')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  // If selected course has no assessments, fallback to assessments in the active track
  if (assessments.length === 0 && filter.course && ctx.user?.educationLevel) {
    assessments = await Assessment.find({ educationLevel: ctx.user.educationLevel })
      .populate('course', 'title courseCode')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
  }

  if (assessments.length === 0) {
    const text = `📝 No practice assessments found for ${courseTitle || 'this selection'}.\nTip: You can use \`/tutor generate quiz\` or select a course with active quizzes.`;
    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('📚 Select Course', 'edu_courses')],
      [Markup.button.callback('⬅️ Education Menu', 'edu_menu')],
    ]);
    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(text, keyboard);
      } catch (e) {}
    }
    return ctx.reply(text, keyboard);
  }

  const buttons = assessments.map((a) => [
    Markup.button.callback(
      `📝 [${a.assessmentType.toUpperCase()}] ${a.title.slice(0, 28)}`,
      `edu_take_exam_${a._id}`
    ),
  ]);

  buttons.push([
    Markup.button.callback('📚 Change Course', 'edu_courses'),
    Markup.button.callback('⬅️ Menu', 'edu_menu'),
  ]);

  const text = `📝 *Practice Examinations & Quizzes*${courseTitle ? `\nCourse: *${courseTitle}*` : ''}\n\nSelect an assessment to start interactive practice with answer keys and explanations:`;

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, Markup.inlineKeyboard(buttons));
};

/**
 * Take an Assessment / Quiz in Telegram
 * Launches a multi-question quiz wizard: answers are tracked in the session,
 * the user advances through every question, and the final result is graded,
 * persisted to StudentProgress, and summarised.
 */
const takeExamHandler = async (ctx, assessmentId) => {
  const assessment = await Assessment.findById(assessmentId)
    .populate('course', 'title courseCode university program')
    .lean();
  if (!assessment) {
    return ctx.reply('Assessment not found.');
  }

  const questions = await Question.find({ assessment: assessmentId }).sort({ order: 1 }).lean();
  if (questions.length === 0) {
    return ctx.reply(
      `📝 *${assessment.title}*\nNo questions are currently loaded for this practice assessment.`,
      Markup.inlineKeyboard([[Markup.button.callback('⬅️ Back to Practice', 'edu_practice')]])
    );
  }

  // Initialise the multi-question quiz wizard state in the session
  if (ctx.session) {
    ctx.session.quizState = {
      assessmentId: String(assessment._id),
      assessmentTitle: assessment.title,
      assessmentType: assessment.assessmentType,
      timeLimitMinutes: assessment.timeLimitMinutes,
      courseId: assessment.course ? String(assessment.course._id) : null,
      courseTitle: assessment.course ? `${assessment.course.title} (${assessment.course.courseCode})` : '',
      universityId: assessment.university ? String(assessment.university) : null,
      questionIds: questions.map((q) => String(q._id)),
      currentIndex: 0,
      answers: [],
      startTime: Date.now(),
      totalQuestions: questions.length,
    };
    delete ctx.session.step;
  }

  return renderQuizQuestion(ctx);
};

/**
 * Build a simple text progress bar
 */
const buildProgressBar = (current, total) => {
  const filled = total > 0 ? Math.round((current / total) * 10) : 0;
  return '[' + '█'.repeat(filled) + '░'.repeat(10 - filled) + ']';
};

/**
 * Render the current question in the active quiz wizard
 */
const renderQuizQuestion = async (ctx) => {
  const quizState = ctx.session?.quizState;
  if (!quizState) {
    return ctx.reply('📝 Your practice session has expired. Use /practice to start again.');
  }

  const idx = quizState.currentIndex;
  const questionId = quizState.questionIds[idx];
  if (!questionId) {
    return showQuizResults(ctx);
  }

  // Load the current question WITHOUT the answer key (isCorrect is select:false by default)
  const q = await Question.findById(questionId).lean();
  if (!q) {
    return ctx.reply('⚠️ A question in this assessment could not be loaded.');
  }

  const progress = `Question ${idx + 1} of ${quizState.totalQuestions}`;
  const progressBar = buildProgressBar(idx + 1, quizState.totalQuestions);

  let text = `📝 *${quizState.assessmentTitle}*\n`;
  text += `📊 ${progress}  ${progressBar}\n`;
  text += `⏱️ Time Limit: ${quizState.timeLimitMinutes} mins | Type: ${quizState.assessmentType.toUpperCase()}\n\n`;
  text += `*${progress}:*\n${q.questionText}\n\n`;
  q.options.forEach((opt) => {
    text += `${opt.optionId}. ${opt.text}\n`;
  });

  const optionButtons = q.options.map((opt) =>
    Markup.button.callback(opt.optionId, `edu_ans_${q._id}_${opt.optionId}`)
  );

  const keyboard = Markup.inlineKeyboard([
    optionButtons,
    [Markup.button.callback('❌ Quit Quiz', 'edu_quiz_quit')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  return ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Answer Question Handler with Protected Grading
 * Records the answer into the active quiz wizard, shows immediate feedback,
 * and offers the next question or the final results screen.
 */
const answerQuestionHandler = async (ctx, questionId, optionId) => {
  const quizState = ctx.session?.quizState;

  // Load the question WITH the protected answer key fields for grading
  const question = await Question.findById(questionId)
    .select('+options.isCorrect +correctAnswerText')
    .lean();

  if (!question) {
    return ctx.reply('Question not found.');
  }

  const chosenOption = question.options.find((o) => o.optionId === optionId);
  const correctOption = question.options.find((o) => o.isCorrect === true);
  const isCorrect = chosenOption ? chosenOption.isCorrect === true : false;
  const maxPoints = question.points || 1;
  const pointsEarned = isCorrect ? maxPoints : 0;

  // If a quiz wizard is active and this is the current question, record the answer
  const inWizard = quizState && quizState.questionIds[quizState.currentIndex] === String(questionId);
  if (inWizard) {
    quizState.answers.push({
      questionId: String(questionId),
      selectedOptionId: optionId,
      isCorrect,
      pointsEarned,
      maxPoints,
      explanation: chosenOption?.explanation || question.generalExplanation || '',
    });
  }

  // Build the immediate feedback screen
  let text = isCorrect ? `🎉 *Correct!* ✅\n\n` : `❌ *Incorrect.*\n\n`;
  text += `*Question:* ${question.questionText}\n\n`;
  text += `Your Answer: *${optionId}.* ${chosenOption ? chosenOption.text : ''}\n`;
  if (!isCorrect && correctOption) {
    text += `Correct Answer: *${correctOption.optionId}.* ${correctOption.text}\n\n`;
  }
  if (chosenOption?.explanation || question.generalExplanation) {
    text += `💡 *Explanation:* ${chosenOption?.explanation || question.generalExplanation}\n\n`;
  }

  const keyboardRows = [];

  if (inWizard) {
    const answered = quizState.answers.length;
    const isLast = answered >= quizState.totalQuestions;
    if (isLast) {
      keyboardRows.push([Markup.button.callback('📊 View Results', 'edu_quiz_results')]);
    } else {
      keyboardRows.push([
        Markup.button.callback(`➡️ Next Question (${answered + 1}/${quizState.totalQuestions})`, 'edu_quiz_next'),
      ]);
    }
    keyboardRows.push([Markup.button.callback('❌ Quit Quiz', 'edu_quiz_quit')]);
  } else {
    // No active wizard (stale message or expired session) — keep the legacy fallback
    keyboardRows.push([Markup.button.callback('📝 Another Practice Exam', 'edu_practice')]);
    keyboardRows.push([Markup.button.callback('⬅️ Education Menu', 'edu_menu')]);
  }

  const keyboard = Markup.inlineKeyboard(keyboardRows);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Advance to the next question in the active quiz wizard
 */
const nextQuizQuestionHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const quizState = ctx.session?.quizState;
  if (!quizState) {
    return ctx.reply('📝 Your practice session has expired. Use /practice to start again.');
  }

  quizState.currentIndex += 1;
  if (quizState.currentIndex >= quizState.totalQuestions) {
    return showQuizResults(ctx);
  }
  return renderQuizQuestion(ctx);
};

/**
 * Format seconds into a human-readable duration string
 */
const formatDuration = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
};

/**
 * Compute the final score, persist it to StudentProgress, and show a results summary
 */
const showQuizResults = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const quizState = ctx.session?.quizState;
  if (!quizState) {
    return ctx.reply('📝 Your practice session has expired. Use /practice to start again.');
  }

  const answers = quizState.answers;
  const totalQuestions = quizState.totalQuestions;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const score = answers.reduce((sum, a) => sum + (a.pointsEarned || 0), 0);
  const totalPossible = answers.reduce((sum, a) => sum + (a.maxPoints || 0), 0);
  const percentage = totalPossible > 0 ? Math.round((score / totalPossible) * 100) : 0;
  const passed = percentage >= 50;
  const timeSpentSeconds = Math.round((Date.now() - quizState.startTime) / 1000);

  // Persist the attempt to StudentProgress (only when we have an authenticated user)
  if (ctx.user?._id && quizState.assessmentId && quizState.courseId && quizState.universityId) {
    try {
      await StudentProgress.create({
        user: ctx.user._id,
        assessment: quizState.assessmentId,
        course: quizState.courseId,
        university: quizState.universityId,
        answers: answers.map((a) => ({
          question: a.questionId,
          selectedOptionId: a.selectedOptionId,
          textAnswer: '',
          isCorrect: a.isCorrect,
          pointsEarned: a.pointsEarned,
          maxPoints: a.maxPoints,
          explanation: a.explanation || '',
        })),
        score,
        totalPossible,
        percentage,
        passed,
        timeSpentSeconds,
      });
    } catch (err) {
      console.warn('⚠️ [Quiz Results] Could not persist StudentProgress:', err.message);
    }
  }

  // Build a results summary
  const gradeEmoji = percentage >= 80 ? '🏆' : percentage >= 50 ? '✅' : '📘';
  let text = `${gradeEmoji} *Quiz Complete — ${quizState.assessmentTitle}*\n`;
  text += `━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  if (quizState.courseTitle) {
    text += `📚 *Course:* ${quizState.courseTitle}\n`;
  }
  text += `✅ Correct: *${correctCount}/${totalQuestions}*\n`;
  text += `📊 Score: *${score}/${totalPossible}* (${percentage}%)\n`;
  text += `🎓 Result: ${passed ? '*PASSED*' : '*Needs Review*'}\n`;
  text += `⏱️ Time Spent: ${formatDuration(timeSpentSeconds)}\n`;
  text += `━━━━━━━━━━━━━━━━━━━━━━━━━\n`;

  // Per-question breakdown
  if (answers.length > 0) {
    text += `\n*Answer Review:*\n`;
    answers.forEach((a, i) => {
      const mark = a.isCorrect ? '✅' : '❌';
      text += `${mark} Q${i + 1}: ${a.selectedOptionId || '—'}\n`;
    });
  }

  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback('🔄 Retake Quiz', `edu_quiz_retake_${quizState.assessmentId}`)],
    [
      Markup.button.callback('📝 More Practice', 'edu_practice'),
      Markup.button.callback('📊 My Progress', 'edu_progress'),
    ],
    [Markup.button.callback('⬅️ Education Menu', 'edu_menu')],
  ]);

  // Clear the wizard state now that results are shown
  if (ctx.session) {
    delete ctx.session.quizState;
  }

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  return ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Quit the active quiz wizard and return to the practice list
 */
const quitQuizHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery('Quiz cancelled');
    } catch (e) {}
  }
  if (ctx.session) {
    delete ctx.session.quizState;
  }
  return practiceHandler(ctx);
};

/**
 * /myprogress command: show the user's recent assessment practice history & scores
 */
const progressHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  // Require an authenticated user with a stored profile
  if (!ctx.user?._id) {
    const text = '📊 *My Practice Progress*\n\nPlease log in or register to track your quiz history and scores.';
    const keyboard = Markup.inlineKeyboard([[Markup.button.callback('⬅️ Education Menu', 'edu_menu')]]);
    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(text, keyboard);
  }

  try {
    const history = await StudentProgress.find({ user: ctx.user._id })
      .populate('assessment', 'title assessmentType difficulty')
      .populate('course', 'title courseCode')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    let text = '📊 *My Practice Progress*\n';
    text += `━━━━━━━━━━━━━━━━━━━━━━━━━\n`;

    if (!history || history.length === 0) {
      text += `\nYou have not completed any practice assessments yet.\nStart one from the *Exam Practice* section to build your record.\n`;
    } else {
      // Aggregate summary
      const totalAttempts = history.length;
      const passedAttempts = history.filter((h) => h.passed).length;
      const avgScore = totalAttempts > 0
        ? Math.round(history.reduce((sum, h) => sum + (h.percentage || 0), 0) / totalAttempts)
        : 0;
      text += `📈 *Attempts:* ${totalAttempts}\n`;
      text += `✅ *Passed:* ${passedAttempts}/${totalAttempts}\n`;
      text += `📊 *Average Score:* ${avgScore}%\n`;
      text += `━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      text += `*Recent Attempts:*\n`;
      history.forEach((h, i) => {
        const title = h.assessment?.title || 'Assessment';
        const type = h.assessment?.assessmentType ? `[${h.assessment.assessmentType.toUpperCase()}]` : '';
        const mark = h.passed ? '✅' : '❌';
        const date = h.createdAt ? new Date(h.createdAt).toLocaleDateString() : '';
        text += `${mark} ${i + 1}. ${type} ${title.slice(0, 30)} — *${h.percentage || 0}%* (${h.score}/${h.totalPossible}) ${date}\n`;
      });
    }

    const keyboard = Markup.inlineKeyboard([
      [Markup.button.callback('📝 Take Practice', 'edu_practice')],
      [Markup.button.callback('⬅️ Education Menu', 'edu_menu')],
    ]);

    if (ctx.callbackQuery) {
      try {
        return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      } catch (e) {}
    }
    return ctx.replyWithMarkdown(text, keyboard);
  } catch (err) {
    console.warn('⚠️ [My Progress] Error loading history:', err.message);
    return ctx.reply('⚠️ Could not load your progress right now. Please try again later.');
  }
};

/**
 * /projects command: Worked Projects with Code & GitHub links
 */
const projectsHandler = async (ctx) => {
  let filter = {};
  if (ctx.user && ctx.user.selectedCourse) {
    const courseProjectsCount = await Project.countDocuments({ course: ctx.user.selectedCourse });
    if (courseProjectsCount > 0) {
      filter.course = ctx.user.selectedCourse;
    }
  }

  const projects = await Project.find(filter)
    .sort({ difficulty: 1, createdAt: -1 })
    .limit(8)
    .lean();

  if (projects.length === 0) {
    return ctx.reply('💻 Worked projects are currently being updated.');
  }

  const buttons = projects.map((p) => [
    Markup.button.callback(
      `💻 [${p.difficulty.toUpperCase()}] ${p.title.slice(0, 26)}`,
      `edu_view_proj_${p._id}`
    ),
  ]);

  buttons.push([Markup.button.callback('⬅️ Education Menu', 'edu_menu')]);

  const text = '💻 *Worked Computer Science Projects*\nStep-by-step guides, database schemas, and complete GitHub source repositories:';

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, Markup.inlineKeyboard(buttons));
};

/**
 * View Project Details with GitHub Repository URL
 */
const viewProjectHandler = async (ctx, projId) => {
  const project = await Project.findById(projId).lean();
  if (!project) {
    return ctx.reply('Project not found.');
  }

  let text = `💻 *${project.title}*\n`;
  text += `🎯 Difficulty: \`${project.difficulty.toUpperCase()}\` | Category: \`${project.category}\`\n`;
  if (project.courseCode) {
    text += `📚 Course: \`${project.courseCode}\`\n`;
  }
  text += `\n*Description:* ${project.description}\n\n`;

  if (project.recommendedTechnologies && project.recommendedTechnologies.length > 0) {
    text += `🛠️ *Technologies:* ${project.recommendedTechnologies.join(', ')}\n\n`;
  }
  if (project.databaseDesign) {
    text += `🗄️ *Database Architecture:*\n\`\`\`\n${project.databaseDesign}\n\`\`\`\n\n`;
  }
  if (project.steps && project.steps.length > 0) {
    text += `📋 *Implementation Steps:*\n`;
    project.steps.forEach((s) => {
      text += `*Step ${s.stepNumber}: ${s.title}*\n${s.description}\n`;
      if (s.codeSnippet) {
        text += `\`\`\`${s.language || 'text'}\n${s.codeSnippet.slice(0, 300)}\n\`\`\`\n`;
      }
    });
  }

  const row = [];
  if (project.sourceCodeUrl) {
    row.push(Markup.button.url('🐙 View on GitHub', project.sourceCodeUrl));
  }
  row.push(Markup.button.callback('⬅️ Back to Projects', 'edu_projects'));

  const keyboard = Markup.inlineKeyboard([row]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * /tutor command: ask AI grounded question
 */
const tutorHandler = async (ctx) => {
  const text = ctx.message ? ctx.message.text : '';
  const question = text ? text.replace(/^\/tutor(@\w+)?\s*/i, '').trim() : '';

  if (!question) {
    const helpMsg = ctx.t
      ? ctx.t('aiTutorUsage')
      : '🤖 *AI Computer Science Tutor*\n\nUsage: `/tutor <your question here>`\nExample: `/tutor Explain how Dijkstra algorithm works in Data Structures`';
    return ctx.replyWithMarkdown(helpMsg);
  }

  await ctx.reply('🔍 *Consulting AI Tutor and verified Ethiopian course documents...*', {
    parse_mode: 'Markdown',
  });

  const courseId = ctx.user ? ctx.user.selectedCourse : null;
  const universityId = ctx.user ? ctx.user.selectedUniversity : null;
  const language = ctx.user ? ctx.user.language : 'en';

  const response = await aiTutorService.askTutor({
    query: question,
    courseId,
    universityId,
    language,
  });

  let replyText = response.answer;
  if (response.sourcesUsed && response.sourcesUsed.length > 0) {
    replyText += '\n\n📚 *Referenced Verified Sources:*';
    response.sourcesUsed.forEach((s) => {
      replyText += `\n• ${s.title} (${s.verificationStatus})`;
    });
  }

  await ctx.replyWithMarkdown(replyText).catch(async () => {
    return await ctx.reply(replyText);
  });
};

/**
 * Central Callback Router for Education Module
 */
const educationCallbackHandler = async (ctx) => {
  const data = ctx.callbackQuery.data;

  // Navigation
  if (data === 'edu_menu') {
    await ctx.answerCbQuery();
    return educationHandler(ctx);
  }

  if (data === 'edu_result') {
    await ctx.answerCbQuery();
    const { checkResultPromptHandler } = require('./result.handler');
    return checkResultPromptHandler(ctx);
  }

  if (data === 'edu_levels') {
    await ctx.answerCbQuery();
    return levelsHandler(ctx);
  }

  if (data === 'edu_unis') {
    await ctx.answerCbQuery();
    return universitiesHandler(ctx);
  }

  if (data === 'edu_year_prompt') {
    await ctx.answerCbQuery();
    return yearPromptHandler(ctx);
  }

  if (data === 'edu_courses') {
    await ctx.answerCbQuery();
    return coursesHandler(ctx);
  }

  if (data === 'edu_materials') {
    await ctx.answerCbQuery();
    return materialsHandler(ctx, 'all');
  }

  // Format filtering: edu_mat_fmt_<all|pdf|ppt|doc>
  if (data.startsWith('edu_mat_fmt_')) {
    const fmt = data.replace('edu_mat_fmt_', '');
    await ctx.answerCbQuery(`Format: ${fmt.toUpperCase()}`);
    return materialsHandler(ctx, fmt);
  }

  if (data === 'edu_practice') {
    await ctx.answerCbQuery();
    return practiceHandler(ctx);
  }

  if (data === 'edu_projects') {
    await ctx.answerCbQuery();
    return projectsHandler(ctx);
  }

  if (data === 'edu_tutor_info') {
    await ctx.answerCbQuery();
    return ctx.replyWithMarkdown(
      '🤖 *AI Computer Science Tutor*\n\nType `/tutor <question>` anywhere in chat to get an answer grounded in verified university notes.\n\nExample:\n`/tutor Explain ER modeling and foreign keys in database systems`'
    );
  }

  // Select Class / Education Level
  if (data.startsWith('edu_set_level_')) {
    const level = data.replace('edu_set_level_', '');
    if (['grade_9_10', 'remedial', 'freshman', 'university'].includes(level) && ctx.user) {
      ctx.user.educationLevel = level;
      ctx.user.selectedCourse = undefined;
      if (level === 'remedial' || level === 'freshman') {
        ctx.user.academicYear = 1;
      } else if (level === 'grade_9_10' && (!ctx.user.academicYear || ctx.user.academicYear < 9)) {
        ctx.user.academicYear = 9;
      } else if (level === 'university' && ctx.user.academicYear > 5) {
        ctx.user.academicYear = 1;
      }
      await ctx.user.save();
      await ctx.answerCbQuery(LEVEL_LABELS[level] || level);
      if (level === 'university') {
        return universitiesHandler(ctx);
      }
      if (level === 'grade_9_10') {
        return yearPromptHandler(ctx);
      }
      return semesterPromptHandler(ctx, 1);
    }
  }

  // Step 1: Set University -> triggers Step 2 Year prompt
  if (data.startsWith('edu_set_uni_')) {
    const uniId = data.replace('edu_set_uni_', '');
    const uni = await University.findById(uniId);
    if (uni && ctx.user) {
      ctx.user.selectedUniversity = uni._id;
      if (uni.shortCode !== 'MOE') {
        ctx.user.educationLevel = 'university';
        if (ctx.user.academicYear > 5) ctx.user.academicYear = 1;
      }
      await ctx.user.save();
      const uniConfirm = ctx.t ? ctx.t('universitySaved', { name: uni.name }) : `Set to ${uni.shortCode}`;
      await ctx.answerCbQuery(uniConfirm.replace(/[*_`]/g, ''));
      return yearPromptHandler(ctx, `${uni.name} (${uni.shortCode})`);
    }
  }

  // Step 2: Set Year / Grade -> triggers Step 3 Semester prompt
  if (data.startsWith('edu_set_year_')) {
    const year = parseInt(data.replace('edu_set_year_', ''), 10);
    if (ctx.user) {
      ctx.user.academicYear = year;
      if (year === 9 || year === 10) {
        ctx.user.educationLevel = 'grade_9_10';
      } else if (ctx.user.educationLevel === 'grade_9_10') {
        ctx.user.educationLevel = 'university';
      }
      await ctx.user.save();
      await ctx.answerCbQuery(year === 9 || year === 10 ? `Grade ${year}` : `Year ${year}`);
      return semesterPromptHandler(ctx, year);
    }
  }

  // Step 3: Set Semester -> triggers Step 4 Course listing
  if (data.startsWith('edu_set_sem_')) {
    const sem = parseInt(data.replace('edu_set_sem_', ''), 10);
    if (ctx.user) {
      ctx.user.semester = sem;
      await ctx.user.save();
      await ctx.answerCbQuery(`Semester ${sem}`);
      return coursesHandler(ctx);
    }
  }

  // Step 4: Set Course -> Course Hub
  if (data.startsWith('edu_set_course_')) {
    const courseId = data.replace('edu_set_course_', '');
    const course = await Course.findById(courseId).populate('university', 'name shortCode');
    if (course && ctx.user) {
      ctx.user.selectedCourse = course._id;
      await ctx.user.save();
      const courseConfirm = ctx.t ? ctx.t('courseSaved', { title: course.title, code: course.courseCode }) : `Selected ${course.courseCode}`;
      await ctx.answerCbQuery(courseConfirm.replace(/[*_`]/g, ''));

      const uniName = course.university?.shortCode || 'MoE';
      const yrLabel = formatYearLabel(course.educationLevel, course.academicYear, course.semester);
      const text = [
        `✅ *Active Subject:* *${course.title}* (\`${course.courseCode}\`)`,
        `🏛️ *Institution:* ${uniName}`,
        `📅 ${yrLabel} (${course.creditHours} Credits)`,
        `📝 ${course.description}`,
        `\nWhat would you like to study?`,
      ].join('\n');

      const keyboard = Markup.inlineKeyboard([
        [
          Markup.button.callback('📖 Unit Lessons & Whiteboard Notes', `edu_units_${course._id}`),
        ],
        [
          Markup.button.callback('📄 Study Documents (PDF)', 'edu_materials'),
          Markup.button.callback('📝 Practice Quizzes', 'edu_practice'),
        ],
        [
          Markup.button.callback('💻 Worked Projects', 'edu_projects'),
          Markup.button.callback('🤖 Ask AI Tutor', 'edu_tutor_info'),
        ],
        [
          Markup.button.callback('📚 Other Subjects', 'edu_courses'),
          Markup.button.callback('⬅️ Education Menu', 'edu_menu'),
        ],
      ]);

      try {
        return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      } catch (e) {
        return ctx.replyWithMarkdown(text, keyboard);
      }
    }
  }

  // Course Units & Low-Data Lessons: edu_units_<courseId>
  if (data.startsWith('edu_units_')) {
    const courseId = data.replace('edu_units_', '');
    await ctx.answerCbQuery();
    return courseUnitsHandler(ctx, courseId);
  }

  // Specific Unit Lesson Detail: edu_unit_<courseId>_<idx>
  if (data.startsWith('edu_unit_')) {
    const rest = data.replace('edu_unit_', '');
    const lastSep = rest.lastIndexOf('_');
    const courseId = rest.slice(0, lastSep);
    const unitIdx = parseInt(rest.slice(lastSep + 1), 10) || 0;
    await ctx.answerCbQuery();
    return unitDetailHandler(ctx, courseId, unitIdx);
  }

  // Take Exam: edu_take_exam_<id>
  if (data.startsWith('edu_take_exam_')) {
    const examId = data.replace('edu_take_exam_', '');
    await ctx.answerCbQuery();
    return takeExamHandler(ctx, examId);
  }

  // Answer Question: edu_ans_<qId>_<optId>
  if (data.startsWith('edu_ans_')) {
    const parts = data.replace('edu_ans_', '').split('_');
    const qId = parts[0];
    const optId = parts[1];
    await ctx.answerCbQuery();
    return answerQuestionHandler(ctx, qId, optId);
  }

  // Quiz wizard navigation
  if (data === 'edu_quiz_next') {
    return nextQuizQuestionHandler(ctx);
  }
  if (data === 'edu_quiz_results') {
    return showQuizResults(ctx);
  }
  if (data === 'edu_quiz_quit') {
    return quitQuizHandler(ctx);
  }
  if (data.startsWith('edu_quiz_retake_')) {
    const examId = data.replace('edu_quiz_retake_', '');
    await ctx.answerCbQuery();
    return takeExamHandler(ctx, examId);
  }

  // My Progress
  if (data === 'edu_progress') {
    return progressHandler(ctx);
  }

  // View Project: edu_view_proj_<id>
  if (data.startsWith('edu_view_proj_')) {
    const projId = data.replace('edu_view_proj_', '');
    await ctx.answerCbQuery();
    return viewProjectHandler(ctx, projId);
  }

  await ctx.answerCbQuery();
};

/**
 * List Units / Chapters & Low-Data Lessons for a course
 */
const courseUnitsHandler = async (ctx, courseId) => {
  const course = await Course.findById(courseId).lean();
  if (!course) {
    return ctx.reply('Subject not found.');
  }

  const units = Array.isArray(course.units) ? course.units : [];
  let text = `📖 *${course.title}* (\`${course.courseCode}\`)\n`;
  text += `⚡ *Low-Data Lessons & Whiteboard Notes*\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;

  if (units.length === 0) {
    text += `No structured unit lessons are loaded yet for this course.\n`;
    if (course.learningObjectives?.length) {
      text += `\n*Key Learning Objectives:*\n`;
      course.learningObjectives.forEach((o, i) => {
        text += `${i + 1}. ${o}\n`;
      });
    }
    const kb = Markup.inlineKeyboard([
      [Markup.button.callback('📄 Study Documents', 'edu_materials')],
      [Markup.button.callback('📝 Practice Quizzes', 'edu_practice')],
      [Markup.button.callback('⬅️ Back to Subject', `edu_set_course_${course._id}`)],
    ]);
    if (ctx.callbackQuery) {
      try { return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...kb }); } catch (e) {}
    }
    return ctx.replyWithMarkdown(text, kb);
  }

  text += `Select a unit below to read concise concepts and step-by-step worked examples:\n`;
  const buttons = units.map((u, idx) => [
    Markup.button.callback(
      `📘 Unit ${u.unitNumber || idx + 1}: ${u.title.slice(0, 32)}`,
      `edu_unit_${course._id}_${idx}`
    ),
  ]);
  buttons.push([
    Markup.button.callback('📝 Practice Quizzes', 'edu_practice'),
    Markup.button.callback('⬅️ Back', `edu_set_course_${course._id}`),
  ]);

  const keyboard = Markup.inlineKeyboard(buttons);
  if (ctx.callbackQuery) {
    try { return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard }); } catch (e) {}
  }
  return ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Render a single Unit Lesson with Key Concepts and Whiteboard Worked Example
 */
const unitDetailHandler = async (ctx, courseId, unitIdx = 0) => {
  const course = await Course.findById(courseId).lean();
  if (!course || !Array.isArray(course.units) || !course.units[unitIdx]) {
    return ctx.reply('Unit lesson not found.');
  }

  const unit = course.units[unitIdx];
  const lines = [
    `📘 *Unit ${unit.unitNumber || unitIdx + 1}: ${unit.title}*`,
    `📚 *Subject:* ${course.title} (\`${course.courseCode}\`) • ⏱️ ~${unit.estimatedMinutes || 20} mins`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
  ];

  if (unit.summary) {
    lines.push(`*Overview:*\n${unit.summary}\n`);
  }
  if (Array.isArray(unit.keyConcepts) && unit.keyConcepts.length > 0) {
    lines.push(`*Key Concepts & Formulas:*`);
    unit.keyConcepts.forEach((c) => {
      lines.push(`• ${c}`);
    });
    lines.push('');
  }
  if (unit.workedExample) {
    lines.push(`🖍️ *Whiteboard Worked Example:*`);
    lines.push(`\`\`\`\n${unit.workedExample}\n\`\`\``);
  }

  const navRow = [];
  if (unitIdx > 0) {
    navRow.push(Markup.button.callback('⬅️ Prev Unit', `edu_unit_${course._id}_${unitIdx - 1}`));
  }
  if (unitIdx + 1 < course.units.length) {
    navRow.push(Markup.button.callback('Next Unit ➡️', `edu_unit_${course._id}_${unitIdx + 1}`));
  }

  const rows = [];
  if (navRow.length > 0) rows.push(navRow);
  rows.push([
    Markup.button.callback('📝 Take Quiz', 'edu_practice'),
    Markup.button.callback('📚 All Units', `edu_units_${course._id}`),
  ]);
  rows.push([Markup.button.callback('⬅️ Education Menu', 'edu_menu')]);

  const keyboard = Markup.inlineKeyboard(rows);
  const text = lines.join('\n');
  if (ctx.callbackQuery) {
    try { return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard }); } catch (e) {}
  }
  return ctx.replyWithMarkdown(text, keyboard);
};

module.exports = {
  educationHandler,
  levelsHandler,
  universitiesHandler,
  yearPromptHandler,
  semesterPromptHandler,
  coursesHandler,
  courseUnitsHandler,
  unitDetailHandler,
  materialsHandler,
  practiceHandler,
  takeExamHandler,
  answerQuestionHandler,
  projectsHandler,
  viewProjectHandler,
  tutorHandler,
  progressHandler,
  educationCallbackHandler,
};
