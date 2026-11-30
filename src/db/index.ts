import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema';
import { env } from '@/lib/env';

const databaseUrl = env.DATABASE_URL?.trim();

/** Returns true when DATABASE_URL is a syntactically valid PostgreSQL connection string. */
export function isDatabaseConfigured(): boolean {
  if (!databaseUrl) return false;
  try {
    const parsed = new URL(databaseUrl);
    return (
      (parsed.protocol === 'postgres:' || parsed.protocol === 'postgresql:') &&
      Boolean(parsed.hostname) &&
      Boolean(parsed.pathname && parsed.pathname !== '/')
    );
  } catch {
    return false;
  }
}

/** Returns true when the URL targets a Neon serverless HTTP endpoint. */
export function isNeonDatabaseUrl(url?: string): boolean {
  if (!url) return false;
  try {
    return new URL(url).hostname.endsWith('.neon.tech');
  } catch {
    return false;
  }
}

/** Builds a node-postgres PoolConfig with SSL enabled for cloud providers like Render. */
export function getPgPoolConfig(url: string): PoolConfig {
  try {
    const parsed = new URL(url);
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    const needsSsl =
      !isLocal &&
      (parsed.hostname.endsWith('.render.com') ||
        parsed.hostname.endsWith('.supabase.co') ||
        parsed.searchParams.get('sslmode') === 'require');
    return {
      connectionString: url,
      ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    };
  } catch {
    return { connectionString: url };
  }
}

const globalForDb = globalThis as typeof globalThis & {
  __pgPool?: Pool;
};

type AppDb = NodePgDatabase<typeof schema>;

function createDb(): AppDb {
  if (!isDatabaseConfigured()) {
    const sql = neon('postgresql://placeholder:placeholder@localhost:5432/placeholder');
    return drizzleNeon(sql, { schema }) as unknown as AppDb;
  }

  if (isNeonDatabaseUrl(databaseUrl)) {
    const sql = neon(databaseUrl as string);
    return drizzleNeon(sql, { schema }) as unknown as AppDb;
  }

  const pool = globalForDb.__pgPool ?? new Pool(getPgPoolConfig(databaseUrl as string));

  if (process.env.NODE_ENV !== 'production') {
    globalForDb.__pgPool = pool;
  }

  return drizzlePg(pool, { schema });
}

export const db = createDb();
