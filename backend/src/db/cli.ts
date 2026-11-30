/** `npm run db:migrate` / `npm run db:seed` — run over DATABASE_URL_UNPOOLED / DATABASE_URL (or local PGlite). */
import { loadConfig } from '../config.js';
import { connectDatabase, withSchemaConnection } from './connect.js';
import { migrate } from './migrations/index.js';
import { seedDemoData } from './seed.js';

const command = process.argv[2];
const config = loadConfig();
const db = await connectDatabase(config);

try {
  await withSchemaConnection(config, db, async (schemaDb) => {
    const applied = await migrate(schemaDb);
    console.log(applied.length ? `Applied migrations: ${applied.join(', ')}` : 'Schema is up to date');
    if (command === 'seed') {
      const seeded = await seedDemoData(schemaDb);
      console.log(seeded ? 'Seeded demo data' : 'Database already has missions; skipped seeding');
    }
  });
} finally {
  await db.close();
}
