const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Conversation = require('../src/models/messaging/Conversation');
const Message = require('../src/models/messaging/Message');
const messagingService = require('../src/services/messaging.service');
const { generateToken } = require('../src/utils/telegramAuth');

let adminToken;
let testUser;

before(async () => {
  await connectDB();

  let adminUser = await User.findOne({ role: 'admin' });
  if (!adminUser) {
    adminUser = await User.create({
      telegramId: 'admin_test_id',
      username: 'admin',
      role: 'admin',
      language: 'en',
    });
  }
  adminToken = generateToken(adminUser);

  testUser = await User.findOne({ telegramId: 'subscriber_test_id' });
  if (!testUser) {
    testUser = await User.create({
      telegramId: 'subscriber_test_id',
      username: 'teststudent',
      firstName: 'Abebe',
      lastName: 'Kebede',
      role: 'user',
      language: 'en',
    });
  }
  await Conversation.deleteMany({ telegramChatId: 'subscriber_test_id' });
  await Message.deleteMany({ sender: testUser._id });
});

after(async () => {
  await mongoose.disconnect();
});

test('Subscriber message creation, inbox retrieval, admin reply and status resolution', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Subscriber sends a support message
    const { conversation, message } = await messagingService.sendMessageFromUser({
      user: testUser,
      telegramChatId: testUser.telegramId,
      content: 'Hello, I need help accessing the Operating Systems past exam questions.',
      telegramMessageId: '998877',
    });

    assert.ok(conversation._id);
    assert.strictEqual(conversation.unreadByAdminCount, 1);
    assert.strictEqual(message.senderRole, 'user');
    assert.strictEqual(message.content, 'Hello, I need help accessing the Operating Systems past exam questions.');

    // 2. Admin retrieves inbox via API
    const inboxRes = await fetch(`http://localhost:${port}/api/messages/inbox`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(inboxRes.status, 200);
    const inboxBody = await inboxRes.json();
    assert.strictEqual(inboxBody.status, 'ok');
    assert.ok(inboxBody.conversations.length > 0);
    const foundConvo = inboxBody.conversations.find((c) => c._id === conversation._id.toString());
    assert.ok(foundConvo, 'Created conversation should be present in inbox');

    // 3. Admin retrieves conversation details (marks read)
    const threadRes = await fetch(`http://localhost:${port}/api/messages/conversations/${conversation._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(threadRes.status, 200);
    const threadBody = await threadRes.json();
    assert.strictEqual(threadBody.status, 'ok');
    assert.ok(threadBody.messages.length >= 1);

    // 4. Admin replies to subscriber
    const replyRes = await fetch(`http://localhost:${port}/api/messages/conversations/${conversation._id}/reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        replyText: 'Hi Abebe, the OS exam questions are available in the CS Education tab under Year 3 Semester 1.',
      }),
    });
    assert.strictEqual(replyRes.status, 200);
    const replyBody = await replyRes.json();
    assert.strictEqual(replyBody.status, 'ok');
    assert.strictEqual(replyBody.message.senderRole, 'admin');

    // 5. Admin updates status to resolved
    const statusRes = await fetch(`http://localhost:${port}/api/messages/conversations/${conversation._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'resolved' }),
    });
    assert.strictEqual(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.strictEqual(statusBody.conversation.status, 'resolved');
  } finally {
    server.close();
  }
});
