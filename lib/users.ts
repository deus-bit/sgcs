import 'server-only';
import { DatabaseError, type PoolClient } from 'pg';
import type { Role } from './auth';
import { getDb } from './db';

type Profile = { name: string; email: string; role: Role };
type GymUser = Profile & { id: string; is_active: boolean };
type Administrator = { id: string; gym_id: string };
type Result = 'guardado' | 'correo-duplicado' | 'cuenta-propia' | 'sin-permiso' | 'no-disponible';

export function roleLabel(role: Role) {
  return role === 'administrador' ? 'Administrador' : 'Socio';
}

export async function listGymUsers(gymId: string) {
  const { rows } = await getDb().query<GymUser>(
    'SELECT id, name, email, role, is_active FROM users WHERE gym_id = $1 ORDER BY is_active DESC, lower(name), id',
    [gymId],
  );
  return rows;
}

export async function getGymUser(gymId: string, userId: string) {
  const { rows: [user] } = await getDb().query<GymUser>(
    'SELECT id, name, email, role, is_active FROM users WHERE gym_id = $1 AND id = $2',
    [gymId, userId],
  );
  return user ?? null;
}

async function manageUsers(admin: Administrator, mutate: (client: PoolClient) => Promise<Result>): Promise<Result> {
  const client = await getDb().connect();
  let committed = false;
  try {
    await client.query('BEGIN');
    // Serializa cambios de acceso dentro del mismo gimnasio.
    await client.query('SELECT id FROM gyms WHERE id = $1 FOR NO KEY UPDATE', [admin.gym_id]);
    const actor = await client.query(
      "SELECT id FROM users WHERE gym_id = $1 AND id = $2 AND is_active AND role = 'administrador'",
      [admin.gym_id, admin.id],
    );
    if (!actor.rowCount) return 'sin-permiso';

    const result = await mutate(client);
    await client.query('COMMIT');
    committed = true;
    return result;
  } catch (error) {
    if (error instanceof DatabaseError && error.code === '23505' && error.constraint === 'users_email_key') {
      return 'correo-duplicado';
    }
    throw error;
  } finally {
    try {
      if (!committed) await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  }
}

export async function createGymUser(admin: Administrator, profile: Profile, passwordHash: string) {
  return manageUsers(admin, async (client) => {
    await client.query(
      'INSERT INTO users (gym_id, name, email, role, password_hash) VALUES ($1, $2, $3, $4, $5)',
      [admin.gym_id, profile.name, profile.email, profile.role, passwordHash],
    );
    return 'guardado';
  });
}

export async function updateGymUser(admin: Administrator, userId: string, profile: Profile) {
  if (userId === admin.id && profile.role !== 'administrador') return 'cuenta-propia';
  return manageUsers(admin, async (client) => {
    const { rows: [target] } = await client.query<Pick<GymUser, 'email' | 'role'>>(
      'SELECT email, role FROM users WHERE gym_id = $1 AND id = $2 FOR UPDATE',
      [admin.gym_id, userId],
    );
    if (!target) return 'no-disponible';
    await client.query(
      'UPDATE users SET name = $3, email = $4, role = $5 WHERE gym_id = $1 AND id = $2',
      [admin.gym_id, userId, profile.name, profile.email, profile.role],
    );
    if (target.role !== profile.role || target.email !== profile.email) {
      await client.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    }
    return 'guardado';
  });
}

export async function setGymUserActive(admin: Administrator, userId: string, active: boolean) {
  if (userId === admin.id) return 'cuenta-propia';
  return manageUsers(admin, async (client) => {
    const { rowCount } = await client.query(
      'UPDATE users SET is_active = $3 WHERE gym_id = $1 AND id = $2',
      [admin.gym_id, userId, active],
    );
    if (!rowCount) return 'no-disponible';
    if (!active) await client.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    return 'guardado';
  });
}

export async function replaceGymUserPassword(admin: Administrator, userId: string, passwordHash: string) {
  return manageUsers(admin, async (client) => {
    const { rowCount } = await client.query(
      'UPDATE users SET password_hash = $3 WHERE gym_id = $1 AND id = $2',
      [admin.gym_id, userId, passwordHash],
    );
    if (!rowCount) return 'no-disponible';
    await client.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    return 'guardado';
  });
}
