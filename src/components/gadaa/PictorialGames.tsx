import { useMemo, useState } from "react";
import { GameRound } from "./GameRound";
import { JigsawPuzzle } from "./JigsawPuzzle";
import { MemoryMatch } from "./MemoryMatch";
import { PicturePick, type PictureChoice } from "./PicturePick";
import { SiteScene, sceneType } from "./SiteScene";
import { fill, useI18n } from "@/lib/i18n";
import { useGameConfig, usePlayCatalog } from "@/lib/play-catalog";
import { localized, type PlayCatalog } from "@/lib/play-types";
import { difficultyNumber, pickRound, useRoundSeed } from "@/lib/play-round";
import { mapSiteTypes } from "@/lib/oromia-map";
import { sitePhotos } from "@/lib/site-photos";
import { QUEST_MEMORY_TYPES, otherTypes, seededShuffle } from "@/lib/site-games";

export type PictorialKind = "jigsaw" | "picture" | "odd" | "memory";

type BankPicture = PlayCatalog["pictureBank"][number];

function fallbackBank(): BankPicture[] {
  return mapSiteTypes.map((type) => ({
    id: type,
    photoKey: type,
    imageUrl: "",
    siteType: type,
    titleEn: sitePhotos[type].place,
    titleOm: sitePhotos[type].place,
    titleAm: sitePhotos[type].place,
    useJigsaw: true,
    usePicture: true,
    useOdd: true,
    useMemory: true,
    rows: 4,
    cols: 4,
    looseCount: 6,
  }));
}

function toChoice(item: BankPicture, locale: string): PictureChoice {
  return {
    id: item.id,
    photoKey: item.photoKey,
    label: localized(locale, item.titleEn, item.titleOm, item.titleAm),
    ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
  };
}

export function PictorialGames({ kind }: { kind: PictorialKind }) {
  const { t, locale } = useI18n();
  const g = t.quests.pictorial;
  const catalog = usePlayCatalog();
  const pictureConfig = useGameConfig("picture");
  const oddConfig = useGameConfig("odd");
  const memoryConfig = useGameConfig("memory");
  const bank = useMemo(
    () => (catalog?.pictureBank.length ? catalog.pictureBank : fallbackBank()),
    [catalog],
  );
  const { seed, reroll } = useRoundSeed(kind);
  const [pictureAnswers, setPictureAnswers] = useState<Record<string, string>>({});
  const [oddChoice, setOddChoice] = useState<number | null>(null);
  const [memoryWon, setMemoryWon] = useState(false);
  const [memoryTick, setMemoryTick] = useState(0);

  const picturePool = useMemo(() => bank.filter((item) => item.usePicture), [bank]);
  const oddPool = useMemo(() => bank.filter((item) => item.useOdd), [bank]);
  const memoryPool = useMemo(() => bank.filter((item) => item.useMemory), [bank]);

  const pictureRounds = useMemo(() => {
    const pool = picturePool.length ? picturePool : fallbackBank();
    const rounds = pickRound(pool, difficultyNumber(pictureConfig.difficulty, "rounds", 4), `${seed}-pic`);
    return rounds.map((answer) => {
      const sameType = pool.filter((item) => item.siteType === answer.siteType && item.id !== answer.id);
      const other = pool.filter((item) => item.siteType !== answer.siteType);
      const extras = pickRound([...sameType, ...other], 3, `${seed}-opt-${answer.id}`);
      const fallbackExtras =
        extras.length >= 3
          ? extras
          : otherTypes(sceneType(answer.siteType), 3, `${seed}-type-${answer.id}`).map((type) => ({
              ...answer,
              id: `${answer.id}-${type}`,
              photoKey: type,
              siteType: type,
              titleEn: t.map.types[type] ?? type,
              titleOm: t.map.types[type] ?? type,
              titleAm: t.map.types[type] ?? type,
            }));
      return {
        answer,
        options: seededShuffle([answer, ...fallbackExtras.slice(0, 3)], `${seed}-mix-${answer.id}`),
      };
    });
  }, [picturePool, pictureConfig.difficulty, seed, t.map.types]);

  const oddRound = useMemo(() => {
    const pool = oddPool.length >= 2 ? oddPool : fallbackBank();
    const match = pickRound(pool, 1, `${seed}-odd-match`)[0] ?? pool[0]!;
    const different = pool.filter((item) => item.siteType !== match.siteType);
    const odd =
      pickRound(different.length ? different : pool.filter((item) => item.id !== match.id), 1, `${seed}-odd-one`)[0] ??
      pool.find((item) => item.id !== match.id) ??
      match;
    const cards = seededShuffle(
      [
        { ...match, slot: 0 },
        { ...match, slot: 1 },
        { ...match, slot: 2 },
        { ...odd, slot: 3 },
      ],
      `${seed}-odd-cards`,
    );
    return { cards, oddIndex: cards.findIndex((item) => item.slot === 3) };
  }, [oddPool, seed]);

  const memoryCards = useMemo(() => {
    const pool = memoryPool.length ? memoryPool : fallbackBank();
    return pickRound(pool, difficultyNumber(memoryConfig.difficulty, "pairs", 4), `${seed}-mem`).map((item) =>
      toChoice(item, locale),
    );
  }, [locale, memoryConfig.difficulty, memoryPool, seed]);

  if (kind === "jigsaw") return <JigsawPuzzle />;

  if (kind === "picture") {
    const won =
      pictureRounds.length > 0 && pictureRounds.every((round) => pictureAnswers[round.answer.id] === round.answer.id);
    const score = pictureRounds.filter((round) => pictureAnswers[round.answer.id] === round.answer.id).length;
    return (
      <GameRound
        id="picture"
        won={won}
        xp={pictureConfig.winXp}
        score={score}
        onReset={() => {
          setPictureAnswers({});
          reroll();
        }}
      >
        <section>
          <h3 className="text-lg font-bold">{g.pictureQuiz}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{g.pictureIntro}</p>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            {pictureRounds.map((round) => (
              <div key={`${round.answer.id}-${seed}`} className="glass rounded-2xl p-5">
                <PicturePick
                  question={fill(g.pictureQuestion, {
                    type: t.map.types[sceneType(round.answer.siteType)] ?? round.answer.siteType,
                  })}
                  cards={round.options.map((item) => toChoice(item, locale))}
                  answerId={round.answer.id}
                  choiceId={pictureAnswers[round.answer.id] ?? null}
                  onChooseId={(next) => setPictureAnswers((prev) => ({ ...prev, [round.answer.id]: next }))}
                  xp={30}
                  correctLabel={t.map.correct}
                  wrongLabel={t.map.wrong}
                />
              </div>
            ))}
          </div>
        </section>
      </GameRound>
    );
  }

  if (kind === "odd") {
    const won = oddChoice === oddRound.oddIndex;
    return (
      <GameRound
        id="odd"
        won={won}
        xp={oddConfig.winXp}
        score={won ? 1 : 0}
        onReset={() => {
          setOddChoice(null);
          reroll();
        }}
      >
        <section className="glass rounded-2xl p-5">
          <h3 className="text-lg font-bold">{g.oddTitle}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{g.oddPrompt}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {oddRound.cards.map((item, i) => {
              const state =
                oddChoice === null ? "idle" : i === oddRound.oddIndex ? "right" : i === oddChoice ? "wrong" : "idle";
              const choice = toChoice(item, locale);
              return (
                <button
                  key={`${item.id}-${item.slot}-${seed}`}
                  onClick={() => setOddChoice(i)}
                  className={`overflow-hidden rounded-2xl ring-1 ${
                    state === "right"
                      ? "ring-gold/70"
                      : state === "wrong"
                        ? "ring-primary/70"
                        : "ring-border hover:ring-primary/40"
                  }`}
                >
                  <SiteScene
                    type={sceneType(choice.photoKey)}
                    title={choice.label}
                    className="aspect-[8/5] w-full"
                    {...(choice.imageUrl ? { imageUrl: choice.imageUrl } : {})}
                  />
                </button>
              );
            })}
          </div>
          {oddChoice !== null && !won && (
            <p className="mt-3 text-xs font-semibold text-muted-foreground">{t.map.wrong}</p>
          )}
        </section>
      </GameRound>
    );
  }

  return (
    <GameRound
      id="memory"
      won={memoryWon}
      xp={memoryConfig.winXp}
      score={memoryWon ? 1 : 0}
      onReset={() => {
        setMemoryWon(false);
        setMemoryTick((n) => n + 1);
        reroll();
      }}
    >
      <section className="glass rounded-2xl p-5">
        <h3 className="text-lg font-bold">{g.memoryTitle}</h3>
        <MemoryMatch
          key={`${memoryTick}-${seed}`}
          cards={memoryCards.length ? memoryCards : QUEST_MEMORY_TYPES.map((type) => ({ id: type, photoKey: type, label: t.map.types[type] ?? type }))}
          seed={`${seed}-memory-${memoryTick}`}
          labels={t.map.types}
          prompt={g.memoryPrompt}
          wonLabel={g.memoryWon}
          xp={memoryConfig.winXp}
          onWon={() => setMemoryWon(true)}
        />
      </section>
    </GameRound>
  );
}
