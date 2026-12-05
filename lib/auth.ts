import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getDb } from './db';

export type Role = 'administrador' | 'socio';

type SessionUser = {
  id: string;
  gym_id: string;
  gym_name: string;
  name: string;
  role: Role;
};

const sessionCookie = 'sgcs_session';
const sessionSeconds = 60 * 60 * 24;

function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: string, email: string, passwordHash: string) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + sessionSeconds * 1000);
  const jar = await cookies();
  const previous = jar.get(sessionCookie)?.value;
  const { rowCount } = await getDb().query(
    `WITH account AS MATERIALIZED (
       SELECT id FROM users WHERE id = $2 AND is_active AND email = $4 AND password_hash = $5 FOR SHARE
     ), removed AS (
       DELETE FROM sessions WHERE EXISTS (SELECT 1 FROM account) AND (expires_at <= now() OR token_hash = $1)
     )
     INSERT INTO sessions (token_hash, user_id, expires_at)
     SELECT $3, id, $6 FROM account`,
    [previous ? tokenHash(previous) : null, userId, tokenHash(token), email, passwordHash, expires],
  );
  if (!rowCount) return false;
  jar.set(sessionCookie, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.SESSION_COOKIE_SECURE !== 'false',
    path: '/',
    expires,
  });
  return true;
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token) {
    await getDb().query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash(token)]);
  }
  jar.delete(sessionCookie);
}

export async function getSessionUser() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;

  const { rows } = await getDb().query<SessionUser>(
    `SELECT u.id, u.gym_id, g.name AS gym_name, u.name, u.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN gyms g ON g.id = u.gym_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND u.is_active`,
    [tokenHash(token)],
  );
  return rows[0] ?? null;
}

export async function requireUser(role?: Role) {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (role && user.role !== role) redirect('/panel');
  return user;
}
