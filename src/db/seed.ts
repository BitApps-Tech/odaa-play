import { count, eq } from "drizzle-orm";
import { hashPassword } from "@/lib/password";
import { loadEnvFile } from "./env";
import { getDb } from "./client";
import {
  admins,
  factChecks,
  gameSettings,
  games,
  jigsawScenes,
  pictureBank,
  prizeCampaigns,
  prizeTiers,
  rewardCatalog,
  siteSettings,
  triviaQuestions,
  wordPuzzles,
  wordSearchWords,
} from "./schema";
import {
  seedFacts,
  seedGameBalance,
  seedGames,
  seedJigsawScenes,
  seedPictureBank,
  seedRewards,
  seedTrivia,
  seedWordPuzzles,
  seedWordSearch,
} from "./seed-data";

export async function seedIfEmpty() {
  loadEnvFile();
  const db = getDb();
  const [gameCount] = await db.select({ n: count() }).from(games);
  if ((gameCount?.n ?? 0) === 0) {
    await db.insert(games).values(
      seedGames.map((game) => ({
        id: game.id,
        category: game.category,
        enabled: true,
        timerSeconds: game.timerSeconds,
        xp: game.xp,
        difficulty: game.difficulty,
      })),
    );
    await db.insert(gameSettings).values(
      seedGames.map((game) => ({
        gameId: game.id,
        minCorrect: 0,
        requireFullComplete: true,
        timeoutXp: 0,
        winXp: game.xp,
      })),
    );
    await db.insert(siteSettings).values({
      id: 1,
      bannerEnabled: true,
      maintenance: false,
      featuredGames: seedGames.map((g) => g.id),
      slogan: "Learn, play, and win!",
      sourceLine: "Trivia follows the Oromia Culture and Tourism Bureau",
      currentSeason: 1,
      wordSearchSize: 12,
    });
    await db.insert(rewardCatalog).values(seedRewards.map((item) => ({ ...item, stock: 0, active: true })));
    const [campaign] = await db
      .insert(prizeCampaigns)
      .values({
        name: "Launch campaign",
        active: false,
        entryFeeEtb: 300,
        dailyPlayCap: 20,
        qualifyingGames: seedGames.map((g) => g.id),
      })
      .$returningId();
    const campaignId = campaign?.id;
    if (campaignId) {
      await db.insert(prizeTiers).values([
        {
          campaignId,
          name: "XP bonus",
          valueEtb: 0,
          valueXp: 50,
          winChancePercent: 20,
          dailyStock: 100,
          remainingStock: 100,
        },
        {
          campaignId,
          name: "Telebirr 50 ETB",
          valueEtb: 50,
          valueXp: 0,
          winChancePercent: 2,
          dailyStock: 10,
          remainingStock: 10,
        },
      ]);
    }
  }

  await seedMissingContent();
  await ensureAdmin();
}

async function seedMissingContent() {
  const db = getDb();

  const existingPuzzles = await db.select({ id: wordPuzzles.id }).from(wordPuzzles);
  const puzzleIds = new Set(existingPuzzles.map((row) => row.id));
  const missingPuzzles = seedWordPuzzles.filter((puzzle) => !puzzleIds.has(puzzle.id));
  if (missingPuzzles.length) {
    await db.insert(wordPuzzles).values(
      missingPuzzles.map((puzzle) => ({
        ...puzzle,
        sortOrder: seedWordPuzzles.findIndex((item) => item.id === puzzle.id),
        active: true,
      })),
    );
  }

  const existingWords = await db.select({ word: wordSearchWords.word }).from(wordSearchWords);
  const words = new Set(existingWords.map((row) => row.word));
  const missingWords = seedWordSearch.filter((word) => !words.has(word));
  if (missingWords.length) {
    await db.insert(wordSearchWords).values(missingWords.map((word) => ({ word, active: true })));
  }

  const existingTrivia = await db.select({ questionEn: triviaQuestions.questionEn }).from(triviaQuestions);
  const triviaKeys = new Set(existingTrivia.map((row) => row.questionEn));
  const missingTrivia = seedTrivia.filter((item) => !triviaKeys.has(item.questionEn));
  if (missingTrivia.length) {
    await db.insert(triviaQuestions).values(
      missingTrivia.map((item) => ({
        ...item,
        sortOrder: seedTrivia.findIndex((row) => row.questionEn === item.questionEn),
        active: true,
      })),
    );
  }

  const existingFacts = await db.select({ id: factChecks.id }).from(factChecks);
  const factIds = new Set(existingFacts.map((row) => row.id));
  const missingFacts = seedFacts.filter((item) => !factIds.has(item.id));
  if (missingFacts.length) {
    await db.insert(factChecks).values(
      missingFacts.map((item) => ({
        ...item,
        xp: 10,
        sortOrder: seedFacts.findIndex((row) => row.id === item.id),
        active: true,
      })),
    );
  }

  const existingScenes = await db.select({ id: jigsawScenes.id }).from(jigsawScenes);
  const sceneIds = new Set(existingScenes.map((row) => row.id));
  const missingScenes = seedJigsawScenes.filter((scene) => !sceneIds.has(scene.id));
  if (missingScenes.length) {
    await db.insert(jigsawScenes).values(
      missingScenes.map((scene) => ({
        ...scene,
        sortOrder: seedJigsawScenes.findIndex((row) => row.id === scene.id),
        active: true,
      })),
    );
  }

  const existingPictures = await db.select({ id: pictureBank.id }).from(pictureBank);
  const pictureIds = new Set(existingPictures.map((row) => row.id));
  const missingPictures = seedPictureBank.filter((picture) => !pictureIds.has(picture.id));
  if (missingPictures.length) {
    await db.insert(pictureBank).values(
      missingPictures.map((picture) => ({
        ...picture,
        imageUrl: "",
        useJigsaw: true,
        usePicture: true,
        useOdd: true,
        useMemory: true,
        rows: 4,
        cols: 4,
        looseCount: 6,
        sortOrder: seedPictureBank.findIndex((row) => row.id === picture.id),
        active: true,
      })),
    );
  }

  await rebalanceDefaultGames();
}

async function rebalanceDefaultGames() {
  const db = getDb();
  for (const game of seedGames) {
    const previous = seedGameBalance[game.id as keyof typeof seedGameBalance];
    if (!previous) continue;
    const [current] = await db.select().from(games).where(eq(games.id, game.id)).limit(1);
    if (!current) continue;
    if (current.timerSeconds === previous.fromTimer) {
      await db
        .update(games)
        .set({ timerSeconds: game.timerSeconds, xp: game.xp, difficulty: game.difficulty })
        .where(eq(games.id, game.id));
    }
    const [rule] = await db.select().from(gameSettings).where(eq(gameSettings.gameId, game.id)).limit(1);
    if (rule && rule.winXp === previous.fromXp) {
      await db.update(gameSettings).set({ winXp: game.xp }).where(eq(gameSettings.gameId, game.id));
    }
  }

  const [settings] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  if (settings?.wordSearchSize === 10) {
    await db.update(siteSettings).set({ wordSearchSize: 12 }).where(eq(siteSettings.id, 1));
  }
}

async function ensureAdmin() {
  loadEnvFile();
  const db = getDb();
  const email = process.env["ADMIN_EMAIL"] ?? "admin@odaa.play";
  const password = process.env["ADMIN_PASSWORD"] ?? "OdaaAdmin!23";
  const [existing] = await db.select({ n: count() }).from(admins);
  if ((existing?.n ?? 0) > 0) return;
  await db.insert(admins).values({
    email,
    passwordHash: hashPassword(password),
    role: "owner",
  });
}
