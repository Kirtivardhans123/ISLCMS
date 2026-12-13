const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const app = require('./server');

test('temporary access expires for login and existing sessions without changing permanent admins', async t => {
  process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');
  const credentials = { email: 'temporary@example.org', password: 'local-test-password' };
  const user = new User({
    email: credentials.email, name: 'Test', role: 'Admin',
    password: await bcrypt.hash(credentials.password, 4)
  });
  t.mock.method(User, 'findOne', async () => user);
  t.mock.method(User, 'findById', () => ({ select: fields => {
    assert.ok(fields.includes('accessExpiresAt'));
    return user;
  }}));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await require('node:events').once(server, 'listening');
  const api = 'http://127.0.0.1:' + server.address().port + '/api/';
  const login = () => fetch(api + 'auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials)
  });
  const session = token => fetch(api + 'session', { headers: { Authorization: 'Bearer ' + token } });
  const permanent = jwt.verify((await (await login()).json()).token, process.env.JWT_SECRET);
  assert.ok(Math.abs(permanent.exp - permanent.iat - 86400) <= 1);
  user.accessExpiresAt = new Date(Date.now() + 60000);
  const { token } = await (await login()).json();
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).exp, Math.floor(user.accessExpiresAt.getTime() / 1000));
  assert.equal((await session(token)).status, 204);
  user.accessExpiresAt = new Date(Date.now() - 1000);
  assert.equal((await session(token)).status, 401);
  assert.equal((await login()).status, 403);
  assert.ok(User.schema.indexes().some(([key, opts]) => key.accessExpiresAt && opts.expireAfterSeconds === 0));
});
