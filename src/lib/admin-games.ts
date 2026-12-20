import { questGameIds, type QuestGameId } from "@/lib/quest-games";

export const adminGameMeta: Record<
  QuestGameId,
  { title: string; category: "Language" | "Picture games" | "Trivia"; blurb: string }
> = {
  words: {
    title: "Word builder",
    category: "Language",
    blurb: "Unscramble tiles to build Afan Oromo words.",
  },
  search: {
    title: "Word search",
    category: "Language",
    blurb: "Drag through the grid to find hidden Afan Oromo words.",
  },
  jigsaw: {
    title: "Picture puzzle",
    category: "Picture games",
    blurb: "Drag the missing pieces onto a 4×4 Oromia scene.",
  },
  picture: {
    title: "Match the Oromia scene",
    category: "Picture games",
    blurb: "Pick the photo that matches each kind of site.",
  },
  odd: {
    title: "Odd one out",
    category: "Picture games",
    blurb: "Find the picture that does not belong.",
  },
  memory: {
    title: "Memory match",
    category: "Picture games",
    blurb: "Flip two cards at a time and match the same scene.",
  },
  trivia: {
    title: "OCTB trivia",
    category: "Trivia",
    blurb: "Answer questions on Gada, nature, and history.",
  },
  facts: {
    title: "True or false",
    category: "Trivia",
    blurb: "Decide if each OCTB statement is true or false.",
  },
};

export function isAdminGameId(id: string): id is QuestGameId {
  return (questGameIds as readonly string[]).includes(id);
}

export function adminGameLabel(id: string) {
  return isAdminGameId(id) ? adminGameMeta[id].title : id;
}

export function sortAdminGames<T extends { id: string }>(rows: T[]) {
  const order = new Map(questGameIds.map((id, index) => [id, index]));
  return [...rows].sort((a, b) => (order.get(a.id as QuestGameId) ?? 99) - (order.get(b.id as QuestGameId) ?? 99));
}
