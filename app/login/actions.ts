'use server';

import { redirect } from 'next/navigation';
import { clearSession, createSession } from '../../lib/auth';
import { getDb } from '../../lib/db';
import { verifyPassword } from '../../lib/password.mjs';

const invalidLogin = '/login?error=credenciales';
const dummyHash = '9854fc575e3e4516d227e032620241b3:' + '0'.repeat(128);

export async function login(formData: FormData) {
  const email = formData.get('email');
  const password = formData.get('password');
  if (typeof email !== 'string' || typeof password !== 'string') redirect(invalidLogin);

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || normalizedEmail.length > 254 || !password || password.length > 256) {
    redirect(invalidLogin);
  }

  const { rows: [user] } = await getDb().query<{ id: string; password_hash: string }>(
    'SELECT id, password_hash FROM users WHERE email = $1 AND is_active',
    [normalizedEmail],
  );
  const validPassword = await verifyPassword(password, user?.password_hash ?? dummyHash);
  if (!user || !validPassword) redirect(invalidLogin);

  if (!(await createSession(user.id, normalizedEmail, user.password_hash))) redirect(invalidLogin);
  redirect('/panel');
}

export async function logout() {
  await clearSession();
  redirect('/login');
}
