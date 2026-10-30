const { test } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

test('GET /telegram-webhook returns 200 OK with webhook diagnostics', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/telegram-webhook`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.strictEqual(body.mode, 'webhook');
    assert.ok(body.timestamp);
  } finally {
    server.close();
  }
});

test('POST /telegram-webhook handles update payload safely without crashing', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const mockUpdate = {
      update_id: 100001,
      message: {
        message_id: 42,
        from: {
          id: 999999999,
          is_bot: false,
          first_name: 'Tester',
          username: 'tester',
        },
        chat: {
          id: 999999999,
          first_name: 'Tester',
          type: 'private',
        },
        date: Math.floor(Date.now() / 1000),
        text: '/start',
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
  } finally {
    server.close();
  }
});

test('POST /telegram-webhook handles /register and /login commands safely', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    for (const cmd of ['/register', '/login', '/menu', '/forms', '/logout']) {
      const mockUpdate = {
        update_id: Math.floor(Math.random() * 100000) + 1000,
        message: {
          message_id: 50,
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
          text: cmd,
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

test('POST /telegram-webhook handles callback_query payload safely', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const mockCallback = {
      update_id: 100002,
      callback_query: {
        id: 'cb_test_123',
        from: {
          id: 999999999,
          first_name: 'Tester',
          username: 'tester',
        },
        data: 'menu_main',
      },
    };

    const res = await fetch(`http://localhost:${port}/telegram-webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(mockCallback),
    });

    assert.strictEqual(res.status, 200);
  } finally {
    server.close();
  }
});
