// Migration runner (umzug). Each migration file in ./migrations is applied once, in filename order,
// and recorded in the "migrations" table, so every environment ends up with the same schema.
//   npm run migrate        apply all pending migrations
//   npm run migrate:down   undo the most recent migration
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Umzug, SequelizeStorage } from 'umzug';
import sequelize from './sequelize.js';

const migrationsDir = fileURLToPath(new URL('./migrations/', import.meta.url));

export const umzug = new Umzug({
  migrations: {
    glob: ['*.js', { cwd: migrationsDir }],
    resolve: ({ name, path }) => ({
      name,
      up: async () => (await import(pathToFileURL(path).href)).up({ sequelize }),
      down: async () => (await import(pathToFileURL(path).href)).down({ sequelize }),
    }),
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize, tableName: 'migrations' }),
  logger: console,
});

// Only run when executed directly (not when imported by server.js).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const direction = process.argv[2] === 'down' ? 'down' : 'up';
  try {
    if (direction === 'down') await umzug.down();
    else await umzug.up();
  } catch (err) {
    console.error(`Migration failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}
