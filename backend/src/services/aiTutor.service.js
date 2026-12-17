const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config/env');
const Course = require('../models/education/Course');
const University = require('../models/education/University');
const LearningResource = require('../models/education/LearningResource');
const {
  buildCandidateModels,
  sanitizeChatHistory,
  runWithModelFallback,
} = require('../utils/geminiResilient');

const TUTOR_TIMEOUT_MS = 12000;
const QUIZ_TIMEOUT_MS = 15000;

class AiTutorService {
  constructor() {
    this.apiKey = config.ai.geminiApiKey;
    const configuredModel = (config.ai.geminiModel || 'gemini-3.5-flash-lite').trim();
    this.candidateModels = buildCandidateModels(configuredModel);

    // The first candidate is the model we will actually attempt first
    this.modelName = this.candidateModels[0] || 'gemini-3.5-flash-lite';
    this.client = this.apiKey ? new GoogleGenerativeAI(this.apiKey) : null;
  }

  /**
   * Retrieve grounded course and learning resource context
   */
  async getCourseContext(courseId, universityId) {
    let course = null;
    let university = null;
    let resources = [];

    if (courseId) {
      course = await Course.findById(courseId).populate('university', 'name shortCode location').lean();
    }
    if (universityId) {
      university = await University.findById(universityId).lean();
    } else if (course && course.university) {
      university = course.university;
    }

    if (course) {
      resources = await LearningResource.find({
        course: course._id,
        verificationStatus: 'verified',
        isPublic: true,
      })
        .limit(5)
        .lean();
    }

    return { course, university, resources };
  }

  /**
   * Grounded Chat Answer with Gemini
   */
  async askTutor({ query, courseId, universityId, language = 'en', conversationHistory = [] }) {
    if (!this.client) {
      return {
        answer:
          '⚠️ Google Gemini AI is currently unconfigured. Please configure GEMINI_API_KEY in the backend environment.',
        sourcesUsed: [],
        isGrounded: false,
        language,
      };
    }

    const { course, university, resources } = await this.getCourseContext(courseId, universityId);

    // Build context block
    let contextBlock = '';
    const sourcesUsed = [];

    if (university) {
      contextBlock += `University: ${university.name} (${university.shortCode}), Location: ${university.location}, Official Website: ${university.officialWebsite || 'N/A'}\n`;
    }

    if (course) {
      const levelLabels = {
        grade_9_10: 'High School (Grade 9-10)',
        remedial: 'University Remedial Program',
        freshman: 'University Freshman Program',
        university: 'University Degree Program',
      };
      const yrLabel =
        course.educationLevel === 'grade_9_10'
          ? `Grade ${course.academicYear}`
          : `Year ${course.academicYear}`;
      contextBlock += `Education Level: ${levelLabels[course.educationLevel] || 'University'}\n`;
      contextBlock += `Course Title: ${course.title} (${course.courseCode})\n`;
      contextBlock += `Academic Level: ${yrLabel}, Semester ${course.semester}\n`;
      contextBlock += `Credit Hours: ${course.creditHours} (${course.ects || 5} ECTS)\n`;
      if (course.learningObjectives && course.learningObjectives.length > 0) {
        contextBlock += `Learning Objectives:\n${course.learningObjectives.map((o) => ` - ${o}`).join('\n')}\n`;
      }
      if (course.prerequisites && course.prerequisites.length > 0) {
        contextBlock += `Prerequisites: ${course.prerequisites.join(', ')}\n`;
      }
    }

    if (resources.length > 0) {
      contextBlock += `\nVerified University Course Materials Available:\n`;
      resources.forEach((r, idx) => {
        contextBlock += `${idx + 1}. [${r.documentType.toUpperCase()}] ${r.title} (Format: ${r.fileFormat}, Provenance: ${r.provenanceType})\n   Description: ${r.description || 'N/A'}\n`;
        sourcesUsed.push({
          title: r.title,
          sourceUrl: r.sourceUrl || r.fileUrl,
          verificationStatus: r.verificationStatus,
          provenanceType: r.provenanceType,
        });
      });
    }

    const langInstruction =
      language === 'om'
        ? 'Respond fluently in Afaan Oromo (Oromiffa). Keep technical programming terms clear and helpful.'
        : language === 'am'
        ? 'Respond fluently in Amharic (አማርኛ). Keep technical programming terms clear and helpful.'
        : 'Respond clearly in English.';

    const systemPrompt = `You are the Shelema Smart Bot AI Education Tutor, designed specifically for Ethiopian students across Grade 9-10 (Secondary School), University Remedial Program, University Freshman Common Courses, and University Computer Science.
Your mission is to help students learn core academic subjects, Computer Science concepts, mathematics, sciences, algorithms, software design, and exam preparations.

STRICT INSTRUCTIONS:
1. ${langInstruction}
2. GROUNDING & EVIDENCE:
   - When answering curriculum or course questions, ONLY use the verified context provided below.
   - If verified materials are present, reference them clearly by title.
   - If NO verified institutional materials exist for this specific course or question, you MUST clearly state:
     "Notice: This is a general educational explanation. Verified curriculum-specific handouts are not yet registered for this topic."
   - NEVER invent course codes, faculty names, exam questions, or citations.
3. PEDAGOGY:
   - Explain complex concepts in step-by-step, simple language tailored to the student's level (Grade 9-10, Remedial, Freshman, or University).
   - When explaining code or formulas, explain what each step or line does.
   - Distinguish theoretical concepts from practical examples.

COURSE & INSTITUTIONAL CONTEXT:
${contextBlock || 'No specific course or university selected. Providing general Ethiopian Education & Computer Science tutoring.'}
`;

    const sanitizedHistory = sanitizeChatHistory(conversationHistory, 6);

    try {
      const { result: answer, modelUsed } = await runWithModelFallback(
        this.candidateModels,
        async (modelCandidate) => {
          const model = this.client.getGenerativeModel({
            model: modelCandidate,
            systemInstruction: systemPrompt,
          });

          const chat = model.startChat({ history: sanitizedHistory });
          const result = await chat.sendMessage(query);
          const text = result?.response?.text?.()?.trim();
          if (!text) {
            throw new Error('EMPTY_GEMINI_RESPONSE');
          }
          return text;
        },
        { timeoutMs: TUTOR_TIMEOUT_MS, label: 'AI Tutor' }
      );

      return {
        answer,
        sourcesUsed,
        isGrounded: resources.length > 0,
        language,
        universityName: university ? university.name : null,
        courseCode: course ? course.courseCode : null,
        modelUsed,
      };
    } catch (lastError) {
      console.error('❌ [AI Tutor Error] All candidate models failed. Last error:', lastError?.message);
      let fallback = `🤖 *Shelema AI Assistant Notice*\n\nI received your query: "${query}".\n\n`;
      if (language === 'om') {
        fallback += `Tajaajilli AI yeroo ammaa kanatti haaromfamaa jira. Maaloo daqiiqaa muraasa booda irra deebi'ii yaali, yookiin gargaarsa dabalataaf /support fayyadami.`;
      } else if (language === 'am') {
        fallback += `የAI አገልግሎቱ በአሁኑ ጊዜ ከሞዴሎች ጋር በመገናኘት ላይ ነው። እባክዎ ከጥቂት ጊዜ በኋላ እንደገና ይሞክሩ ወይም ለፈጣን እርዳታ /support ወይም /contact ይጠቀሙ።`;
      } else {
        fallback += `The AI service is currently reconnecting with cloud models. Please try your prompt again in a moment, or reach out to direct support via /support or /contact for immediate assistance.`;
      }
      return {
        answer: fallback,
        sourcesUsed: [],
        isGrounded: false,
        language,
      };
    }
  }

  /**
   * Generate AI Practice Questions (Clearly labeled as AI-generated)
   */
  async generatePracticeQuiz({ courseId, topic, numberOfQuestions = 3, language = 'en' }) {
    if (!this.client) {
      throw new Error('Gemini API key is unconfigured.');
    }

    const course = courseId ? await Course.findById(courseId).lean() : null;
    const courseTitle = course ? `${course.title} (${course.courseCode})` : topic || 'Computer Science';

    const prompt = `Generate ${numberOfQuestions} multiple-choice practice questions for an Ethiopian student studying: "${courseTitle}".
Topic: ${topic || 'Core Curriculum Concepts'}.
Language: ${language === 'om' ? 'Afaan Oromo' : language === 'am' ? 'Amharic' : 'English'}

Format strictly as JSON with this array structure:
[
  {
    "questionText": "Question text here",
    "options": [
      { "optionId": "A", "text": "Option A text", "isCorrect": false },
      { "optionId": "B", "text": "Option B text", "isCorrect": true },
      { "optionId": "C", "text": "Option C text", "isCorrect": false },
      { "optionId": "D", "text": "Option D text", "isCorrect": false }
    ],
    "explanation": "Why the correct choice is right",
    "difficulty": "intermediate"
  }
]
IMPORTANT: Return raw JSON only, no markdown backticks, no comments.`;

    const { result: questions, modelUsed } = await runWithModelFallback(
      this.candidateModels,
      async (modelCandidate) => {
        const model = this.client.getGenerativeModel({ model: modelCandidate });
        const result = await model.generateContent(prompt);
        let text = result?.response?.text?.()?.trim() || '';

        // Clean JSON formatting
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(text);
      },
      { timeoutMs: QUIZ_TIMEOUT_MS, label: 'AI Quiz' }
    );

    return {
      courseTitle,
      isAiGenerated: true,
      disclaimer:
        '⚠️ AI-Generated Practice Questions: These questions are formulated by AI for practice and are not authentic past university exam papers.',
      questions,
      modelUsed,
    };
  }
}

module.exports = new AiTutorService();
