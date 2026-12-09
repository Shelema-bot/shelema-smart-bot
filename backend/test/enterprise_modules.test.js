const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Channel = require('../src/models/Channel');
const BroadcastPost = require('../src/models/BroadcastPost');
const SystemSetting = require('../src/models/SystemSetting');
const { generateToken } = require('../src/utils/telegramAuth');

let adminUser;
let studentUser;
let adminToken;
let studentToken;
let createdChannelId;
let createdBroadcastId;
let createdManagedUserId;

before(async () => {
  await connectDB();

  adminUser = await User.findOneAndUpdate(
    { telegramId: '998877001' },
    {
      telegramId: '998877001',
      username: 'enterprise_admin',
      firstName: 'Enterprise',
      lastName: 'Admin',
      role: 'admin',
      isAdmin: true,
      language: 'en',
    },
    { upsert: true, returnDocument: 'after' }
  );
  adminToken = generateToken(adminUser);

  studentUser = await User.findOneAndUpdate(
    { telegramId: '998877002' },
    {
      telegramId: '998877002',
      username: 'enterprise_student',
      firstName: 'Enterprise',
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
  if (createdChannelId) {
    await Channel.findByIdAndDelete(createdChannelId).catch(() => {});
  }
  if (createdBroadcastId) {
    await BroadcastPost.findByIdAndDelete(createdBroadcastId).catch(() => {});
  }
  if (createdManagedUserId) {
    await User.findByIdAndDelete(createdManagedUserId).catch(() => {});
  }
  await Channel.deleteMany({ chatId: '@test_shelema_channel' }).catch(() => {});
  await BroadcastPost.deleteMany({ title: /Test Enterprise Broadcast/i }).catch(() => {});
  await User.deleteMany({ email: 'managed_test_2026@shelema.edu' }).catch(() => {});
  await mongoose.disconnect();
});

test('GET /api/channels seeds defaults and rejects non-admin access', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const unauthRes = await fetch(`http://localhost:${port}/api/channels`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(unauthRes.status, 403);

    const adminRes = await fetch(`http://localhost:${port}/api/channels`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminRes.status, 200);
    const body = await adminRes.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(Array.isArray(body.channels) && body.channels.length >= 1);
  } finally {
    server.close();
  }
});

test('POST/PUT/DELETE /api/channels and draft broadcast lifecycle', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Create channel
    const createRes = await fetch(`http://localhost:${port}/api/channels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Test Enterprise Channel',
        chatId: '@test_shelema_channel',
        category: 'education',
        description: 'Automated test channel',
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const createBody = await createRes.json();
    createdChannelId = createBody.channel._id;
    assert.strictEqual(createBody.channel.inviteUrl, 'https://t.me/test_shelema_channel');

    // 2. Update channel
    const updateRes = await fetch(`http://localhost:${port}/api/channels/${createdChannelId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: 'Updated Enterprise Channel' }),
    });
    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.channel.name, 'Updated Enterprise Channel');

    // 3. Create draft broadcast
    const bcRes = await fetch(`http://localhost:${port}/api/channels/broadcast`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Test Enterprise Broadcast',
        content: '*Hello Students!* New CS mock exams are live.',
        channelId: createdChannelId,
        buttons: [{ text: 'Open Bot', url: 'https://t.me/ShelemaSmartBot' }],
        mode: 'draft',
      }),
    });
    assert.strictEqual(bcRes.status, 201);
    const bcBody = await bcRes.json();
    createdBroadcastId = bcBody.broadcast._id;
    assert.strictEqual(bcBody.broadcast.status, 'draft');
    assert.strictEqual(bcBody.broadcast.buttons.length, 1);

    // 4. List broadcasts
    const listBcRes = await fetch(`http://localhost:${port}/api/channels/broadcasts`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(listBcRes.status, 200);
    const listBcBody = await listBcRes.json();
    assert.ok(listBcBody.broadcasts.some((b) => b._id === createdBroadcastId));

    // 5. Delete broadcast & channel
    const delBcRes = await fetch(`http://localhost:${port}/api/channels/broadcasts/${createdBroadcastId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(delBcRes.status, 200);
    createdBroadcastId = null;

    const delChRes = await fetch(`http://localhost:${port}/api/channels/${createdChannelId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(delChRes.status, 200);
    createdChannelId = null;
  } finally {
    server.close();
  }
});

test('POST /api/admin/users, PUT role & status manage users securely', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Create user
    const createRes = await fetch(`http://localhost:${port}/api/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        email: 'managed_test_2026@shelema.edu',
        password: 'password123',
        firstName: 'Managed',
        lastName: 'Student',
        role: 'user',
        language: 'om',
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const createBody = await createRes.json();
    createdManagedUserId = createBody.user._id;
    assert.strictEqual(createBody.user.role, 'user');
    assert.strictEqual(createBody.user.language, 'om');

    // 2. Promote to moderator
    const roleRes = await fetch(`http://localhost:${port}/api/admin/users/${createdManagedUserId}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ role: 'moderator' }),
    });
    assert.strictEqual(roleRes.status, 200);
    const roleBody = await roleRes.json();
    assert.strictEqual(roleBody.user.role, 'moderator');

    // 3. Block & unblock user
    const blockRes = await fetch(`http://localhost:${port}/api/admin/users/${createdManagedUserId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isBlocked: true }),
    });
    assert.strictEqual(blockRes.status, 200);
    const blockBody = await blockRes.json();
    assert.strictEqual(blockBody.user.isBlocked, true);
  } finally {
    server.close();
  }
});

test('GET and PUT /api/admin/settings persist system configuration & social links', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const getRes = await fetch(`http://localhost:${port}/api/admin/settings`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(getRes.status, 200);
    const getBody = await getRes.json();
    assert.strictEqual(getBody.status, 'ok');
    assert.ok(getBody.settings);
    assert.ok(getBody.runtime);

    const originalLang = getBody.settings.defaultLanguage || 'en';
    const putRes = await fetch(`http://localhost:${port}/api/admin/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        defaultLanguage: 'om',
        displayTimezone: 'Africa/Addis_Ababa',
      }),
    });
    assert.strictEqual(putRes.status, 200);
    const putBody = await putRes.json();
    assert.strictEqual(putBody.settings.defaultLanguage, 'om');
    assert.strictEqual(putBody.settings.displayTimezone, 'Africa/Addis_Ababa');

    // Restore original defaultLanguage
    await SystemSetting.findOneAndUpdate(
      { key: 'global' },
      { defaultLanguage: originalLang, displayTimezone: 'America/New_York' }
    );
  } finally {
    server.close();
  }
});

test('POST /api/admin/ai/draft validates required prompt', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const badRes = await fetch(`http://localhost:${port}/api/admin/ai/draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ prompt: '' }),
    });
    assert.strictEqual(badRes.status, 400);
  } finally {
    server.close();
  }
});
