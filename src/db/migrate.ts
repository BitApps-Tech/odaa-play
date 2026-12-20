import mysql from "mysql2/promise";
import { databaseUrl, parseMysqlUrl } from "./env";
import { SCHEMA_SQL } from "./sql";

export async function migrate() {
  const cfg = parseMysqlUrl(databaseUrl());
  try {
    const root = await mysql.createConnection({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      multipleStatements: true,
    });
    await root.query(
      `CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await root.end();
  } catch {
    // Managed hosts already provide the database and may deny CREATE DATABASE.
  }

  const conn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
  });
  for (const sql of SCHEMA_SQL) {
    await conn.query(sql);
  }
  await conn.end();
}
