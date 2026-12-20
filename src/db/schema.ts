import {
  boolean,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  phone: varchar("phone", { length: 20 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  region: varchar("region", { length: 40 }).notNull().default("Finfinnee"),
  status: mysqlEnum("status", ["active", "banned"]).notNull().default("active"),
  xp: int("xp").notNull().default(0),
  level: int("level").notNull().default(1),
  streak: int("streak").notNull().default(0),
  puzzlesCompleted: int("puzzles_completed").notNull().default(0),
  hiddenFromLeaderboard: boolean("hidden_from_leaderboard").notNull().default(false),
  lastPlayDate: varchar("last_play_date", { length: 10 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const admins = mysqlTable("admins", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 120 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ["owner", "editor"]).notNull().default("editor"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = mysqlTable("sessions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  kind: mysqlEnum("kind", ["player", "admin"]).notNull(),
  userId: int("user_id"),
  adminId: int("admin_id"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const games = mysqlTable("games", {
  id: varchar("id", { length: 20 }).primaryKey(),
  category: varchar("category", { length: 20 }).notNull(),
  enabled: boolean("enabled").notNull().default(true),
  timerSeconds: int("timer_seconds").notNull(),
  xp: int("xp").notNull(),
  difficulty: json("difficulty").$type<Record<string, number | string | boolean>>().notNull(),
});

export const gameSettings = mysqlTable("game_settings", {
  gameId: varchar("game_id", { length: 20 }).primaryKey(),
  minCorrect: int("min_correct").notNull().default(0),
  requireFullComplete: boolean("require_full_complete").notNull().default(true),
  timeoutXp: int("timeout_xp").notNull().default(0),
  winXp: int("win_xp").notNull(),
});

export const gameRounds = mysqlTable("game_rounds", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  gameId: varchar("game_id", { length: 20 }).notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at").defaultNow().notNull(),
  won: boolean("won").notNull(),
  score: int("score").notNull().default(0),
  xpAwarded: int("xp_awarded").notNull().default(0),
  timeUsed: int("time_used").notNull().default(0),
});

export const wordPuzzles = mysqlTable("word_puzzles", {
  id: varchar("id", { length: 40 }).primaryKey(),
  answer: varchar("answer", { length: 80 }).notNull(),
  tiles: json("tiles").$type<string[]>().notNull(),
  promptEn: text("prompt_en").notNull(),
  promptOm: text("prompt_om").notNull(),
  promptAm: text("prompt_am").notNull(),
  xp: int("xp").notNull(),
  sortOrder: int("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const wordSearchWords = mysqlTable("word_search_words", {
  id: int("id").autoincrement().primaryKey(),
  word: varchar("word", { length: 20 }).notNull().unique(),
  active: boolean("active").notNull().default(true),
});

export const triviaQuestions = mysqlTable("trivia_questions", {
  id: int("id").autoincrement().primaryKey(),
  categoryEn: varchar("category_en", { length: 80 }).notNull(),
  categoryOm: varchar("category_om", { length: 80 }).notNull(),
  categoryAm: varchar("category_am", { length: 80 }).notNull(),
  questionEn: text("question_en").notNull(),
  questionOm: text("question_om").notNull(),
  questionAm: text("question_am").notNull(),
  optionsEn: json("options_en").$type<[string, string, string]>().notNull(),
  optionsOm: json("options_om").$type<[string, string, string]>().notNull(),
  optionsAm: json("options_am").$type<[string, string, string]>().notNull(),
  answer: int("answer").notNull(),
  sortOrder: int("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const factChecks = mysqlTable("fact_checks", {
  id: varchar("id", { length: 40 }).primaryKey(),
  statementEn: text("statement_en").notNull(),
  statementOm: text("statement_om").notNull(),
  statementAm: text("statement_am").notNull(),
  truth: boolean("truth").notNull(),
  xp: int("xp").notNull().default(10),
  sortOrder: int("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const jigsawScenes = mysqlTable("jigsaw_scenes", {
  id: varchar("id", { length: 20 }).primaryKey(),
  photoKey: varchar("photo_key", { length: 20 }).notNull(),
  rows: int("rows").notNull().default(4),
  cols: int("cols").notNull().default(4),
  looseCount: int("loose_count").notNull().default(6),
  sortOrder: int("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const pictureBank = mysqlTable("picture_bank", {
  id: varchar("id", { length: 40 }).primaryKey(),
  photoKey: varchar("photo_key", { length: 20 }).notNull(),
  imageUrl: varchar("image_url", { length: 400 }).notNull().default(""),
  siteType: varchar("site_type", { length: 20 }).notNull(),
  titleEn: varchar("title_en", { length: 120 }).notNull(),
  titleOm: varchar("title_om", { length: 120 }).notNull(),
  titleAm: varchar("title_am", { length: 120 }).notNull(),
  useJigsaw: boolean("use_jigsaw").notNull().default(true),
  usePicture: boolean("use_picture").notNull().default(true),
  useOdd: boolean("use_odd").notNull().default(true),
  useMemory: boolean("use_memory").notNull().default(true),
  rows: int("rows").notNull().default(4),
  cols: int("cols").notNull().default(4),
  looseCount: int("loose_count").notNull().default(6),
  sortOrder: int("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const siteSettings = mysqlTable("site_settings", {
  id: int("id").primaryKey(),
  bannerEnabled: boolean("banner_enabled").notNull().default(true),
  maintenance: boolean("maintenance").notNull().default(false),
  featuredGames: json("featured_games").$type<string[]>().notNull(),
  slogan: varchar("slogan", { length: 120 }).notNull(),
  sourceLine: varchar("source_line", { length: 180 }).notNull(),
  currentSeason: int("current_season").notNull().default(1),
  wordSearchSize: int("word_search_size").notNull().default(10),
});

export const prizeCampaigns = mysqlTable("prize_campaigns", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  active: boolean("active").notNull().default(false),
  startsAt: timestamp("starts_at"),
  endsAt: timestamp("ends_at"),
  entryFeeEtb: int("entry_fee_etb").notNull().default(0),
  dailyPlayCap: int("daily_play_cap").notNull().default(0),
  qualifyingGames: json("qualifying_games").$type<string[]>().notNull(),
});

export const prizeTiers = mysqlTable("prize_tiers", {
  id: int("id").autoincrement().primaryKey(),
  campaignId: int("campaign_id").notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  valueEtb: int("value_etb").notNull().default(0),
  valueXp: int("value_xp").notNull().default(0),
  winChancePercent: int("win_chance_percent").notNull().default(0),
  dailyStock: int("daily_stock").notNull().default(0),
  remainingStock: int("remaining_stock").notNull().default(0),
});

export const prizeDraws = mysqlTable("prize_draws", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  roundId: int("round_id").notNull(),
  campaignId: int("campaign_id").notNull(),
  tierId: int("tier_id"),
  won: boolean("won").notNull().default(false),
  payoutStatus: mysqlEnum("payout_status", ["none", "pending", "paid", "rejected"])
    .notNull()
    .default("none"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const rewardCatalog = mysqlTable("reward_catalog", {
  id: varchar("id", { length: 40 }).primaryKey(),
  cost: int("cost").notNull(),
  stock: int("stock").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  adminId: int("admin_id").notNull(),
  action: varchar("action", { length: 80 }).notNull(),
  tableName: varchar("table_name", { length: 40 }).notNull(),
  beforeJson: json("before_json").$type<unknown>(),
  afterJson: json("after_json").$type<unknown>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
