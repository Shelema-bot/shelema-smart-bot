const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const { seedEducationData } = require('../src/seeds/educationSeeds');
const University = require('../src/models/education/University');
const Course = require('../src/models/education/Course');
const Assessment = require('../src/models/education/Assessment');
const Question = require('../src/models/education/Question');
const Project = require('../src/models/education/Project');
const User = require('../src/models/User');
const { generateToken } = require('../src/utils/telegramAuth');

let adminToken;
let studentToken;
let testUni;
let testCourse;
let testAssessment;

before(async () => {
  await connectDB();
  await seedEducationData();

  let adminUser = await User.findOne({ role: 'admin' });
  if (!adminUser) {
    adminUser = await User.create({
      telegramId: 'test_admin_id',
      username: 'admin',
      role: 'admin',
      language: 'en',
    });
  }
  adminToken = generateToken(adminUser);

  testUni = await University.findOne({ shortCode: 'AAU' });
  testCourse = await Course.findOne({ courseCode: 'CoSc2031' }); // Data Structures
});

after(async () => {
  await mongoose.disconnect();
});

test('GET /api/education/universities returns verified Ethiopian universities', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/education/universities`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(body.universities.length >= 7, 'Expected at least 7 verified universities');
    assert.ok(body.universities.some((u) => u.shortCode === 'AAU'));
    assert.ok(body.universities.some((u) => u.shortCode === 'ASTU'));
    assert.ok(body.universities.some((u) => u.shortCode === 'HU'));
  } finally {
    server.close();
  }
});

test('GET /api/education/courses supports university, year, and semester filters', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(
      `http://localhost:${port}/api/education/courses?universityId=${testUni._id}&academicYear=2&semester=1`
    );
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(body.courses.length > 0);
    body.courses.forEach((c) => {
      assert.strictEqual(c.academicYear, 2);
      assert.strictEqual(c.semester, 1);
    });
  } finally {
    server.close();
  }
});

test('Assessment flow strictly protects answer keys from leaking before submission', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Create a test assessment with questions
    const createdAss = await Assessment.create({
      title: 'Data Structures Trees & Heaps Quiz',
      instructions: 'Answer all multiple choice questions',
      university: testUni._id,
      program: testCourse.program,
      course: testCourse._id,
      academicYear: 2,
      semester: 1,
      assessmentType: 'quiz',
      difficulty: 'intermediate',
      createdBy: (await User.findOne({ role: 'admin' }))._id,
    });

    const question = await Question.create({
      assessment: createdAss._id,
      questionType: 'multiple_choice',
      questionText: 'What is the worst-case time complexity of searching in a Binary Search Tree (BST)?',
      options: [
        { optionId: 'A', text: 'O(1)', isCorrect: false },
        { optionId: 'B', text: 'O(log n)', isCorrect: false },
        { optionId: 'C', text: 'O(n)', isCorrect: true, explanation: 'In a skewed or degenerate BST, search degrades to linear time O(n).' },
        { optionId: 'D', text: 'O(n log n)', isCorrect: false },
      ],
      points: 5,
      order: 1,
    });

    // 2. Fetch for practice (take) - verify isCorrect is stripped!
    const takeRes = await fetch(`http://localhost:${port}/api/education/assessments/${createdAss._id}/take`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(takeRes.status, 200);
    const takeBody = await takeRes.json();
    const fetchedQ = takeBody.questions[0];

    // Ensure NO option has isCorrect property exposed!
    fetchedQ.options.forEach((opt) => {
      assert.strictEqual(opt.isCorrect, undefined, 'CRITICAL: Answer key leaked in practice query!');
    });

    // 3. Submit answers and verify scoring & evaluation
    const submitRes = await fetch(`http://localhost:${port}/api/education/assessments/${createdAss._id}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        answers: [{ questionId: question._id.toString(), selectedOptionId: 'C' }],
        timeSpentSeconds: 45,
      }),
    });
    assert.strictEqual(submitRes.status, 200);
    const submitBody = await submitRes.json();
    assert.strictEqual(submitBody.result.score, 5);
    assert.strictEqual(submitBody.result.percentage, 100);
    assert.strictEqual(submitBody.result.passed, true);
    assert.strictEqual(submitBody.result.answers[0].isCorrect, true);
  } finally {
    server.close();
  }
});

test('Worked project creation, category filtering, and retrieval', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const adminUser = await User.findOne({ role: 'admin' });
    const project = await Project.create({
      title: 'Full-Stack Student Record System',
      difficulty: 'intermediate',
      category: 'web_development',
      description: 'Educational web application implementing CRUD and JWT authentication.',
      learningObjectives: ['Design normalized schemas', 'Implement REST API endpoints'],
      recommendedTechnologies: ['Node.js', 'Express', 'MongoDB'],
      databaseDesign: 'User (1) <---> (N) CourseEnrollment',
      steps: [
        {
          stepNumber: 1,
          title: 'Initialize Express and Mongoose',
          description: 'Set up database connection and app boilerplate.',
          codeSnippet: 'const express = require("express"); const app = express();',
          language: 'javascript',
        },
      ],
      createdBy: adminUser._id,
    });

    const res = await fetch(`http://localhost:${port}/api/education/projects?category=web_development`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.ok(body.projects.some((p) => p.title === 'Full-Stack Student Record System'));
  } finally {
    server.close();
  }
});

test('Admin can create, update, and delete a Course', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Create Course
    const createRes = await fetch(`http://localhost:${port}/api/education/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Advanced Compiler Design',
        courseCode: 'COSC4099',
        creditHours: 4,
        ects: 6,
        academicYear: 4,
        semester: 2,
        universityId: testUni._id,
        description: 'Lexical analysis, parsing, and LLVM intermediate code generation.',
        prerequisites: ['CoSc2031'],
        learningObjectives: ['Build a recursive descent parser'],
      }),
    });

    assert.strictEqual(createRes.status, 201);
    const createBody = await createRes.json();
    assert.strictEqual(createBody.status, 'ok');
    const createdCourseId = createBody.course._id;
    assert.strictEqual(createBody.course.courseCode, 'COSC4099');

    // 2. Update Course
    const updateRes = await fetch(`http://localhost:${port}/api/education/courses/${createdCourseId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Modern Compiler Architecture',
        creditHours: 5,
      }),
    });

    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.course.title, 'Modern Compiler Architecture');
    assert.strictEqual(updateBody.course.creditHours, 5);

    // 3. Delete Course
    const deleteRes = await fetch(`http://localhost:${port}/api/education/courses/${createdCourseId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.strictEqual(deleteRes.status, 200);
    const deleteBody = await deleteRes.json();
    assert.strictEqual(deleteBody.status, 'ok');

    // Verify course is gone
    const checkRes = await fetch(`http://localhost:${port}/api/education/courses/${createdCourseId}`);
    assert.strictEqual(checkRes.status, 404);
  } finally {
    server.close();
  }
});

test('Admin can upload, update, and delete Video Tutorials and Exam Papers', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Upload Video Tutorial
    const uploadRes = await fetch(`http://localhost:${port}/api/education/resources/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Binary Search Trees & Heaps Video Lecture',
        description: 'Comprehensive 45-minute lecture on BST search, insertion, and balancing.',
        courseId: testCourse._id,
        documentType: 'video_tutorial',
        fileFormat: 'youtube',
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        fileUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        instructorName: 'Dr. Gemechu',
        durationMinutes: 45,
        provenanceType: 'youtube_channel',
      }),
    });

    assert.strictEqual(uploadRes.status, 201);
    const uploadBody = await uploadRes.json();
    assert.strictEqual(uploadBody.status, 'ok');
    const resourceId = uploadBody.resource._id;
    assert.strictEqual(uploadBody.resource.documentType, 'video_tutorial');
    assert.strictEqual(uploadBody.resource.durationMinutes, 45);

    // 2. Update Resource
    const updateRes = await fetch(`http://localhost:${port}/api/education/resources/${resourceId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'AVL & Red-Black Trees Video Masterclass',
        durationMinutes: 60,
      }),
    });

    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.resource.title, 'AVL & Red-Black Trees Video Masterclass');
    assert.strictEqual(updateBody.resource.durationMinutes, 60);

    // 3. Verify Resource toggle
    const verifyRes = await fetch(`http://localhost:${port}/api/education/resources/${resourceId}/verify`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        verificationStatus: 'verified',
      }),
    });
    assert.strictEqual(verifyRes.status, 200);

    // 4. Delete Resource
    const deleteRes = await fetch(`http://localhost:${port}/api/education/resources/${resourceId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    assert.strictEqual(deleteRes.status, 200);
  } finally {
    server.close();
  }
});

test('Admin can create, inspect with answers, update, and delete Assessments', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Create Exam
    const createRes = await fetch(`http://localhost:${port}/api/education/assessments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Algorithms Final Mock Examination',
        instructions: 'Answer all 40 questions within 120 minutes.',
        courseId: testCourse._id,
        assessmentType: 'mock_exam',
        timeLimitMinutes: 120,
        totalMarks: 100,
        difficulty: 'advanced',
      }),
    });

    assert.strictEqual(createRes.status, 201);
    const createBody = await createRes.json();
    const examId = createBody.assessment._id;

    // 2. Add question to Exam
    const addQRes = await fetch(`http://localhost:${port}/api/education/assessments/${examId}/questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        questionText: 'Which graph algorithm uses a min-priority queue to find single-source shortest paths?',
        questionType: 'multiple_choice',
        options: [
          { optionId: 'A', text: 'Kruskal Algorithm', isCorrect: false },
          { optionId: 'B', text: 'Dijkstra Algorithm', isCorrect: true, explanation: 'Dijkstra uses a min-priority queue.' },
          { optionId: 'C', text: 'Floyd-Warshall', isCorrect: false },
          { optionId: 'D', text: 'Bellman-Ford', isCorrect: false },
        ],
        points: 5,
      }),
    });

    assert.strictEqual(addQRes.status, 201);

    // 3. Inspect Exam WITH answers (Admin endpoint)
    const adminInspectRes = await fetch(`http://localhost:${port}/api/education/assessments/${examId}/admin`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.strictEqual(adminInspectRes.status, 200);
    const inspectBody = await adminInspectRes.json();
    assert.strictEqual(inspectBody.questions.length, 1);
    // Correct key is visible to admin
    const optionB = inspectBody.questions[0].options.find((o) => o.optionId === 'B');
    assert.strictEqual(optionB.isCorrect, true);

    // 4. Update Exam metadata
    const updateRes = await fetch(`http://localhost:${port}/api/education/assessments/${examId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'National Exit Exam Mock 2026',
        difficulty: 'advanced',
      }),
    });

    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.assessment.title, 'National Exit Exam Mock 2026');

    // 5. Delete Exam
    const deleteRes = await fetch(`http://localhost:${port}/api/education/assessments/${examId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.strictEqual(deleteRes.status, 200);
  } finally {
    server.close();
  }
});

test('Education module seeds and filters Grade 9-10, Remedial, and Freshman courses', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Verify Grade 9-10 courses
    const g910Res = await fetch(
      `http://localhost:${port}/api/education/courses?educationLevel=grade_9_10`
    );
    assert.strictEqual(g910Res.status, 200);
    const g910Body = await g910Res.json();
    assert.ok(g910Body.courses.length >= 12, 'Expected Grade 9-10 seeded courses');
    assert.ok(g910Body.courses.some((c) => c.academicYear === 9));
    assert.ok(g910Body.courses.some((c) => c.academicYear === 10));

    // 2. Verify Remedial courses
    const remRes = await fetch(
      `http://localhost:${port}/api/education/courses?educationLevel=remedial`
    );
    assert.strictEqual(remRes.status, 200);
    const remBody = await remRes.json();
    assert.ok(remBody.courses.length >= 8, 'Expected Remedial seeded courses');
    assert.ok(remBody.courses.every((c) => c.educationLevel === 'remedial'));

    // 3. Verify Freshman courses
    const frshRes = await fetch(
      `http://localhost:${port}/api/education/courses?educationLevel=freshman`
    );
    assert.strictEqual(frshRes.status, 200);
    const frshBody = await frshRes.json();
    assert.ok(frshBody.courses.length >= 12, 'Expected Freshman seeded courses');
    assert.ok(frshBody.courses.every((c) => c.educationLevel === 'freshman'));

    // 3.5 Verify Bedo-aligned unit lessons, study guides & quizzes across tracks
    const math09 = g910Body.courses.find((c) => c.courseCode === 'MATH0901');
    assert.ok(math09 && Array.isArray(math09.units) && math09.units.length >= 3, 'Expected unit lessons on MATH0901');
    assert.ok(math09.units[0].workedExample, 'Expected whiteboard worked example in unit');

    const [g910ResourceRes, remAssRes, frshAssRes] = await Promise.all([
      fetch(`http://localhost:${port}/api/education/resources?educationLevel=grade_9_10`),
      fetch(`http://localhost:${port}/api/education/assessments?educationLevel=remedial`),
      fetch(`http://localhost:${port}/api/education/assessments?educationLevel=freshman`),
    ]);
    assert.strictEqual(g910ResourceRes.status, 200);
    assert.strictEqual(remAssRes.status, 200);
    assert.strictEqual(frshAssRes.status, 200);
    const g910ResourceBody = await g910ResourceRes.json();
    const remAssBody = await remAssRes.json();
    const frshAssBody = await frshAssRes.json();
    assert.ok(g910ResourceBody.resources.length >= 5, 'Expected Grade 9-10 study guides');
    assert.ok(remAssBody.assessments.length >= 3, 'Expected Remedial assessments');
    assert.ok(frshAssBody.assessments.length >= 4, 'Expected Freshman assessments');

    // 4. Admin can create & delete a Grade 10 course
    const moeUni = await University.findOne({ shortCode: 'MOE' });
    assert.ok(moeUni, 'MOE institution must be seeded');

    const createRes = await fetch(`http://localhost:${port}/api/education/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Civics & Ethical Education Grade 10',
        courseCode: 'CIV1099',
        educationLevel: 'grade_9_10',
        academicYear: 10,
        semester: 1,
        universityId: moeUni._id,
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const created = await createRes.json();
    assert.strictEqual(created.course.educationLevel, 'grade_9_10');
    assert.strictEqual(created.course.academicYear, 10);

    const delRes = await fetch(`http://localhost:${port}/api/education/courses/${created.course._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(delRes.status, 200);
  } finally {
    server.close();
  }
});
