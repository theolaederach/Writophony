const assert = require('node:assert/strict');
const test = require('node:test');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { createPlayers } = require('../db/users');
const { createSessionManager, hashToken } = require('../Functions/authSession');

function createTestStore() {
  const database = new Database(':memory:');
  database.exec(`
    CREATE TABLE players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE auth_sessions (
      token_hash TEXT PRIMARY KEY,
      player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
  `);
  return { database, players: createPlayers(database) };
}

test('new accounts use scrypt hashes and require exact credentials', async () => {
  const { database, players } = createTestStore();
  try {
    const id = await players.createPlayer('new_player', 'a-long-password');
    const storedHash = database.prepare('SELECT password_hash FROM players WHERE id = ?').get(id).password_hash;

    assert.match(storedHash, /^scrypt\$/);
    assert.equal(storedHash.includes('a-long-password'), false);
    assert.equal(await players.checkLogin('new_player', 'wrong-password'), null);
    assert.deepEqual(await players.checkLogin('new_player', 'a-long-password'), { id, name: 'new_player' });
    await assert.rejects(players.createPlayer('new_player', 'another-password'), /name already taken/);
  } finally {
    database.close();
  }
});

test('legacy plaintext and bcrypt passwords are upgraded after successful login', async () => {
  const { database, players } = createTestStore();
  try {
    const plainId = Number(database.prepare(
      'INSERT INTO players (name, password_hash) VALUES (?, ?)'
    ).run('legacy_plain', 'old-password').lastInsertRowid);
    const bcryptId = Number(database.prepare(
      'INSERT INTO players (name, password_hash) VALUES (?, ?)'
    ).run('legacy_bcrypt', bcrypt.hashSync('other-password', 4)).lastInsertRowid);

    assert.equal(await players.checkLogin('legacy_plain', 'wrong-password'), null);
    assert.deepEqual(await players.checkLogin('legacy_plain', 'old-password'), { id: plainId, name: 'legacy_plain' });
    assert.deepEqual(await players.checkLogin('legacy_bcrypt', 'other-password'), { id: bcryptId, name: 'legacy_bcrypt' });
    assert.match(database.prepare('SELECT password_hash FROM players WHERE id = ?').get(plainId).password_hash, /^scrypt\$/);
    assert.match(database.prepare('SELECT password_hash FROM players WHERE id = ?').get(bcryptId).password_hash, /^scrypt\$/);
  } finally {
    database.close();
  }
});

test('sessions are opaque, expirable, and revocable', async () => {
  const { database, players } = createTestStore();
  try {
    const id = await players.createPlayer('session_player', 'session-password');
    const manager = createSessionManager(players, false);
    const response = { headers: {}, setHeader(name, value) { this.headers[name] = value; } };
    const req = { headers: {}, sessionTokenHash: null };

    manager.issue(req, response, { id, name: 'session_player' });
    const cookie = response.headers['Set-Cookie'];
    const cookiePair = cookie.split(';')[0];
    const token = decodeURIComponent(cookiePair.slice(cookiePair.indexOf('=') + 1));

    assert.match(token, /^[A-Za-z0-9_-]{40,}$/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.doesNotMatch(cookie, /; Secure/);
    assert.equal(database.prepare('SELECT token_hash FROM auth_sessions WHERE token_hash = ?').get(token), undefined);
    assert.equal(database.prepare('SELECT token_hash FROM auth_sessions WHERE token_hash = ?').get(hashToken(token)).token_hash, hashToken(token));
    assert.equal(manager.getUser(cookiePair).id, id);

    const expiredTokenHash = hashToken('expired-token');
    players.createSession(expiredTokenHash, id, Date.now() - 1);
    assert.equal(players.getSession(expiredTokenHash), null);

    const clearResponse = { headers: {}, setHeader(name, value) { this.headers[name] = value; } };
    manager.clear(req, clearResponse);
    assert.match(clearResponse.headers['Set-Cookie'], /Max-Age=0/);
    assert.equal(manager.getUser(cookiePair), null);
  } finally {
    database.close();
  }
});

test('HTTP routes protect pages and complete signup, login, and logout', async () => {
  const { app, server, io } = require('../app');
  const { db } = require('../db/database');
  const username = `test${Date.now().toString().slice(-8)}`;
  let playerId;

  await new Promise((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    let response = await fetch(`${baseUrl}/`, { redirect: 'manual' });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/login');

    response = await fetch(`${baseUrl}/login?mode=signup`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Créer un compte/);

    response = await fetch(`${baseUrl}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'test-password' }),
    });
    assert.equal(response.status, 201);
    const cookie = response.headers.get('set-cookie').split(';')[0];
    playerId = db.prepare('SELECT id FROM players WHERE name = ?').get(username).id;

    response = await fetch(`${baseUrl}/`, { headers: { cookie }, redirect: 'manual' });
    assert.equal(response.status, 200);
    response = await fetch(`${baseUrl}/games/join/123`, { headers: { cookie }, redirect: 'manual' });
    assert.equal(response.status, 200);
    response = await fetch(`${baseUrl}/profiles/123`, { headers: { cookie }, redirect: 'manual' });
    assert.equal(response.status, 200);

    response = await fetch(`${baseUrl}/logout`, { method: 'POST', headers: { cookie }, redirect: 'manual' });
    assert.equal(response.status, 302);
    response = await fetch(`${baseUrl}/`, { headers: { cookie }, redirect: 'manual' });
    assert.equal(response.status, 302);

    response = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'test-password' }),
    });
    assert.equal(response.status, 200);
    assert.ok(response.headers.get('set-cookie'));
  } finally {
    if (playerId) {
      db.prepare('DELETE FROM players WHERE id = ?').run(playerId);
    }
    io.close();
    server.closeAllConnections();
    if (server.listening) {
      server.close();
    }
    db.close();
  }
});