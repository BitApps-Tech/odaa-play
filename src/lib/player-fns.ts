import { createServerFn } from "@tanstack/react-start";
import { and, desc, eq, sql } from "drizzle-orm";
import { ensureDatabase, getDb } from "@/db/client";
import {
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
import { normalizePhone } from "@/lib/phone";
import { hashPassword, verifyPassword } from "@/lib/password";
import { levelFromXp } from "@/lib/player-level";
import type { PlayCatalog } from "@/lib/play-types";
import { parseQuestGame, type QuestGameId } from "@/lib/quest-games";
import {
  clearSession,
  createSession,
  getPlayerFromCookie,
  requirePlayer,
} from "@/server/session";

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

export const getPlayerSession = createServerFn({ method: "GET" }).handler(async () => {
  return getPlayerFromCookie();
});

export const signInPlayer = createServerFn({ method: "POST" })
  .validator((data: { phone: string; password: string }) => data)
  .handler(async ({ data }) => {
    await ensureDatabase();
    const phone = normalizePhone(data.phone);
    if (!phone) return { ok: false as const, error: "invalid_phone" as const };
    if (data.password.length < 6) return { ok: false as const, error: "short_password" as const };

    const db = getDb();
    const [existing] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    if (!existing) return { ok: false as const, error: "unknown_account" as const };
    if (existing.status === "banned") return { ok: false as const, error: "wrong_password" as const };
    if (!verifyPassword(data.password, existing.passwordHash)) {
      return { ok: false as const, error: "wrong_password" as const };
    }
    await createSession("player", existing.id);
    return { ok: true as const };
  });

export const registerPlayer = createServerFn({ method: "POST" })
  .validator((data: { phone: string; password: string; confirmPassword: string }) => data)
  .handler(async ({ data }) => {
    await ensureDatabase();
    const phone = normalizePhone(data.phone);
    if (!phone) return { ok: false as const, error: "invalid_phone" as const };
    if (data.password.length < 6) return { ok: false as const, error: "short_password" as const };
    if (data.password !== data.confirmPassword) {
      return { ok: false as const, error: "password_mismatch" as const };
    }

    const db = getDb();
    const [existing] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    if (existing) return { ok: false as const, error: "phone_taken" as const };

    try {
      const displayName = `Player ${phone.slice(-4)}`;
      const result = await db.insert(users).values({
        phone,
        passwordHash: hashPassword(data.password),
        displayName,
        region: "Finfinnee",
      });
      const insertId = Number(result[0].insertId);
      await createSession("player", insertId);
      return { ok: true as const };
    } catch {
      return { ok: false as const, error: "phone_taken" as const };
    }
  });

export const signOutPlayer = createServerFn({ method: "POST" }).handler(async () => {
  await clearSession("player");
  return { ok: true as const };
});

export const getSiteStatus = createServerFn({ method: "GET" }).handler(async () => {
  await ensureDatabase();
  const [settings] = await getDb().select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  return {
    maintenance: Boolean(settings?.maintenance),
    bannerEnabled: settings?.bannerEnabled ?? true,
    slogan: settings?.slogan ?? "Learn, play, and win!",
    sourceLine: settings?.sourceLine ?? "",
  };
});

export const getPlayCatalog = createServerFn({ method: "GET" }).handler(async (): Promise<PlayCatalog> => {
    await ensureDatabase();
    const db = getDb();
    const [settings] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
    const gameRows = await db.select().from(games);
    const settingRows = await db.select().from(gameSettings);
    const puzzles = await db.select().from(wordPuzzles);
    const words = await db.select().from(wordSearchWords);
    const trivia = await db.select().from(triviaQuestions);
    const facts = await db.select().from(factChecks);
    const scenes = await db.select().from(jigsawScenes);
    const pictures = await db.select().from(pictureBank);

    return {
      settings: {
        bannerEnabled: settings?.bannerEnabled ?? true,
        maintenance: settings?.maintenance ?? false,
        slogan: settings?.slogan ?? "Learn, play, and win!",
        sourceLine: settings?.sourceLine ?? "",
        currentSeason: settings?.currentSeason ?? 1,
        wordSearchSize: settings?.wordSearchSize ?? 10,
      },
      games: gameRows.map((game) => {
        const rule = settingRows.find((row) => row.gameId === game.id);
        return {
          id: game.id as QuestGameId,
          category: game.category,
          enabled: Boolean(game.enabled),
          timerSeconds: game.timerSeconds,
          xp: game.xp,
          winXp: rule?.winXp ?? game.xp,
          timeoutXp: rule?.timeoutXp ?? 0,
          minCorrect: rule?.minCorrect ?? 0,
          requireFullComplete: rule?.requireFullComplete ?? true,
          difficulty: (game.difficulty ?? {}) as Record<string, number | string | boolean>,
        };
      }),
      wordPuzzles: puzzles
        .filter((row) => row.active)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((row) => ({
          id: row.id,
          answer: row.answer,
          tiles: row.tiles,
          promptEn: row.promptEn,
          promptOm: row.promptOm,
          promptAm: row.promptAm,
          xp: row.xp,
        })),
      wordSearchWords: words.filter((row) => row.active).map((row) => row.word),
      trivia: trivia
        .filter((row) => row.active)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((row) => ({
          id: row.id,
          categoryEn: row.categoryEn,
          categoryOm: row.categoryOm,
          categoryAm: row.categoryAm,
          questionEn: row.questionEn,
          questionOm: row.questionOm,
          questionAm: row.questionAm,
          optionsEn: row.optionsEn,
          optionsOm: row.optionsOm,
          optionsAm: row.optionsAm,
          answer: row.answer,
        })),
      facts: facts
        .filter((row) => row.active)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((row) => ({
          id: row.id,
          statementEn: row.statementEn,
          statementOm: row.statementOm,
          statementAm: row.statementAm,
          truth: Boolean(row.truth),
          xp: row.xp,
        })),
      jigsawScenes: scenes
        .filter((row) => row.active)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((row) => ({
          id: row.id,
          photoKey: row.photoKey,
          rows: row.rows,
          cols: row.cols,
          looseCount: row.looseCount,
        })),
      pictureBank: pictures
        .filter((row) => row.active)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((row) => ({
          id: row.id,
          photoKey: row.photoKey,
          imageUrl: row.imageUrl,
          siteType: row.siteType,
          titleEn: row.titleEn,
          titleOm: row.titleOm,
          titleAm: row.titleAm,
          useJigsaw: Boolean(row.useJigsaw),
          usePicture: Boolean(row.usePicture),
          useOdd: Boolean(row.useOdd),
          useMemory: Boolean(row.useMemory),
          rows: row.rows,
          cols: row.cols,
          looseCount: row.looseCount,
        })),
    };
  });

export const submitGameRound = createServerFn({ method: "POST" })
  .validator(
    (data: { gameId: string; won: boolean; score: number; timeUsed: number; xpHint?: number }) => data,
  )
  .handler(async ({ data }) => {
    await ensureDatabase();
    const player = await requirePlayer();
    const gameId = parseQuestGame(data.gameId);
    if (!gameId) throw new Error("Unknown game.");
    const db = getDb();
    const score = Math.max(0, Math.floor(Number(data.score) || 0));
    const timeUsed = Math.max(0, Math.floor(Number(data.timeUsed) || 0));
    const [game] = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
    const [rule] = await db.select().from(gameSettings).where(eq(gameSettings.gameId, gameId)).limit(1);
    if (!game?.enabled) throw new Error("This game is disabled.");

    const won = Boolean(data.won) && (!rule?.requireFullComplete || score >= (rule.minCorrect || 0));
    let xpAwarded = 0;
    if (won) {
      xpAwarded = await skillWinXp(gameId, score, rule?.winXp ?? game.xp, game.difficulty);
    } else {
      xpAwarded = rule?.timeoutXp ?? 0;
    }

    const insert = await db.insert(gameRounds).values({
      userId: player.id,
      gameId,
      won,
      score,
      xpAwarded,
      timeUsed,
    });
    const roundId = Number(insert[0].insertId);

    const today = todayStamp();
    const [fresh] = await db.select().from(users).where(eq(users.id, player.id)).limit(1);
    if (fresh) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const streak =
        fresh.lastPlayDate === today
          ? fresh.streak
          : fresh.lastPlayDate === yesterday
            ? fresh.streak + 1
            : 1;
      const xp = fresh.xp + xpAwarded;
      await db
        .update(users)
        .set({
          xp,
          level: levelFromXp(xp),
          streak,
          puzzlesCompleted: fresh.puzzlesCompleted + (won ? 1 : 0),
          lastPlayDate: today,
        })
        .where(eq(users.id, player.id));
    }

    let prize: { name: string; valueEtb: number; valueXp: number } | null = null;
    if (won) {
      prize = await maybeDrawPrize(player.id, roundId, gameId);
    }
    return { ok: true as const, won, score, xpAwarded, prize, roundId };
  });

async function skillWinXp(
  gameId: QuestGameId,
  score: number,
  winXp: number,
  difficulty: unknown,
) {
  const db = getDb();
  const diff = (difficulty ?? {}) as Record<string, number | string | boolean>;
  if (gameId === "trivia") {
    const questions = await db.select().from(triviaQuestions);
    const active = questions.filter((row) => row.active).length;
    const per = Number(diff["xpPerCorrect"] ?? 10);
    return Math.max(0, Math.min(score, active)) * per;
  }
  if (gameId === "facts") {
    const facts = await db.select().from(factChecks);
    const active = facts.filter((row) => row.active);
    const per = active[0]?.xp ?? 10;
    return Math.max(0, Math.min(score, active.length)) * per;
  }
  if (gameId === "words") {
    const puzzles = await db.select().from(wordPuzzles);
    const total = puzzles.filter((row) => row.active).reduce((sum, row) => sum + row.xp, 0);
    return total || winXp;
  }
  return winXp;
}

async function maybeDrawPrize(userId: number, roundId: number, gameId: string) {
  const db = getDb();
  const campaigns = await db.select().from(prizeCampaigns).where(eq(prizeCampaigns.active, true));
  const campaign = campaigns.find((row) => row.qualifyingGames.includes(gameId));
  if (!campaign) return null;
  const now = Date.now();
  if (campaign.startsAt && campaign.startsAt.getTime() > now) return null;
  if (campaign.endsAt && campaign.endsAt.getTime() < now) return null;

    if (campaign.dailyPlayCap > 0) {
    const today = todayStamp();
    const [plays] = await db
      .select({ n: sql<number>`count(*)` })
      .from(prizeDraws)
      .where(
        and(
          eq(prizeDraws.userId, userId),
          eq(prizeDraws.campaignId, campaign.id),
          sql`date(created_at) = ${today}`,
        ),
      );
    if (Number(plays?.n ?? 0) >= campaign.dailyPlayCap) return null;
  }

  const tiers = await db.select().from(prizeTiers).where(eq(prizeTiers.campaignId, campaign.id));
  const roll = Math.random() * 100;
  let cursor = 0;
  let chosen: (typeof tiers)[number] | undefined;
  for (const tier of tiers) {
    cursor += tier.winChancePercent;
    if (roll < cursor && tier.remainingStock > 0) {
      chosen = tier;
      break;
    }
  }

  if (!chosen) {
    await db.insert(prizeDraws).values({
      userId,
      roundId,
      campaignId: campaign.id,
      won: false,
      payoutStatus: "none",
    });
    return null;
  }

  await db
    .update(prizeTiers)
    .set({ remainingStock: chosen.remainingStock - 1 })
    .where(eq(prizeTiers.id, chosen.id));
  await db.insert(prizeDraws).values({
    userId,
    roundId,
    campaignId: campaign.id,
    tierId: chosen.id,
    won: true,
    payoutStatus: chosen.valueEtb > 0 ? "pending" : "paid",
  });
  if (chosen.valueXp > 0) {
    await db
      .update(users)
      .set({ xp: sql`${users.xp} + ${chosen.valueXp}` })
      .where(eq(users.id, userId));
  }
  return { name: chosen.name, valueEtb: chosen.valueEtb, valueXp: chosen.valueXp };
}

export const getLeaderboardData = createServerFn({ method: "GET" }).handler(async () => {
  const player = await getPlayerFromCookie();
  await ensureDatabase();
  const db = getDb();
  const rows = await db
    .select()
    .from(users)
    .where(and(eq(users.status, "active"), eq(users.hiddenFromLeaderboard, false)))
    .orderBy(desc(users.xp))
    .limit(50);
  const rewards = await db.select().from(rewardCatalog);
  const rank = player ? rows.findIndex((row) => row.id === player.id) + 1 : 0;
  return {
    player,
    rank: rank || rows.length + 1,
    rows: rows.map((row, index) => ({
      rank: index + 1,
      id: row.id,
      name: row.displayName,
      region: row.region,
      xp: row.xp,
      level: row.level,
      me: player?.id === row.id,
    })),
    rewards: rewards.filter((row) => row.active).map((row) => ({ id: row.id, cost: row.cost })),
  };
});

export const redeemReward = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const player = await requirePlayer();
    const db = getDb();
    const [reward] = await db.select().from(rewardCatalog).where(eq(rewardCatalog.id, data.id)).limit(1);
    if (!reward?.active) throw new Error("Reward unavailable.");
    if (player.xp < reward.cost) throw new Error("Not enough XP.");
    if (reward.stock > 0) {
      await db
        .update(rewardCatalog)
        .set({ stock: reward.stock - 1 })
        .where(eq(rewardCatalog.id, reward.id));
    }
    const xp = player.xp - reward.cost;
    await db
      .update(users)
      .set({ xp, level: levelFromXp(xp) })
      .where(eq(users.id, player.id));
    return { ok: true as const, xp };
  });

export const getProgressData = createServerFn({ method: "GET" }).handler(async () => {
  const player = await requirePlayer();
  const board = await getLeaderboardData();
  const db = getDb();
  const rounds = await db
    .select()
    .from(gameRounds)
    .where(eq(gameRounds.userId, player.id))
    .orderBy(desc(gameRounds.finishedAt))
    .limit(20);
  return { player, rank: board.rank, rounds };
});
