import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createServices } from './container.js';
import { connectDatabase, withSchemaConnection } from './db/connect.js';
import { migrate } from './db/migrations/index.js';
import { seedDemoData } from './db/seed.js';

async function main() {
  const config = loadConfig();
  const db = await connectDatabase(config);

  await withSchemaConnection(config, db, async (schemaDb) => {
    const applied = await migrate(schemaDb);
    if (applied.length > 0) console.log(`Applied migrations: ${applied.join(', ')}`);
    if (config.seedOnStart && (await seedDemoData(schemaDb))) console.log('Seeded demo missions and cabins');
  });

  const app = createApp({ services: createServices({ db }), corsOrigin: config.corsOrigin });
  const server = app.listen(config.port, () => {
    console.log(`Backend listening on http://localhost:${config.port}`);
  });

  const shutdown = () => {
    server.close(() => {
      db.close().finally(() => process.exit(0));
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
