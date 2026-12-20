import { am } from "./locales/am";
import { en } from "./locales/en";
import { om } from "./locales/om";
import type { Locale, Messages } from "./locales/types";

export type { AuthErrorCode, Locale, Messages } from "./locales/types";

export const messages: Record<Locale, Messages> = { en, am, om };

export type AiTopic =
  | "gada"
  | "facts"
  | "sofumar"
  | "wildlife"
  | "irreechaa"
  | "coffee"
  | "bale"
  | "language"
  | "games"
  | "hello";

export type AiTurn = {
  locale: Locale;
  topic: AiTopic | null;
  text: string;
  followUps: { id: string; text: string }[];
};

const TOPIC_KEYWORDS: Record<AiTopic, string[]> = {
  hello: ["hello", "hi", "akkam", "selam", "ሰላም", "hey", "good morning", "good evening"],
  gada: ["gada", "gadaa", "luba", "chafe", "ገዳ", "ሉባ", "ጫፌ", "sirna gadaa"],
  facts: ["fact", "oromia", "oromiya", "oromiyaa", "finfinnee", "addis", "ኦሮሚያ", "ፍንፍኔ", "dhugaa", "እውነታ"],
  sofumar: ["sof", "umar", "omar", "cave", "holqa", "sof umar", "ሶፍ", "ዋሻ"],
  wildlife: ["wild", "nyala", "wolf", "bineensa", "wildlife", "animal", "እንስሳ", "ናያላ", "ተኩላ", "monkey"],
  irreechaa: ["irreecha", "irreechaa", "irreechaan", "thanksgiving", "ኢሬቻ", "ayyaana"],
  coffee: ["coffee", "buna", "ቡና", "arabica"],
  bale: ["bale", "baalee", "baale", "ባሌ", "batu", "sanetti"],
  language: ["language", "phrase", "afaan", "oromoo", "oromo language", "translate", "ቋንቋ", "jecha", "jechoota", "practice", "ሐረግ"],
  games: ["game", "play", "quest", "puzzle", "tapha", "taphoonni", "ጨዋታ", "xp", "prize"],
};

const OROMO_HINTS = [
  "akkam",
  "maal",
  "natti",
  "himi",
  "waa'ee",
  "waaee",
  "oromiyaa",
  "gadaa",
  "dhugaa",
  "bineensa",
  "holqa",
  "galatoomi",
  "fayyaa",
  "maalidha",
  "eessa",
  "eenyu",
  "maalif",
  "akkamitti",
  "irreechaa",
  "baalee",
  "finfinnee",
  "taphadhu",
  "baradhu",
  "irreechaan",
  "jechoota",
  "barsiisi",
  "taphoonni",
];

const ENGLISH_HINTS = [
  "the",
  "what",
  "how",
  "about",
  "tell",
  "please",
  "hello",
  "facts",
  "wildlife",
  "cave",
  "coffee",
  "language",
  "games",
  "travel",
  "system",
  "endemic",
];

const FOLLOW_UPS: Record<AiTopic, AiTopic[]> = {
  hello: ["gada", "facts", "language"],
  gada: ["irreechaa", "facts", "language"],
  facts: ["bale", "sofumar", "coffee"],
  sofumar: ["bale", "wildlife", "facts"],
  wildlife: ["bale", "facts", "sofumar"],
  irreechaa: ["gada", "language", "facts"],
  coffee: ["facts", "bale", "language"],
  bale: ["wildlife", "sofumar", "coffee"],
  language: ["gada", "games", "hello"],
  games: ["language", "facts", "gada"],
};

export function detectChatLocale(question: string, fallback: Locale): Locale {
  const raw = question.trim();
  if (!raw) return fallback;
  if (/[\u1200-\u137F]/.test(raw)) return "am";

  const q = raw.toLowerCase();
  if (/\b(in amharic|reply in amharic|speak amharic)\b/.test(q) || q.includes("በአማርኛ")) return "am";
  if (/\b(in oromo|in afaan oromoo|reply in oromo|oromiffa|oromifa)\b/.test(q) || q.includes("afaan oromoon")) {
    return "om";
  }
  if (/\b(in english|reply in english|speak english)\b/.test(q)) return "en";

  const oromoHits = OROMO_HINTS.filter((hint) => q.includes(hint)).length;
  const englishHits = ENGLISH_HINTS.filter((hint) => new RegExp(`\\b${hint}\\b`).test(q)).length;
  if (oromoHits > englishHits && oromoHits >= 1) return "om";
  if (englishHits >= 1) return "en";
  if (oromoHits >= 1) return "om";
  return fallback;
}

function matchTopic(question: string): AiTopic | null {
  const q = question.trim().toLowerCase();
  for (const loc of Object.values(messages)) {
    const hit = loc.ai.prompts.find(
      (prompt) => q === prompt.text.toLowerCase() || q.includes(prompt.text.toLowerCase().slice(0, 12)),
    );
    if (hit && hit.id in TOPIC_KEYWORDS) return hit.id as AiTopic;
  }

  let best: { topic: AiTopic; score: number } | null = null;
  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS) as [AiTopic, string[]][]) {
    const score = keywords.reduce((sum, keyword) => (q.includes(keyword) ? sum + keyword.length : sum), 0);
    if (score > 0 && (!best || score > best.score)) best = { topic, score };
  }
  return best?.topic ?? null;
}

export function promptForTopic(topic: AiTopic, locale: Locale) {
  return messages[locale].ai.prompts.find((prompt) => prompt.id === topic)?.text ?? topic;
}

export function aiReply(question: string, fallbackLocale: Locale, forcedLocale?: Locale | "auto"): AiTurn {
  const locale = forcedLocale && forcedLocale !== "auto" ? forcedLocale : detectChatLocale(question, fallbackLocale);
  const pack = messages[locale];
  const topic = matchTopic(question);
  const text = topic
    ? (pack.ai.answers[topic] ?? pack.ai.fallback.replace("{q}", question))
    : pack.ai.fallback.replace("{q}", question);
  const nextTopics = topic ? FOLLOW_UPS[topic] : (["gada", "facts", "sofumar"] as AiTopic[]);
  return {
    locale,
    topic,
    text,
    followUps: nextTopics.map((id) => ({ id, text: promptForTopic(id, locale) })),
  };
}
