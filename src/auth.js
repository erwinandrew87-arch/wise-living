import crypto from 'node:crypto';

export const SUPERADMIN_EMAIL = 'admin@wiseliving.id';
export const LEGACY_OWNER_EMAIL = 'erwin.andrew87@gmail.com';

export function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(String(password), String(salt), 100000, 32, 'sha256').toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function isValidPassword(value) {
  return typeof value === 'string' && value.length >= 8 && value.length <= 128;
}

export function verifyPassword(password, record) {
  if (typeof password !== 'string' || password.length > 128 || !record) return false;
  const computed = Buffer.from(hashPassword(password, record.salt), 'hex');
  const expected = Buffer.from(record.hash, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

export function isRateLimited(db, key, max = 15) {
  const now = Date.now();
  db.prepare(
    `INSERT INTO auth_limits(key, count, until_time) VALUES (?, 1, ?)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN until_time < ? THEN 1 ELSE count + 1 END,
       until_time = CASE WHEN until_time < ? THEN excluded.until_time ELSE until_time END`
  ).run(key, now + 900000, now, now);
  const row = db.prepare('SELECT count FROM auth_limits WHERE key = ?').get(key);
  return row.count > max;
}

export function parseSessionToken(req) {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/(?:^|;\s*)wise_session=([a-f0-9]{64})(?:;|$)/);
  return match ? match[1] : null;
}

export function sessionCookieHeader(token, isHttps, maxAge = 28800) {
  const securePart = isHttps ? '; Secure' : '';
  return `wise_session=${token}; Path=/; HttpOnly; SameSite=Lax${securePart}; Max-Age=${maxAge}`;
}

export function isHttpsRequest(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https' || Boolean(req.socket?.encrypted);
}

export function getClientIp(req) {
  const fwd = String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
}

export function resolveUserFromSession(db, req) {
  const token = parseSessionToken(req);
  if (token) {
    const session = db
      .prepare(
        `SELECT s.email, c.revision
         FROM sessions s
         JOIN credentials c ON c.email = s.email AND c.revision = s.revision
         WHERE s.token = ? AND s.expires > ?`
      )
      .get(hashToken(token), Date.now());
    if (session) {
      return { email: session.email, revision: session.revision, token };
    }
  }
  const platformEmail = String(req.headers['oai-authenticated-user-email'] || '').trim().toLowerCase();
  const platformId = req.headers['oai-authenticated-user-id'];
  if (platformId && (platformEmail === SUPERADMIN_EMAIL || platformEmail === LEGACY_OWNER_EMAIL)) {
    return { email: platformEmail, revision: 'platform', token: null };
  }
  return null;
}

export function isValidUsername(username) {
  return (
    /^[a-z0-9_.-]{3,40}$/.test(username) ||
    (username.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username))
  );
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function createSessionForEmail(db, email, revision) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions(token, email, revision, expires) VALUES (?, ?, ?, ?)').run(
    hashToken(token),
    email,
    revision,
    Date.now() + 28800000
  );
  return token;
}
