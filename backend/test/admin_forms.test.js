const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Form = require('../src/models/Form');
const FormSubmission = require('../src/models/FormSubmission');
const { generateToken } = require('../src/utils/telegramAuth');

let adminUser;
let studentUser;
let adminToken;
let studentToken;

before(async () => {
  await connectDB();

  // Create or retrieve an Admin user
  adminUser = await User.findOneAndUpdate(
    { telegramId: '999999001' },
    {
      telegramId: '999999001',
      username: 'test_admin',
      firstName: 'Test',
      lastName: 'Admin',
      role: 'admin',
      isAdmin: true,
      language: 'en',
    },
    { upsert: true, returnDocument: 'after' }
  );
  adminToken = generateToken(adminUser);

  // Create or retrieve a Student/Regular user
  studentUser = await User.findOneAndUpdate(
    { telegramId: '999999002' },
    {
      telegramId: '999999002',
      username: 'test_student',
      firstName: 'Test',
      lastName: 'Student',
      role: 'user',
      isAdmin: false,
      language: 'en',
    },
    { upsert: true, returnDocument: 'after' }
  );
  studentToken = generateToken(studentUser);
});

after(async () => {
  await Form.deleteMany({ title: /Test Form/i });
  await FormSubmission.deleteMany({ telegramId: { $in: ['999999001', '999999002', 'test_sub'] } });
  await mongoose.disconnect();
});

test('POST /api/forms creates a form when authenticated as admin', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/forms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Test Form: CS Student Feedback',
        description: 'Evaluating campus resources and course notes',
        fields: [
          { name: 'student_id', label: 'Student ID', type: 'text', required: true },
          { name: 'rating', label: 'Course Rating (1-5)', type: 'number', required: true },
          { name: 'comments', label: 'Additional Comments', type: 'textarea', required: false },
        ],
        isActive: true,
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.strictEqual(body.form.title, 'Test Form: CS Student Feedback');
    assert.strictEqual(body.form.fields.length, 3);
    assert.strictEqual(body.form.isActive, true);
  } finally {
    server.close();
  }
});

test('POST /api/forms rejects creation when requested by non-admin', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/forms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'Unauthorized Form Creation Attempt',
      }),
    });

    assert.strictEqual(res.status, 403);
  } finally {
    server.close();
  }
});

test('GET /api/forms returns active forms list', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/forms`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(Array.isArray(body.forms));
    assert.ok(body.forms.length >= 1);
  } finally {
    server.close();
  }
});

test('POST /api/forms/:id/submit submits response to dynamic form', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const form = await Form.findOne({ title: 'Test Form: CS Student Feedback' });
    assert.ok(form, 'Test form must exist');

    const res = await fetch(`http://localhost:${port}/api/forms/${form._id}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        telegramId: '999999002',
        telegramUsername: 'test_student',
        fullName: 'Test Student',
        answers: {
          student_id: 'UGR/1234/15',
          rating: 5,
          comments: 'Great materials provided!',
        },
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(body.submissionId);

    // Verify submission count incremented
    const updatedForm = await Form.findById(form._id);
    assert.strictEqual(updatedForm.submissionsCount, 1);
  } finally {
    server.close();
  }
});

test('GET /api/forms/:id/submissions returns responses to admin', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const form = await Form.findOne({ title: 'Test Form: CS Student Feedback' });
    const res = await fetch(`http://localhost:${port}/api/forms/${form._id}/submissions`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.strictEqual(body.totalSubmissions, 1);
    assert.ok(Array.isArray(body.formFields));
    assert.strictEqual(body.submissions[0].telegramId, '999999002');
  } finally {
    server.close();
  }
});

test('GET /api/forms/:id/export-csv streams CSV file to admin', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const form = await Form.findOne({ title: 'Test Form: CS Student Feedback' });
    const res = await fetch(`http://localhost:${port}/api/forms/${form._id}/export-csv`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.headers.get('content-type').includes('text/csv'));
    assert.ok(res.headers.get('content-disposition').includes('attachment; filename='));

    const csvText = await res.text();
    assert.ok(csvText.includes('Submission ID'));
    assert.ok(csvText.includes('Student ID'));
    assert.ok(csvText.includes('UGR/1234/15'));
    assert.ok(csvText.includes('Test Student'));
  } finally {
    server.close();
  }
});

test('PUT and PATCH /api/forms/:id update and toggle form active status', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const form = await Form.findOne({ title: 'Test Form: CS Student Feedback' });

    // 1. PATCH toggle isActive to false
    const patchRes = await fetch(`http://localhost:${port}/api/forms/${form._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isActive: false }),
    });
    assert.strictEqual(patchRes.status, 200);
    const patchBody = await patchRes.json();
    assert.strictEqual(patchBody.form.isActive, false);

    // 2. PUT update title
    const putRes = await fetch(`http://localhost:${port}/api/forms/${form._id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Updated Test Form: CS Student Feedback 2026',
        isActive: true,
      }),
    });
    assert.strictEqual(putRes.status, 200);
    const putBody = await putRes.json();
    assert.strictEqual(putBody.form.title, 'Updated Test Form: CS Student Feedback 2026');
    assert.strictEqual(putBody.form.isActive, true);
  } finally {
    server.close();
  }
});

test('GET /api/admin/stats returns platform statistics to admin', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/admin/stats`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(body.stats.users.total >= 2);
    assert.ok(body.stats.users.admins >= 1);
    assert.ok(body.stats.forms.total >= 1);
    assert.ok(body.stats.forms.submissions >= 1);
  } finally {
    server.close();
  }
});
