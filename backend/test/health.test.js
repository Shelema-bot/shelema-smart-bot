const { test } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

test('GET /api/health returns 200 OK with expected structure', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/api/health`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.strictEqual(body.service, 'Shelema Smart Bot API');
    assert.strictEqual(typeof body.uptimeSeconds, 'number');
    assert.ok(body.timestamp);
    assert.ok(body.database);
    assert.ok(body.displayTimezone, 'displayTimezone must be present');
  } finally {
    server.close();
  }
});

test('GET / returns 200 with service info', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://localhost:${port}/`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.status, 'active');
    assert.strictEqual(body.healthCheck, '/api/health');
  } finally {
    server.close();
  }
});
