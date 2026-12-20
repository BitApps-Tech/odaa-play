import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { databaseUrl, parseMysqlUrl } from "./env";
import * as schema from "./schema";

let pool: mysql.Pool | undefined;
let dbReady: Promise<void> | undefined;

export function getPool() {
  if (!pool) {
    const cfg = parseMysqlUrl(databaseUrl());
    pool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: 8,
      namedPlaceholders: false,
    });
  }
  return pool;
}

export function getDb() {
  return drizzle(getPool(), { schema, mode: "default" });
}

export async function ensureDatabase() {
  if (!dbReady) {
    dbReady = (async () => {
      const { migrate } = await import("./migrate");
      const { seedIfEmpty } = await import("./seed");
      await migrate();
      await seedIfEmpty();
    })().catch((error) => {
      dbReady = undefined;
      throw error;
    });
  }
  await dbReady;
}
