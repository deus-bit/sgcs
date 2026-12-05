import { randomBytes } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import pg from 'pg';
import { hashPassword } from '../lib/password.mjs';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Define DATABASE_URL para conectarte a PostgreSQL.');

const client = new pg.Client({ connectionString });
const command = process.argv[2];
if (!['migrate', 'seed'].includes(command)) {
  throw new Error('Usa el comando migrate o seed.');
}

await client.connect();
let accounts = [];
try {
  await client.query('BEGIN');
  // Serialize migrations and seeds across processes sharing this database.
  await client.query('SELECT pg_advisory_xact_lock(518328193)');
  if (command === 'migrate') {
    await migrate();
  } else {
    accounts = await seed();
  }
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}

if (command === 'seed') {
  if (accounts.length === 0) console.log('Las cuentas de prueba ya existen.');
  for (const { email, password } of accounts) {
    console.log(email + '  ' + password);
  }
}

async function migrate() {
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)');
  const { rows } = await client.query('SELECT name FROM schema_migrations');
  const applied = new Set(rows.map(({ name }) => name));
  const directory = new URL('../db/migrations/', import.meta.url);
  const names = (await readdir(directory)).filter((name) => name.endsWith('.sql')).sort();

  for (const name of names) {
    if (applied.has(name)) continue;
    await client.query(await readFile(new URL(name, directory), 'utf8'));
    await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
    console.log('Migración aplicada: ' + name);
  }
}

async function seed() {
  await client.query(
    'INSERT INTO gyms (slug, name) VALUES ($1, $2) ON CONFLICT (slug) DO NOTHING',
    ['sgcs-demo', 'Gimnasio de prueba'],
  );
  const { rows: [gym] } = await client.query('SELECT id FROM gyms WHERE slug = $1', ['sgcs-demo']);
  const accounts = [];

  for (const [email, name, role] of [
    ['admin@sgcs.test', 'Administrador de prueba', 'administrador'],
    ['socio@sgcs.test', 'Socio de prueba', 'socio'],
  ]) {
    const password = randomBytes(18).toString('base64url');
    const passwordHash = await hashPassword(password);
    const { rowCount } = await client.query(
      'INSERT INTO users (gym_id, email, name, role, password_hash) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING',
      [gym.id, email, name, role, passwordHash],
    );
    if (rowCount === 1) accounts.push({ email, password });
  }
  return accounts;
}
