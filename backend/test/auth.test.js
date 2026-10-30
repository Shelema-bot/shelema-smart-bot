const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const { getTranslation, locales } = require('../src/locales');

before(async () => {
  await connectDB();
});

after(async () => {
  await mongoose.disconnect();
});

test('Locales have entries for all 3 supported languages', () => {
  const languages = ['om', 'am', 'en'];
  languages.forEach((lang) => {
    assert.ok(locales[lang], `Missing locale bundle for ${lang}`);
    assert.ok(getTranslation(lang, 'welcome'), `Missing welcome text for ${lang}`);
    assert.ok(getTranslation(lang, 'languageChanged'), `Missing languageChanged text for ${lang}`);
  });
});

test('POST /api/auth/admin-login authenticates and returns JWT token', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'admin123' }),
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(body.token, 'Token must be present in login response');
    assert.strictEqual(body.user.role, 'admin');

    // Test GET /api/auth/me using token
    const meRes = await fetch(`http://localhost:${port}/api/auth/me`, {
      headers: { Authorization: `Bearer ${body.token}` },
    });
    assert.strictEqual(meRes.status, 200);
    const meBody = await meRes.json();
    assert.strictEqual(meBody.user.role, 'admin');

    // Test PUT /api/auth/language
    const langRes = await fetch(`http://localhost:${port}/api/auth/language`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${body.token}`,
      },
      body: JSON.stringify({ language: 'om' }),
    });
    assert.strictEqual(langRes.status, 200);
    const langBody = await langRes.json();
    assert.strictEqual(langBody.language, 'om');
  } finally {
    server.close();
  }
});

test('GET /api/auth/me rejects request without Bearer token', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/auth/me`);
    assert.strictEqual(res.status, 401);
  } finally {
    server.close();
  }
});
