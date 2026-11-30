/** `npm run db:migrate` / `db:seed` / `db:reseed -- --confirm` — run over DATABASE_URL_UNPOOLED / DATABASE_URL (or local PGlite). */
import { loadConfig } from '../config.js';
import { connectDatabase, withSchemaConnection } from './connect.js';
import { migrate } from './migrations/index.js';
import { reseedDemoData, seedDemoData } from './seed.js';

const command = process.argv[2];
if (command === 'reseed' && !process.argv.includes('--confirm')) {
  console.error('db:reseed deletes ALL missions, cabins and bookings. Re-run with: npm run db:reseed -- --confirm');
  process.exit(1);
}
const config = loadConfig();
const db = await connectDatabase(config);

try {
  await withSchemaConnection(config, db, async (schemaDb) => {
    const applied = await migrate(schemaDb);
    console.log(applied.length ? `Applied migrations: ${applied.join(', ')}` : 'Schema is up to date');
    if (command === 'reseed') {
      await reseedDemoData(schemaDb);
      console.log('Replaced all missions, cabins and bookings with the launch catalogue');
    }
    if (command === 'seed') {
      const seeded = await seedDemoData(schemaDb);
      console.log(seeded ? 'Seeded demo data' : 'Database already has missions; skipped seeding');
    }
  });
} finally {
  await db.close();
}
