import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { migrate as migrateNeon } from 'drizzle-orm/neon-http/migrator';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import { getPgPoolConfig, isNeonDatabaseUrl } from './index';

dotenv.config({ path: '.env' });

const runMigrate = async () => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not defined');
  }

  console.log('Running migrations...');

  if (isNeonDatabaseUrl(url)) {
    const sql = neon(url);
    const db = drizzleNeon(sql);
    await migrateNeon(db, { migrationsFolder: './drizzle' });
  } else {
    const pool = new Pool(getPgPoolConfig(url));
    try {
      const db = drizzlePg(pool);
      await migratePg(db, { migrationsFolder: './drizzle' });
    } finally {
      await pool.end();
    }
  }

  console.log('Migrations complete');
  process.exit(0);
};

runMigrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
