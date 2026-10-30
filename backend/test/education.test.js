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
