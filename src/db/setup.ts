import { migrate } from "./migrate";
import { seedIfEmpty } from "./seed";
import { getPool } from "./client";

await migrate();
await seedIfEmpty();
await getPool().end();
console.log("Database migrated and seeded.");
