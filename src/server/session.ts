import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { ensureDatabase, getDb } from "@/db/client";
import { admins, sessions, users } from "@/db/schema";
import type { AdminSession, PlayerSession } from "@/lib/session-types";

export type { AdminSession, PlayerSession };

export const PLAYER_COOKIE = "odaa_player";
export const ADMIN_COOKIE = "odaa_admin";
const SESSION_DAYS = 30;

function expiryDate() {
  return new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
}

export async function createSession(kind: "player" | "admin", ownerId: number) {
  await ensureDatabase();
  const id = randomBytes(24).toString("hex");
  const expiresAt = expiryDate();
  await getDb()
    .insert(sessions)
    .values({
      id,
      kind,
      userId: kind === "player" ? ownerId : null,
      adminId: kind === "admin" ? ownerId : null,
      expiresAt,
    });
  setCookie(kind === "player" ? PLAYER_COOKIE : ADMIN_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return id;
}

export async function clearSession(kind: "player" | "admin") {
  await ensureDatabase();
  const cookie = kind === "player" ? PLAYER_COOKIE : ADMIN_COOKIE;
  const id = getCookie(cookie);
  if (id) {
    await getDb().delete(sessions).where(eq(sessions.id, id));
  }
  deleteCookie(cookie, { path: "/" });
}

async function readSession(kind: "player" | "admin") {
  await ensureDatabase();
  const id = getCookie(kind === "player" ? PLAYER_COOKIE : ADMIN_COOKIE);
  if (!id) return null;
  const [row] = await getDb()
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, id), eq(sessions.kind, kind), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
}

export async function getPlayerFromCookie(): Promise<PlayerSession | null> {
  const row = await readSession("player");
  if (!row?.userId) return null;
  const [user] = await getDb().select().from(users).where(eq(users.id, row.userId)).limit(1);
  if (!user || user.status === "banned") return null;
  return {
    id: user.id,
    phone: user.phone,
    displayName: user.displayName,
    region: user.region,
    xp: user.xp,
    level: user.level,
    streak: user.streak,
    puzzlesCompleted: user.puzzlesCompleted,
    status: user.status,
  };
}

export async function requirePlayer() {
  const player = await getPlayerFromCookie();
  if (!player) throw new Error("Sign in required.");
  return player;
}

export async function getAdminFromCookie(): Promise<AdminSession | null> {
  const row = await readSession("admin");
  if (!row?.adminId) return null;
  const [admin] = await getDb().select().from(admins).where(eq(admins.id, row.adminId)).limit(1);
  if (!admin) return null;
  return { id: admin.id, email: admin.email, role: admin.role };
}

export async function requireAdmin() {
  const admin = await getAdminFromCookie();
  if (!admin) throw new Error("Admin sign in required.");
  return admin;
}
