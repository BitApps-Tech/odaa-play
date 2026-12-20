import type { QuestGameId } from "@/lib/quest-games";

export type PlayGame = {
  id: QuestGameId;
  category: string;
  enabled: boolean;
  timerSeconds: number;
  xp: number;
  winXp: number;
  timeoutXp: number;
  minCorrect: number;
  requireFullComplete: boolean;
  difficulty: Record<string, number | string | boolean>;
};

export type PlayCatalog = {
  settings: {
    bannerEnabled: boolean;
    maintenance: boolean;
    slogan: string;
    sourceLine: string;
    currentSeason: number;
    wordSearchSize: number;
  };
  games: PlayGame[];
  wordPuzzles: {
    id: string;
    answer: string;
    tiles: string[];
    promptEn: string;
    promptOm: string;
    promptAm: string;
    xp: number;
  }[];
  wordSearchWords: string[];
  trivia: {
    id: number;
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
  }[];
  facts: {
    id: string;
    statementEn: string;
    statementOm: string;
    statementAm: string;
    truth: boolean;
    xp: number;
  }[];
  jigsawScenes: {
    id: string;
    photoKey: string;
    rows: number;
    cols: number;
    looseCount: number;
  }[];
  pictureBank: {
    id: string;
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
  }[];
};

export function localized(locale: string, en: string, om: string, am: string) {
  if (locale === "om") return om;
  if (locale === "am") return am;
  return en;
}
