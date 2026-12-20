import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export function loadEnvFile() {
  const path = resolve(process.cwd(), ".env");
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

export function databaseUrl() {
  loadEnvFile();
  return process.env["DATABASE_URL"] ?? "";
}

export function mysqlConfig() {
  loadEnvFile();
  const url = databaseUrl();
  if (url) return parseMysqlUrl(url);

  const host = process.env["MYSQL_HOST"] || process.env["DB_HOST"];
  if (host) {
    const port = Number(process.env["MYSQL_PORT"] || process.env["DB_PORT"] || 3306);
    return {
      host,
      port: Number.isFinite(port) && port > 0 ? port : 3306,
      user: process.env["MYSQL_USER"] || process.env["DB_USER"] || "root",
      password: process.env["MYSQL_PASSWORD"] || process.env["DB_PASSWORD"] || "",
      database: process.env["MYSQL_DATABASE"] || process.env["DB_NAME"] || "odaa_play",
    };
  }

  return parseMysqlUrl("mysql://root@127.0.0.1:3306/odaa_play");
}

export function parseMysqlUrl(url: string) {
  const raw = url.trim();
  const scheme = raw.indexOf("://");
  const rest = scheme >= 0 ? raw.slice(scheme + 3) : raw;
  const at = rest.lastIndexOf("@");
  const creds = at >= 0 ? rest.slice(0, at) : "";
  const hostPart = at >= 0 ? rest.slice(at + 1) : rest;
  const slash = hostPart.indexOf("/");
  const hostPort = slash >= 0 ? hostPart.slice(0, slash) : hostPart;
  const database = (slash >= 0 ? hostPart.slice(slash + 1) : "odaa_play").split("?")[0] || "odaa_play";
  const colon = creds.indexOf(":");
  const user = colon >= 0 ? creds.slice(0, colon) : creds;
  const password = colon >= 0 ? creds.slice(colon + 1) : "";
  const portSplit = hostPort.lastIndexOf(":");
  const host = portSplit >= 0 ? hostPort.slice(0, portSplit) : hostPort;
  const port = portSplit >= 0 ? Number(hostPort.slice(portSplit + 1)) : 3306;
  return {
    host: host || "127.0.0.1",
    port: Number.isFinite(port) && port > 0 ? port : 3306,
    user: decodeURIComponent(user || "root"),
    password: decodeURIComponent(password),
    database,
  };
}
