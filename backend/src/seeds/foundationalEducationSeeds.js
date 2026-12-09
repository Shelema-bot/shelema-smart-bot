const fs = require('fs');
const path = require('path');
const University = require('../models/education/University');
const Program = require('../models/education/Program');
const Course = require('../models/education/Course');
const LearningResource = require('../models/education/LearningResource');
const Assessment = require('../models/education/Assessment');
const Question = require('../models/education/Question');
const User = require('../models/User');
const {
  courseUnitsByCode,
  studyGuideFiles,
  trackAssessments,
} = require('./bedoContentData');

const uploadDir = path.resolve(__dirname, '../../uploads/education');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/**
 * Seed Grade 9-10, Remedial, and Freshman courses, unit lessons, physical study guides,
 * and practice quizzes idempotently (Bedo Academy-aligned content).
 */
const seedFoundationalEducationData = async () => {
  try {
    const adminUser = await User.findOne({ role: 'admin' });
    const adminId = adminUser ? adminUser._id : undefined;

    // 1. Ensure Ethiopian Ministry of Education (MoE) National Curriculum Hub exists
    let moe = await University.findOne({ shortCode: 'MOE' });
    if (!moe) {
      moe = await University.create({
        name: 'Ethiopian Ministry of Education (MoE National Curriculum)',
        shortCode: 'MOE',
        officialWebsite: 'https://moe.gov.et',
        location: 'Addis Ababa (National)',
        region: 'Ethiopia',
        country: 'Ethiopia',
        institutionType: 'national_hub',
        verificationStatus: 'verified',
        sourceUrls: ['https://moe.gov.et'],
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description:
          'National Ethiopian curriculum hub covering Grade 9-10 Secondary Education, University Remedial Program, and Freshman Common Courses.',
      });
    }

    const ownerId = adminId || moe._id;

    // 2. Ensure Programs exist for Grade 9-10, Remedial, and Freshman
    const ensureProgram = async ({ name, code, degreeLevel, educationLevel, department, durationYears, description }) => {
      let prog = await Program.findOne({ university: moe._id, degreeLevel });
      if (!prog) {
        prog = await Program.create({
          name,
          code,
          degreeLevel,
          educationLevel,
          department,
          durationYears,
          university: moe._id,
          curriculumVersion: 'Ethiopian MoE Harmonized Curriculum',
          effectiveAcademicYear: '2025/2026',
          verificationStatus: 'verified',
          sourceUrls: ['https://moe.gov.et'],
          verifiedAt: new Date(),
          verifiedBy: adminId,
          description,
        });
      }
      return prog;
    };

    const grade910Prog = await ensureProgram({
      name: 'Secondary School (Grade 9-10)',
      code: 'G9-10',
      degreeLevel: 'HighSchool',
      educationLevel: 'grade_9_10',
      department: 'General Secondary Education',
      durationYears: 2,
      description: 'Ethiopian Secondary School curriculum for Grade 9 and Grade 10 core subjects.',
    });

    const remedialProg = await ensureProgram({
      name: 'University Remedial Program',
      code: 'REM',
      degreeLevel: 'Remedial',
      educationLevel: 'remedial',
      department: 'University Preparatory & Remedial Studies',
      durationYears: 1,
      description: 'Ethiopian MoE University Remedial Program for Natural Science and Social Science streams.',
    });

    const freshmanProg = await ensureProgram({
      name: 'University Freshman Program',
      code: 'FRSH',
      degreeLevel: 'Freshman',
      educationLevel: 'freshman',
      department: 'Freshman Common Courses',
      durationYears: 1,
      description: 'Harmonized Ethiopian University Year 1 Freshman Common Courses across all public universities.',
    });

    // 3. Seed Grade 9-10 Courses if none exist
    const grade910Count = await Course.countDocuments({ educationLevel: 'grade_9_10' });
    if (grade910Count === 0) {
      const grade910Courses = [
        // Grade 9
        {
          courseCode: 'MATH0901',
          title: 'Mathematics — Grade 9',
          educationLevel: 'grade_9_10',
          academicYear: 9,
          semester: 1,
          creditHours: 4,
          ects: 5,
          learningObjectives: [
            'Master number systems, sets, and linear/quadratic equations',
            'Solve problems involving plane geometry, congruence, and similarity',
            'Analyze basic statistics, probability, and trigonometric ratios',
          ],
          description: 'Ethiopian Grade 9 Mathematics covering algebra, geometry, trigonometry, and statistics.',
        },
        {
          courseCode: 'PHYS0901',
          title: 'Physics — Grade 9',
          educationLevel: 'grade_9_10',
          academicYear: 9,
          semester: 1,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Understand vectors, scalar quantities, and uniform motion',
            'Apply Newton laws of motion, force, work, energy, and power',
            'Explore heat, temperature, and simple machines',
          ],
          description: 'Foundational mechanics, motion, energy, and thermal physics for Grade 9 students.',
        },
        {
          courseCode: 'CHEM0901',
          title: 'Chemistry — Grade 9',
          educationLevel: 'grade_9_10',
          academicYear: 9,
          semester: 1,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Describe atomic structure, electron configurations, and periodic trends',
            'Differentiate ionic, covalent, and metallic chemical bonding',
            'Balance chemical equations and compute molar masses',
          ],
          description: 'Atomic theory, periodic classification, bonding, and stoichiometry for Grade 9.',
        },
        {
          courseCode: 'BIOL0901',
          title: 'Biology — Grade 9',
          educationLevel: 'grade_9_10',
          academicYear: 9,
          semester: 2,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Examine cell structure, organelles, and microscopy',
            'Understand cellular respiration, photosynthesis, and human nutrition',
            'Study classification of living organisms and Ethiopian biodiversity',
          ],
          description: 'Cell biology, human physiology, and ecological foundations for Grade 9.',
        },
        {
          courseCode: 'ENGL0901',
          title: 'English — Grade 9',
          educationLevel: 'grade_9_10',
          academicYear: 9,
          semester: 2,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Strengthen reading comprehension and academic vocabulary',
            'Apply English grammar, tenses, and sentence structures accurately',
            'Compose structured paragraphs and descriptive essays',
          ],
          description: 'Grade 9 English language skills: reading, grammar, listening, and writing.',
        },
        {
          courseCode: 'IT0902',
          title: 'Information Technology — Grade 9',
          educationLevel: 'grade_9_10',
          academicYear: 9,
          semester: 2,
          creditHours: 2,
          ects: 3,
          learningObjectives: [
            'Understand computer hardware, software, and operating systems',
            'Use word processors, spreadsheets, and presentation tools effectively',
            'Apply safe internet practices and digital literacy fundamentals',
          ],
          description: 'Introduction to computing, office productivity, and digital citizenship for Grade 9.',
        },
        // Grade 10
        {
          courseCode: 'MATH1001',
          title: 'Mathematics — Grade 10',
          educationLevel: 'grade_9_10',
          academicYear: 10,
          semester: 1,
          creditHours: 4,
          ects: 5,
          learningObjectives: [
            'Analyze polynomial, exponential, and logarithmic functions',
            'Solve coordinate geometry, circle theorems, and solid mensuration problems',
            'Master trigonometric functions and identities',
          ],
          description: 'Grade 10 Mathematics preparing students for national secondary assessments and preparatory tracks.',
        },
        {
          courseCode: 'PHYS1001',
          title: 'Physics — Grade 10',
          educationLevel: 'grade_9_10',
          academicYear: 10,
          semester: 1,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Understand projectile and circular motion dynamics',
            'Analyze electrostatics, DC circuits, Ohm law, and electrical power',
            'Examine magnetism, electromagnetic induction, and wave optics',
          ],
          description: 'Electricity, magnetism, optics, and kinematics for Grade 10.',
        },
        {
          courseCode: 'CHEM1001',
          title: 'Chemistry — Grade 10',
          educationLevel: 'grade_9_10',
          academicYear: 10,
          semester: 1,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Explore organic hydrocarbons: alkanes, alkenes, alkynes, and alcohols',
            'Classify acids, bases, salts, and pH calculations',
            'Understand redox reactions, electrolysis, and industrial chemistry in Ethiopia',
          ],
          description: 'Inorganic reactions, electrochemistry, and introductory organic chemistry for Grade 10.',
        },
        {
          courseCode: 'BIOL1001',
          title: 'Biology — Grade 10',
          educationLevel: 'grade_9_10',
          academicYear: 10,
          semester: 2,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Understand Mendelian genetics, DNA structure, and inheritance',
            'Study plant transport, photosynthesis, and nervous system coordination',
            'Examine conservation of natural resources and biotechnology',
          ],
          description: 'Genetics, biotechnology, human nervous/endocrine systems, and ecology for Grade 10.',
        },
        {
          courseCode: 'ENGL1001',
          title: 'English — Grade 10',
          educationLevel: 'grade_9_10',
          academicYear: 10,
          semester: 2,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Analyze academic texts and summarize key arguments',
            'Master complex clauses, reported speech, and essay writing',
            'Prepare for national secondary school English examinations',
          ],
          description: 'Grade 10 English grammar, comprehension, and composition skills.',
        },
        {
          courseCode: 'IT1002',
          title: 'Information Technology — Grade 10',
          educationLevel: 'grade_9_10',
          academicYear: 10,
          semester: 2,
          creditHours: 2,
          ects: 3,
          learningObjectives: [
            'Design simple relational databases and queries',
            'Build structured web pages using HTML and CSS',
            'Develop algorithmic thinking and flowchart problem-solving skills',
          ],
          description: 'Databases, web authoring, and foundational programming logic for Grade 10.',
        },
      ];

      await Course.insertMany(
        grade910Courses.map((c) => ({
          ...c,
          units: courseUnitsByCode[c.courseCode] || [],
          university: moe._id,
          program: grade910Prog._id,
          verificationStatus: 'verified',
          sourceUrl: 'https://moe.gov.et',
          verifiedBy: adminId,
          verifiedAt: new Date(),
        }))
      );
      console.log(`✅ [Education Seeds] Seeded ${grade910Courses.length} Grade 9-10 courses.`);
    }

    // 4. Seed Remedial Courses if none exist
    const remedialCount = await Course.countDocuments({ educationLevel: 'remedial' });
    if (remedialCount === 0) {
      const remedialCourses = [
        {
          courseCode: 'REM-MATH101',
          title: 'Remedial Mathematics',
          educationLevel: 'remedial',
          academicYear: 1,
          semester: 1,
          creditHours: 4,
          ects: 6,
          learningObjectives: [
            'Master equations, inequalities, functions, and conic sections',
            'Solve trigonometric identities, matrices, and determinants',
            'Build readiness in limits, derivatives, and introductory integrals',
          ],
          description: 'University Remedial Mathematics bridging high school algebra/geometry to Freshman calculus.',
        },
        {
          courseCode: 'REM-PHYS101',
          title: 'Remedial Physics',
          educationLevel: 'remedial',
          academicYear: 1,
          semester: 1,
          creditHours: 4,
          ects: 5,
          learningObjectives: [
            'Solve kinematics, projectile, and rotational dynamics problems',
            'Understand conservation of momentum, energy, and gravitation',
            'Analyze electrostatics, circuits, magnetism, and waves',
          ],
          description: 'Intensive remedial physics covering mechanics, thermodynamics, and electromagnetism.',
        },
        {
          courseCode: 'REM-CHEM101',
          title: 'Remedial Chemistry',
          educationLevel: 'remedial',
          academicYear: 1,
          semester: 1,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Master stoichiometry, gas laws, and solution concentration',
            'Analyze chemical kinetics, equilibrium, and acid-base equilibria',
            'Review organic functional groups and electrochemistry',
          ],
          description: 'University Remedial Chemistry preparing Natural Science students for Freshman studies.',
        },
        {
          courseCode: 'REM-BIOL101',
          title: 'Remedial Biology',
          educationLevel: 'remedial',
          academicYear: 1,
          semester: 2,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Examine cell structure, enzymes, and metabolic pathways',
            'Understand DNA replication, transcription, translation, and genetics',
            'Analyze human organ systems and ecological interactions',
          ],
          description: 'Remedial Biology strengthening cellular, molecular, and physiological foundations.',
        },
        {
          courseCode: 'REM-ENGL101',
          title: 'Remedial English',
          educationLevel: 'remedial',
          academicYear: 1,
          semester: 1,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Improve academic reading comprehension and critical vocabulary',
            'Eliminate common grammar and sentence structure errors',
            'Practice structured academic paragraph and essay writing',
          ],
          description: 'Remedial English communication skills for university entry readiness.',
        },
        {
          courseCode: 'REM-GEOG102',
          title: 'Remedial Geography',
          educationLevel: 'remedial',
          academicYear: 1,
          semester: 2,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Interpret topographic maps, projections, and GIS concepts',
            'Analyze climate systems, landforms, and population dynamics',
          ],
          description: 'Remedial Geography for Social Science stream university preparation.',
        },
        {
          courseCode: 'REM-HIST102',
          title: 'Remedial History',
          educationLevel: 'remedial',
          academicYear: 1,
          semester: 2,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Examine major milestones in Ethiopian and African history',
            'Analyze modern world history, civilizations, and global transformations',
          ],
          description: 'Remedial History for Social Science stream students.',
        },
        {
          courseCode: 'REM-ECON102',
          title: 'Remedial Economics',
          educationLevel: 'remedial',
          academicYear: 1,
          semester: 2,
          creditHours: 3,
          ects: 4,
          learningObjectives: [
            'Understand supply, demand, elasticity, and consumer behavior',
            'Analyze national income accounting, inflation, and monetary policy',
          ],
          description: 'Foundational microeconomics and macroeconomics for Remedial students.',
        },
      ];

      await Course.insertMany(
        remedialCourses.map((c) => ({
          ...c,
          units: courseUnitsByCode[c.courseCode] || [],
          university: moe._id,
          program: remedialProg._id,
          verificationStatus: 'verified',
          sourceUrl: 'https://moe.gov.et',
          verifiedBy: adminId,
          verifiedAt: new Date(),
        }))
      );
      console.log(`✅ [Education Seeds] Seeded ${remedialCourses.length} Remedial courses.`);
    }

    // 5. Seed Freshman Common Courses if none exist
    const freshmanCount = await Course.countDocuments({ educationLevel: 'freshman' });
    if (freshmanCount === 0) {
      const freshmanCourses = [
        {
          courseCode: 'FLEN1011',
          title: 'Communicative English Language Skills I',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 1,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Develop academic listening, speaking, reading, and note-taking skills',
            'Apply advanced grammar and academic vocabulary in university writing',
          ],
          description: 'Harmonized Freshman Year 1 common English course for Ethiopian universities.',
        },
        {
          courseCode: 'MATH1011F',
          title: 'Mathematics for Natural Sciences',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 1,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Apply propositional logic, set theory, and real/complex number systems',
            'Analyze functions, trigonometry, matrices, and analytic geometry',
          ],
          description: 'Freshman foundational university mathematics covering logic, algebra, matrices, and conics.',
        },
        {
          courseCode: 'PHYS1011',
          title: 'General Physics',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 1,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Analyze kinematics, Newton laws, work-energy, and conservation laws',
            'Examine fluid mechanics, heat, oscillations, and basic electromagnetism',
          ],
          description: 'Freshman General Physics for Natural Science and Engineering students.',
        },
        {
          courseCode: 'PSYC1011',
          title: 'General Psychology',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 1,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Understand sensation, perception, learning, memory, and motivation',
            'Explore personality theories, psychological disorders, and life skills',
          ],
          description: 'Harmonized Freshman General Psychology & Life Skills module.',
        },
        {
          courseCode: 'LOCT1011',
          title: 'Critical Thinking & Logic',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 1,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Evaluate deductive and inductive arguments and identify informal fallacies',
            'Apply categorical syllogisms and propositional truth-table proofs',
          ],
          description: 'Freshman Logic and Critical Thinking common course.',
        },
        {
          courseCode: 'GEES1011',
          title: 'Geography of Ethiopia and the Horn',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 1,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Examine the geology, topography, drainage, and climate of Ethiopia',
            'Analyze population distribution, agriculture, and natural resources',
          ],
          description: 'Harmonized Freshman course on the physical and human geography of Ethiopia and the Horn.',
        },
        {
          courseCode: 'ANTH1012',
          title: 'Social Anthropology',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 2,
          creditHours: 2,
          ects: 4,
          learningObjectives: [
            'Understand culture, kinship, indigenous knowledge, and diversity in Ethiopia',
            'Apply anthropological perspectives to social institutions and development',
          ],
          description: 'Freshman Semester 2 Social Anthropology common course.',
        },
        {
          courseCode: 'MCIE1012',
          title: 'Moral and Civic Education',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 2,
          creditHours: 2,
          ects: 4,
          learningObjectives: [
            'Explore ethical theories, citizenship, democracy, and constitutionalism',
            'Promote civic responsibility and ethical decision-making',
          ],
          description: 'Freshman Moral and Civic Education module.',
        },
        {
          courseCode: 'EMTE1012',
          title: 'Introduction to Emerging Technologies',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 2,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Understand Data Science, Artificial Intelligence, IoT, and Augmented Reality',
            'Evaluate ethical and industrial impacts of emerging digital technologies',
          ],
          description: 'Harmonized Freshman common course on AI, Data Science, IoT, and digital innovation.',
        },
        {
          courseCode: 'ECON1012',
          title: 'Economics (Freshman Common)',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 2,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Analyze consumer utility, production theory, and market structures',
            'Understand GDP, fiscal policy, inflation, and economic growth',
          ],
          description: 'Freshman introductory Economics covering micro and macro fundamentals.',
        },
        {
          courseCode: 'ENTR1012',
          title: 'Entrepreneurship',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 2,
          creditHours: 3,
          ects: 5,
          learningObjectives: [
            'Develop opportunity recognition, business planning, and lean startup skills',
            'Understand SME financing, innovation, and venture management',
          ],
          description: 'Freshman Entrepreneurship and Business Development common course.',
        },
        {
          courseCode: 'GLTR1012',
          title: 'Global Trends',
          educationLevel: 'freshman',
          academicYear: 1,
          semester: 2,
          creditHours: 2,
          ects: 4,
          learningObjectives: [
            'Analyze international relations, diplomacy, and globalization',
            'Examine regional integration, peace, and global environmental challenges',
          ],
          description: 'Freshman Global Trends and International Affairs module.',
        },
      ];

      await Course.insertMany(
        freshmanCourses.map((c) => ({
          ...c,
          units: courseUnitsByCode[c.courseCode] || [],
          university: moe._id,
          program: freshmanProg._id,
          verificationStatus: 'verified',
          sourceUrl: 'https://moe.gov.et',
          verifiedBy: adminId,
          verifiedAt: new Date(),
        }))
      );
      console.log(`✅ [Education Seeds] Seeded ${freshmanCourses.length} Freshman common courses.`);
    }

    // 6. Enrich existing Grade 9-10 / Remedial / Freshman courses with unit lessons if empty
    for (const [code, units] of Object.entries(courseUnitsByCode)) {
      await Course.updateMany(
        {
          courseCode: code,
          $or: [{ units: { $exists: false } }, { units: { $size: 0 } }],
        },
        { $set: { units } }
      );
    }

    // 7. Seed physical downloadable Study Guides across Grade 9-10, Remedial, and Freshman
    for (const spec of studyGuideFiles) {
      const course = await Course.findOne({ courseCode: spec.courseCode, educationLevel: spec.level });
      if (!course) continue;

      const filePath = path.join(uploadDir, spec.fileName);
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, `%PDF-1.4\n% ${spec.title}\n\n${spec.body}\n%%EOF`, 'utf8');
      }
      const stats = fs.statSync(filePath);

      const exists = await LearningResource.findOne({
        course: course._id,
        title: spec.title,
      });
      if (!exists) {
        await LearningResource.create({
          title: spec.title,
          description: spec.description,
          university: course.university,
          program: course.program,
          course: course._id,
          educationLevel: spec.level,
          academicYear: course.academicYear,
          semester: course.semester,
          documentType: spec.documentType,
          fileFormat: 'pdf',
          fileUrl: `/uploads/education/${spec.fileName}`,
          originalFileName: spec.fileName,
          fileSizeBytes: stats.size,
          mimeType: 'application/pdf',
          sourceUrl: 'https://moe.gov.et',
          sourceDocument: 'Ethiopian MoE Curriculum & Bedo Academy Style Study Guide',
          provenanceType: 'official_university',
          verificationStatus: 'verified',
          uploadedBy: ownerId,
          reviewer: ownerId,
          verifiedAt: new Date(),
          downloadCount: 25,
        });
      }
    }

    // 8. Seed initial sample resources & quizzes (legacy baseline) + full trackAssessments
    const seedTrackSamples = async (level, courseCode, resourceData, assessmentData, questionsData) => {
      const course = await Course.findOne({ courseCode, educationLevel: level });
      if (!course) return;

      const existingRes = await LearningResource.countDocuments({ course: course._id });
      if (existingRes === 0) {
        await LearningResource.create({
          ...resourceData,
          university: course.university,
          program: course.program,
          course: course._id,
          educationLevel: level,
          academicYear: course.academicYear,
          semester: course.semester,
          provenanceType: 'official_university',
          verificationStatus: 'verified',
          uploadedBy: ownerId,
          reviewer: ownerId,
          verifiedAt: new Date(),
        });
      }

      const existingAss = await Assessment.countDocuments({ course: course._id });
      if (existingAss === 0) {
        const ass = await Assessment.create({
          ...assessmentData,
          university: course.university,
          program: course.program,
          course: course._id,
          educationLevel: level,
          academicYear: course.academicYear,
          semester: course.semester,
          provenance: 'Ethiopian MoE Harmonized Practice Bank',
          isAiGenerated: false,
          verificationStatus: 'verified',
          createdBy: ownerId,
        });

        await Question.insertMany(
          questionsData.map((q, idx) => ({
            ...q,
            assessment: ass._id,
            order: idx + 1,
          }))
        );
      }
    };

    await seedTrackSamples(
      'grade_9_10',
      'MATH0901',
      {
        title: 'Grade 9 Mathematics: Algebra, Equations & Plane Geometry Notes',
        description: 'Official MoE-aligned study notes covering sets, quadratic equations, congruence, and trigonometric ratios.',
        documentType: 'lecture_notes',
        fileFormat: 'pdf',
        fileUrl: 'https://moe.gov.et',
        originalFileName: 'Grade9_Mathematics_Notes.pdf',
      },
      {
        title: 'Grade 9 Mathematics Practice Quiz',
        instructions: 'Answer these core Grade 9 Algebra and Geometry questions.',
        assessmentType: 'quiz',
        timeLimitMinutes: 20,
        totalMarks: 20,
        difficulty: 'beginner',
      },
      [
        {
          questionType: 'multiple_choice',
          questionText: 'What are the solutions of the quadratic equation x^2 - 5x + 6 = 0?',
          options: [
            { optionId: 'A', text: 'x = 1 and x = 6', isCorrect: false },
            { optionId: 'B', text: 'x = 2 and x = 3', isCorrect: true, explanation: 'Factoring gives (x - 2)(x - 3) = 0, so x = 2 or x = 3.' },
            { optionId: 'C', text: 'x = -2 and x = -3', isCorrect: false },
            { optionId: 'D', text: 'x = -1 and x = 6', isCorrect: false },
          ],
          points: 10,
        },
        {
          questionType: 'multiple_choice',
          questionText: 'In a right-angled triangle, if the opposite side is 3 and the hypotenuse is 5, what is sin(theta)?',
          options: [
            { optionId: 'A', text: '3/5', isCorrect: true, explanation: 'sin(theta) = opposite / hypotenuse = 3/5.' },
            { optionId: 'B', text: '4/5', isCorrect: false },
            { optionId: 'C', text: '3/4', isCorrect: false },
            { optionId: 'D', text: '5/3', isCorrect: false },
          ],
          points: 10,
        },
      ]
    );

    await seedTrackSamples(
      'remedial',
      'REM-MATH101',
      {
        title: 'Remedial Mathematics: Functions, Matrices & Limits Handbook',
        description: 'Comprehensive Remedial module covering domain/range, matrix inverses, trigonometric identities, and limits.',
        documentType: 'student_handout',
        fileFormat: 'pdf',
        fileUrl: 'https://moe.gov.et',
        originalFileName: 'Remedial_Mathematics_Handbook.pdf',
      },
      {
        title: 'Remedial Mathematics Readiness Mock Quiz',
        instructions: 'Test your readiness in functions, matrices, and calculus limits.',
        assessmentType: 'mock_exam',
        timeLimitMinutes: 30,
        totalMarks: 20,
        difficulty: 'intermediate',
      },
      [
        {
          questionType: 'multiple_choice',
          questionText: 'What is the determinant of the 2x2 matrix [[4, 3], [2, 5]]?',
          options: [
            { optionId: 'A', text: '14', isCorrect: true, explanation: 'det = (4 * 5) - (3 * 2) = 20 - 6 = 14.' },
            { optionId: 'B', text: '26', isCorrect: false },
            { optionId: 'C', text: '10', isCorrect: false },
            { optionId: 'D', text: '7', isCorrect: false },
          ],
          points: 10,
        },
        {
          questionType: 'multiple_choice',
          questionText: 'What is the limit as x approaches 2 of (x^2 - 4) / (x - 2)?',
          options: [
            { optionId: 'A', text: '0', isCorrect: false },
            { optionId: 'B', text: '2', isCorrect: false },
            { optionId: 'C', text: '4', isCorrect: true, explanation: '(x^2 - 4)/(x - 2) simplifies to x + 2 for x != 2, so the limit as x -> 2 is 4.' },
            { optionId: 'D', text: 'Undefined', isCorrect: false },
          ],
          points: 10,
        },
      ]
    );

    await seedTrackSamples(
      'freshman',
      'LOCT1011',
      {
        title: 'Freshman Critical Thinking & Logic: Arguments & Fallacies Guide',
        description: 'Harmonized Freshman module notes on deductive/inductive reasoning, validity, soundness, and informal fallacies.',
        documentType: 'lecture_notes',
        fileFormat: 'pdf',
        fileUrl: 'https://moe.gov.et',
        originalFileName: 'Freshman_Logic_Critical_Thinking.pdf',
      },
      {
        title: 'Freshman Critical Thinking & Logic Midterm Practice',
        instructions: 'Practice identifying valid argument forms and informal fallacies.',
        assessmentType: 'midterm',
        timeLimitMinutes: 30,
        totalMarks: 20,
        difficulty: 'intermediate',
      },
      [
        {
          questionType: 'multiple_choice',
          questionText: 'Which argument form is known as Modus Ponens?',
          options: [
            { optionId: 'A', text: 'If P then Q; Q; therefore P', isCorrect: false },
            { optionId: 'B', text: 'If P then Q; P; therefore Q', isCorrect: true, explanation: 'Modus Ponens affirms the antecedent: P -> Q, P |- Q.' },
            { optionId: 'C', text: 'If P then Q; not P; therefore not Q', isCorrect: false },
            { optionId: 'D', text: 'P or Q; P; therefore not Q', isCorrect: false },
          ],
          points: 10,
        },
        {
          questionType: 'multiple_choice',
          questionText: 'Attacking the character of the person making an argument rather than the argument itself is called:',
          options: [
            { optionId: 'A', text: 'Straw Man', isCorrect: false },
            { optionId: 'B', text: 'Ad Hominem', isCorrect: true, explanation: 'Ad Hominem targets the arguer instead of addressing the reasoning.' },
            { optionId: 'C', text: 'Slippery Slope', isCorrect: false },
            { optionId: 'D', text: 'False Dilemma', isCorrect: false },
          ],
          points: 10,
        },
      ]
    );

    // 9. Seed all Bedo Academy-aligned trackAssessments idempotently
    for (const spec of trackAssessments) {
      const course = await Course.findOne({ courseCode: spec.courseCode, educationLevel: spec.level });
      if (!course) continue;

      const exists = await Assessment.findOne({ course: course._id, title: spec.title });
      if (!exists) {
        const ass = await Assessment.create({
          title: spec.title,
          instructions: spec.instructions,
          university: course.university,
          program: course.program,
          course: course._id,
          educationLevel: spec.level,
          academicYear: course.academicYear,
          semester: course.semester,
          assessmentType: spec.assessmentType,
          timeLimitMinutes: spec.timeLimitMinutes,
          totalMarks: spec.questions.reduce((sum, q) => sum + (q.points || 10), 0),
          difficulty: spec.difficulty,
          provenance: 'Ethiopian MoE Harmonized Practice Bank',
          isAiGenerated: false,
          verificationStatus: 'verified',
          createdBy: ownerId,
        });

        await Question.insertMany(
          spec.questions.map((q, idx) => ({
            questionType: 'multiple_choice',
            questionText: q.questionText,
            options: q.options,
            points: q.points || 10,
            assessment: ass._id,
            order: idx + 1,
          }))
        );
      }
    }
  } catch (err) {
    console.error('❌ [Foundational Education Seeds Error]:', err.message);
  }
};

module.exports = { seedFoundationalEducationData };
