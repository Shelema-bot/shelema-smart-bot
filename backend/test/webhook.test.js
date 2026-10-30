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
    const callbacks = ['menu_main', 'auth_login', 'menu_login', 'menu_support', 'support_cancel'];
    for (const data of callbacks) {
      const mockCallback = {
        update_id: Math.floor(Math.random() * 100000) + 1000,
        callback_query: {
          id: `cb_test_${data}`,
          from: {
            id: 8324873349,
            first_name: 'Shelema',
            username: 'Shelemaagari',
          },
          data,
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
    }
  } finally {
    server.close();
  }
});

test('POST /telegram-webhook handles text buttons for Dashboard Login and Direct Support', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const textButtons = [
      'Dashboard Login',
      '🔐 Dashboard Login',
      'Direct Support',
      '💬 Direct Support',
      '/support I need help with CS materials',
    ];

    for (const text of textButtons) {
      const mockUpdate = {
        update_id: Math.floor(Math.random() * 100000) + 1000,
        message: {
          message_id: 60,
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

test('POST /telegram-webhook handles unregistered user login and auth_register callback safely', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Unregistered user sends login request
    const mockUnregisteredLogin = {
      update_id: 999991,
      callback_query: {
        id: 'cb_unregistered_login',
        from: {
          id: 555555555,
          first_name: 'Unregistered',
          username: 'unregistered_test',
        },
        data: 'auth_login',
      },
    };

    const loginRes = await fetch(`http://localhost:${port}/telegram-webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(mockUnregisteredLogin),
    });
    assert.strictEqual(loginRes.status, 200);

    // 2. Unregistered user clicks Register button
    const mockRegisterClick = {
      update_id: 999992,
      callback_query: {
        id: 'cb_unregistered_register',
        from: {
          id: 555555555,
          first_name: 'Unregistered',
          username: 'unregistered_test',
        },
        data: 'auth_register',
      },
    };

    const registerRes = await fetch(`http://localhost:${port}/telegram-webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(mockRegisterClick),
    });
    assert.strictEqual(registerRes.status, 200);
  } finally {
    server.close();
  }
});
