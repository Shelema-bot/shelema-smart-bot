const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Result = require('../src/models/Result');
const { generateToken } = require('../src/utils/telegramAuth');

let adminUser;
let adminToken;

before(async () => {
  await connectDB();

  adminUser = await User.findOneAndUpdate(
    { telegramId: '999999001' },
    {
      telegramId: '999999001',
      username: 'result_admin',
      fullName: 'Result Admin',
      role: 'admin',
      isAdmin: true,
      language: 'en',
    },
    { upsert: true, returnDocument: 'after' }
  );
  adminToken = generateToken(adminUser);

  // Clean prior test records
  await Result.deleteMany({ studentId: { $in: ['RU/1234/16', 'UGR/9999/15'] } });

  // Create sample student result
  await Result.create({
    studentId: 'RU/1234/16',
    email: 'shelema.student@haramaya.edu.et',
    fullName: 'Shelema Agari',
    university: 'Haramaya University',
    department: 'Computer Science',
    academicYear: '2025/2026',
    semester: 'Semester 1',
    courses: [
      { courseCode: 'CoSc2011', courseName: 'Data Structures and Algorithms', creditHours: 4, grade: 'A', gradePoint: 4.0 },
      { courseCode: 'CoSc2021', courseName: 'Object Oriented Programming with Java', creditHours: 4, grade: 'A+', gradePoint: 4.0 },
      { courseCode: 'CoSc2031', courseName: 'Computer Architecture & Organization', creditHours: 3, grade: 'A-', gradePoint: 3.75 },
      { courseCode: 'Math2041', courseName: 'Discrete Mathematics for CS', creditHours: 3, grade: 'B+', gradePoint: 3.5 },
    ],
    gpa: 3.86,
    cgpa: 3.80,
    status: 'Promoted',
    remarks: 'Dean List - Excellent Academic Achievement',
  });
});

after(async () => {
  await Result.deleteMany({ studentId: { $in: ['RU/1234/16', 'UGR/9999/15'] } });
  await mongoose.disconnect();
});

test('POST /api/results allows admin to publish a new student grade report', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/results`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        studentId: 'UGR/9999/15',
        email: 'student.test@haramaya.edu.et',
        fullName: 'Test Student Record',
        semester: 'Semester 2',
        courses: [
          { courseCode: 'CoSc3012', courseName: 'Operating Systems', creditHours: 4, grade: 'A' },
          { courseCode: 'CoSc3022', courseName: 'Database Systems', creditHours: 4, grade: 'A' },
        ],
        gpa: 4.0,
        cgpa: 3.92,
        status: 'Distinction',
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.strictEqual(body.result.studentId, 'UGR/9999/15');
    assert.strictEqual(body.result.gpa, 4.0);
  } finally {
    server.close();
  }
});

test('GET /api/results/check queries result successfully by Student ID (e.g. RU/1234/16)', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/results/check?query=RU/1234/16`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.strictEqual(body.result.studentId, 'RU/1234/16');
    assert.strictEqual(body.result.fullName, 'Shelema Agari');
    assert.strictEqual(body.result.gpa, 3.86);
    assert.strictEqual(body.result.courses.length, 4);
  } finally {
    server.close();
  }
});

test('GET /api/results/check queries result successfully by Email', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(
      `http://localhost:${port}/api/results/check?query=shelema.student@haramaya.edu.et`
    );
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.strictEqual(body.result.studentId, 'RU/1234/16');
  } finally {
    server.close();
  }
});

test('GET /api/results/check returns 404 with polite message when ID or email not found', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/results/check?query=NON_EXISTENT_ID_999`);
    assert.strictEqual(res.status, 404);

    const body = await res.json();
    assert.strictEqual(body.status, 'error');
    assert.ok(
      body.message.includes('No result found for this email/ID'),
      'Must contain polite not found message'
    );
  } finally {
    server.close();
  }
});

test('Telegram webhook processes /result and Check Result text commands safely', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    for (const text of ['/result', 'Check Result', '📊 Check Result']) {
      const mockUpdate = {
        update_id: Math.floor(Math.random() * 100000) + 1000,
        message: {
          message_id: 120,
          from: {
            id: 8324873349,
            is_bot: false,
            first_name: 'Shelema',
            username: 'Shelemaagari',
          },
          chat: {
            id: 8324873349,
            first_name: 'Shelema',
            type: 'private',
          },
          date: Math.floor(Date.now() / 1000),
          text,
        },
      };

      const res = await fetch(`http://localhost:${port}/telegram-webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mockUpdate),
      });

      assert.strictEqual(res.status, 200);
    }
  } finally {
    server.close();
  }
});
