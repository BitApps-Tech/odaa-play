import { createServerFn } from "@tanstack/react-start";
import { desc, eq, like, sql } from "drizzle-orm";
import { ensureDatabase, getDb } from "@/db/client";
import {
  admins,
  auditLogs,
  factChecks,
  gameRounds,
  gameSettings,
  games,
  jigsawScenes,
  pictureBank,
  prizeCampaigns,
  prizeDraws,
  prizeTiers,
  rewardCatalog,
  siteSettings,
  triviaQuestions,
  users,
  wordPuzzles,
  wordSearchWords,
} from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/password";
import { levelFromXp } from "@/lib/player-level";
import { clearSession, createSession, getAdminFromCookie, requireAdmin } from "@/server/session";

async function audit(adminId: number, action: string, tableName: string, beforeJson: unknown, afterJson: unknown) {
  await getDb().insert(auditLogs).values({ adminId, action, tableName, beforeJson, afterJson });
}

function slugId(value: string, max = 40) {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, max);
  return base || `item-${Date.now().toString(36)}`;
}

async function uniqueId(existing: string[], wanted: string, max = 40) {
  const used = new Set(existing);
  const root = slugId(wanted, max);
  if (!used.has(root)) return root;
  for (let i = 2; i < 80; i++) {
    const suffix = `-${i}`;
    const next = `${root.slice(0, Math.max(1, max - suffix.length))}${suffix}`;
    if (!used.has(next)) return next;
  }
  return `${root.slice(0, Math.max(1, max - 6))}-${Date.now().toString(36).slice(-5)}`;
}

function splitTiles(answer: string, tiles: string[]) {
  const cleaned = tiles.map((item) => item.trim()).filter(Boolean);
  if (cleaned.length) return cleaned;
  return answer
    .toUpperCase()
    .replace(/[^A-Z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export const getAdminSession = createServerFn({ method: "GET" }).handler(async () => {
  return getAdminFromCookie();
});

export const signInAdmin = createServerFn({ method: "POST" })
  .validator((data: { email: string; password: string }) => data)
  .handler(async ({ data }) => {
    await ensureDatabase();
    const [admin] = await getDb().select().from(admins).where(eq(admins.email, data.email.trim().toLowerCase())).limit(1);
    if (!admin || !verifyPassword(data.password, admin.passwordHash)) {
      return { ok: false as const };
    }
    await createSession("admin", admin.id);
    return { ok: true as const };
  });

export const signOutAdmin = createServerFn({ method: "POST" }).handler(async () => {
  await clearSession("admin");
  return { ok: true as const };
});

export const getAdminDashboard = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = getDb();
  const [playerCount] = await db.select({ n: sql<number>`count(*)` }).from(users);
  const [roundCount] = await db.select({ n: sql<number>`count(*)` }).from(gameRounds);
  const [winCount] = await db
    .select({ n: sql<number>`count(*)` })
    .from(gameRounds)
    .where(eq(gameRounds.won, true));
  const [xpSum] = await db.select({ n: sql<number>`coalesce(sum(xp_awarded),0)` }).from(gameRounds);
  const [drawCount] = await db.select({ n: sql<number>`count(*)` }).from(prizeDraws);
  const [pending] = await db
    .select({ n: sql<number>`count(*)` })
    .from(prizeDraws)
    .where(eq(prizeDraws.payoutStatus, "pending"));
  const today = new Date().toISOString().slice(0, 10);
  const [activeToday] = await db
    .select({ n: sql<number>`count(distinct user_id)` })
    .from(gameRounds)
    .where(sql`date(finished_at) = ${today}`);
  const rounds = Number(roundCount?.n ?? 0);
  const wins = Number(winCount?.n ?? 0);
  return {
    players: Number(playerCount?.n ?? 0),
    activeToday: Number(activeToday?.n ?? 0),
    rounds,
    winRate: rounds ? Math.round((wins / rounds) * 100) : 0,
    xpIssued: Number(xpSum?.n ?? 0),
    draws: Number(drawCount?.n ?? 0),
    pendingPayouts: Number(pending?.n ?? 0),
  };
});

export const listAdminGames = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = getDb();
  const gameRows = await db.select().from(games);
  const rules = await db.select().from(gameSettings);
  return gameRows.map((game) => ({
    ...game,
    settings: rules.find((row) => row.gameId === game.id) ?? null,
  }));
});

export const getAdminGame = createServerFn({ method: "GET" })
  .validator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = getDb();
    const [game] = await db.select().from(games).where(eq(games.id, data.id)).limit(1);
    if (!game) return null;
    const [settings] = await db.select().from(gameSettings).where(eq(gameSettings.gameId, game.id)).limit(1);
    return { ...game, settings: settings ?? null };
  });

export const updateAdminGame = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id: string;
      enabled: boolean;
      timerSeconds: number;
      xp: number;
      winXp: number;
      timeoutXp: number;
      minCorrect: number;
      requireFullComplete: boolean;
      difficulty: Record<string, number | string | boolean>;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    const [before] = await db.select().from(games).where(eq(games.id, data.id)).limit(1);
    await db
      .update(games)
      .set({
        enabled: data.enabled,
        timerSeconds: data.timerSeconds,
        xp: data.xp,
        difficulty: data.difficulty,
      })
      .where(eq(games.id, data.id));
    await db
      .update(gameSettings)
      .set({
        winXp: data.winXp,
        timeoutXp: data.timeoutXp,
        minCorrect: data.minCorrect,
        requireFullComplete: data.requireFullComplete,
      })
      .where(eq(gameSettings.gameId, data.id));
    await audit(admin.id, "update", "games", before, data);
    return { ok: true as const };
  });

export const listAdminContent = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = getDb();
  return {
    wordPuzzles: await db.select().from(wordPuzzles),
    wordSearchWords: await db.select().from(wordSearchWords),
    trivia: await db.select().from(triviaQuestions),
    facts: await db.select().from(factChecks),
    jigsawScenes: await db.select().from(jigsawScenes),
    pictureBank: await db.select().from(pictureBank),
    settings: (await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1))[0] ?? null,
  };
});

export const saveWordPuzzle = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id?: string;
      answer: string;
      tiles: string[];
      promptEn: string;
      promptOm: string;
      promptAm: string;
      xp: number;
      active: boolean;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    const answer = data.answer.trim().toUpperCase();
    const tiles = splitTiles(answer, data.tiles);
    if (data.id) {
      const [before] = await db.select().from(wordPuzzles).where(eq(wordPuzzles.id, data.id)).limit(1);
      const payload = { ...data, answer, tiles };
      if (before) {
        await db.update(wordPuzzles).set(payload).where(eq(wordPuzzles.id, data.id));
      } else {
        await db.insert(wordPuzzles).values({ ...payload, id: data.id, sortOrder: 99 });
      }
      await audit(admin.id, before ? "update" : "create", "word_puzzles", before, payload);
      return { ok: true as const };
    }
    const existing = await db.select({ id: wordPuzzles.id }).from(wordPuzzles);
    const id = await uniqueId(
      existing.map((row) => row.id),
      answer,
    );
    const payload = { ...data, id, answer, tiles };
    await db.insert(wordPuzzles).values({ ...payload, sortOrder: 99 });
    await audit(admin.id, "create", "word_puzzles", null, payload);
    return { ok: true as const };
  });

export const saveWordSearchWord = createServerFn({ method: "POST" })
  .validator((data: { id?: number; word: string; active: boolean }) => data)
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    if (data.id) {
      await db.update(wordSearchWords).set({ word: data.word.toUpperCase(), active: data.active }).where(eq(wordSearchWords.id, data.id));
    } else {
      await db.insert(wordSearchWords).values({ word: data.word.toUpperCase(), active: data.active });
    }
    await audit(admin.id, data.id ? "update" : "create", "word_search_words", null, data);
    return { ok: true as const };
  });

export const saveTriviaQuestion = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id?: number;
      categoryEn: string;
      categoryOm: string;
      categoryAm: string;
      questionEn: string;
      questionOm: string;
      questionAm: string;
      optionsEn: [string, string, string];
      optionsOm: [string, string, string];
      optionsAm: [string, string, string];
      answer: number;
      active: boolean;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    if (data.id) {
      const { id, ...rest } = data;
      await db.update(triviaQuestions).set(rest).where(eq(triviaQuestions.id, id));
    } else {
      await db.insert(triviaQuestions).values({ ...data, sortOrder: 99 });
    }
    await audit(admin.id, data.id ? "update" : "create", "trivia_questions", null, data);
    return { ok: true as const };
  });

export const saveFactCheck = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id?: string;
      statementEn: string;
      statementOm: string;
      statementAm: string;
      truth: boolean;
      xp: number;
      active: boolean;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    if (data.id) {
      const [before] = await db.select().from(factChecks).where(eq(factChecks.id, data.id)).limit(1);
      if (before) await db.update(factChecks).set(data).where(eq(factChecks.id, data.id));
      else await db.insert(factChecks).values({ ...data, id: data.id, sortOrder: 99 });
      await audit(admin.id, before ? "update" : "create", "fact_checks", before, data);
      return { ok: true as const };
    }
    const existing = await db.select({ id: factChecks.id }).from(factChecks);
    const id = await uniqueId(
      existing.map((row) => row.id),
      data.statementEn,
    );
    const payload = { ...data, id };
    await db.insert(factChecks).values({ ...payload, sortOrder: 99 });
    await audit(admin.id, "create", "fact_checks", null, payload);
    return { ok: true as const };
  });

export const saveJigsawScene = createServerFn({ method: "POST" })
  .validator(
    (data: { id: string; photoKey: string; rows: number; cols: number; looseCount: number; active: boolean }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    const [before] = await db.select().from(jigsawScenes).where(eq(jigsawScenes.id, data.id)).limit(1);
    if (before) await db.update(jigsawScenes).set(data).where(eq(jigsawScenes.id, data.id));
    else await db.insert(jigsawScenes).values({ ...data, sortOrder: 99 });
    await audit(admin.id, before ? "update" : "create", "jigsaw_scenes", before, data);
    return { ok: true as const };
  });

export const savePictureCard = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id?: string;
      photoKey: string;
      imageUrl: string;
      siteType: string;
      titleEn: string;
      titleOm: string;
      titleAm: string;
      useJigsaw: boolean;
      usePicture: boolean;
      useOdd: boolean;
      useMemory: boolean;
      rows: number;
      cols: number;
      looseCount: number;
      active: boolean;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    const payload = {
      photoKey: data.photoKey.trim() || data.siteType.trim() || "lake",
      imageUrl: data.imageUrl.trim(),
      siteType: data.siteType.trim() || data.photoKey.trim() || "lake",
      titleEn: data.titleEn.trim(),
      titleOm: data.titleOm.trim() || data.titleEn.trim(),
      titleAm: data.titleAm.trim() || data.titleEn.trim(),
      useJigsaw: data.useJigsaw,
      usePicture: data.usePicture,
      useOdd: data.useOdd,
      useMemory: data.useMemory,
      rows: Math.min(6, Math.max(2, data.rows || 4)),
      cols: Math.min(6, Math.max(2, data.cols || 4)),
      looseCount: Math.min(12, Math.max(1, data.looseCount || 6)),
      active: data.active,
    };
    if (data.id) {
      const [before] = await db.select().from(pictureBank).where(eq(pictureBank.id, data.id)).limit(1);
      if (before) await db.update(pictureBank).set(payload).where(eq(pictureBank.id, data.id));
      else await db.insert(pictureBank).values({ ...payload, id: data.id, sortOrder: 99 });
      await audit(admin.id, before ? "update" : "create", "picture_bank", before, payload);
      return { ok: true as const };
    }
    const existing = await db.select({ id: pictureBank.id }).from(pictureBank);
    const id = await uniqueId(
      existing.map((row) => row.id),
      payload.titleEn || payload.photoKey,
    );
    await db.insert(pictureBank).values({ ...payload, id, sortOrder: 99 });
    await audit(admin.id, "create", "picture_bank", null, { ...payload, id });
    return { ok: true as const };
  });

export const listPrizeAdmin = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = getDb();
  return {
    campaigns: await db.select().from(prizeCampaigns),
    tiers: await db.select().from(prizeTiers),
    draws: await db.select().from(prizeDraws).orderBy(desc(prizeDraws.createdAt)).limit(100),
  };
});

export const savePrizeCampaign = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id?: number;
      name: string;
      active: boolean;
      entryFeeEtb: number;
      dailyPlayCap: number;
      qualifyingGames: string[];
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    if (data.id) {
      const { id, ...rest } = data;
      await db.update(prizeCampaigns).set(rest).where(eq(prizeCampaigns.id, id));
    } else {
      await db.insert(prizeCampaigns).values(data);
    }
    await audit(admin.id, data.id ? "update" : "create", "prize_campaigns", null, data);
    return { ok: true as const };
  });

export const savePrizeTier = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id?: number;
      campaignId: number;
      name: string;
      valueEtb: number;
      valueXp: number;
      winChancePercent: number;
      dailyStock: number;
      remainingStock: number;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    if (data.id) {
      const { id, ...rest } = data;
      await db.update(prizeTiers).set(rest).where(eq(prizeTiers.id, id));
    } else {
      await db.insert(prizeTiers).values(data);
    }
    await audit(admin.id, data.id ? "update" : "create", "prize_tiers", null, data);
    return { ok: true as const };
  });

export const updatePayoutStatus = createServerFn({ method: "POST" })
  .validator((data: { id: number; payoutStatus: "pending" | "paid" | "rejected" }) => data)
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    await getDb().update(prizeDraws).set({ payoutStatus: data.payoutStatus }).where(eq(prizeDraws.id, data.id));
    await audit(admin.id, "update", "prize_draws", null, data);
    return { ok: true as const };
  });

export const listPlayers = createServerFn({ method: "GET" })
  .validator((data: { q?: string } | undefined) => data ?? {})
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = getDb();
    if (data.q) {
      return db.select().from(users).where(like(users.phone, `%${data.q}%`)).orderBy(desc(users.xp)).limit(100);
    }
    return db.select().from(users).orderBy(desc(users.xp)).limit(100);
  });

export const updatePlayerAdmin = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id: number;
      xp?: number;
      status?: "active" | "banned";
      hiddenFromLeaderboard?: boolean;
      password?: string;
      displayName?: string;
      region?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    const [before] = await db.select().from(users).where(eq(users.id, data.id)).limit(1);
    const patch: Partial<typeof users.$inferInsert> = {};
    if (typeof data.xp === "number") {
      patch.xp = data.xp;
      patch.level = levelFromXp(data.xp);
    }
    if (data.status) patch.status = data.status;
    if (typeof data.hiddenFromLeaderboard === "boolean") patch.hiddenFromLeaderboard = data.hiddenFromLeaderboard;
    if (data.displayName) patch.displayName = data.displayName;
    if (data.region) patch.region = data.region;
    if (data.password && data.password.length >= 6) patch.passwordHash = hashPassword(data.password);
    await db.update(users).set(patch).where(eq(users.id, data.id));
    await audit(admin.id, "update", "users", before, { id: data.id, ...patch, passwordHash: undefined });
    return { ok: true as const };
  });

export const startNewSeason = createServerFn({ method: "POST" }).handler(async () => {
  const admin = await requireAdmin();
  const db = getDb();
  const [settings] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  const next = (settings?.currentSeason ?? 1) + 1;
  await db.update(users).set({ xp: 0, level: 1 });
  await db.update(siteSettings).set({ currentSeason: next }).where(eq(siteSettings.id, 1));
  await audit(admin.id, "season", "site_settings", settings, { currentSeason: next });
  return { ok: true as const, season: next };
});

export const listRewardsAdmin = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return getDb().select().from(rewardCatalog);
});

export const saveRewardAdmin = createServerFn({ method: "POST" })
  .validator((data: { id: string; cost: number; stock: number; active: boolean }) => data)
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    await getDb().update(rewardCatalog).set(data).where(eq(rewardCatalog.id, data.id));
    await audit(admin.id, "update", "reward_catalog", null, data);
    return { ok: true as const };
  });

export const saveSiteSettings = createServerFn({ method: "POST" })
  .validator(
    (data: {
      bannerEnabled: boolean;
      maintenance: boolean;
      slogan: string;
      sourceLine: string;
      wordSearchSize: number;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const db = getDb();
    const [before] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
    await db.update(siteSettings).set(data).where(eq(siteSettings.id, 1));
    await audit(admin.id, "update", "site_settings", before, data);
    return { ok: true as const };
  });

export const listAuditLogs = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const rows = await getDb().select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200);
  return rows.map((row) => ({
    id: row.id,
    adminId: row.adminId,
    action: row.action,
    tableName: row.tableName,
    beforeJson: JSON.stringify(row.beforeJson ?? null),
    afterJson: JSON.stringify(row.afterJson ?? null),
    createdAt: row.createdAt.toISOString(),
  }));
});

export const listAdminLeaderboard = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return getDb().select().from(users).orderBy(desc(users.xp)).limit(100);
});
