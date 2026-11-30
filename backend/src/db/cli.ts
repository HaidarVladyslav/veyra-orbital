/** `npm run db:migrate` / `npm run db:seed` — run against DATABASE_URL (or local PGlite). */
import { loadConfig } from '../config.js';
import { connectDatabase } from './connect.js';
import { migrate } from './migrations/index.js';
import { seedDemoData } from './seed.js';

const command = process.argv[2];
const db = await connectDatabase(loadConfig());

try {
  const applied = await migrate(db);
  console.log(applied.length ? `Applied migrations: ${applied.join(', ')}` : 'Schema is up to date');
  if (command === 'seed') {
    console.log((await seedDemoData(db)) ? 'Seeded demo data' : 'Database already has missions; skipped seeding');
  }
} finally {
  await db.close();
}
