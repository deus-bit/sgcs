import 'server-only';
import { Pool } from 'pg';

const globalForPostgres = globalThis as typeof globalThis & { sgcsPool?: Pool };

export function getDb(): Pool {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('Define DATABASE_URL para conectarte a PostgreSQL.');
  }

  return (globalForPostgres.sgcsPool ??= new Pool({ connectionString }));
}
