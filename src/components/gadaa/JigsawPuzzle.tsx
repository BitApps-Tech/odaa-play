import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw } from "lucide-react";
import { GameRound } from "./GameRound";
import { SiteScene, sceneType } from "./SiteScene";
import { fill, useI18n } from "@/lib/i18n";
import { jigsawPath, makeJigsaw, type JigsawPiece } from "@/lib/jigsaw";
import { seededShuffle } from "@/lib/site-games";
import { usePlayCatalog, useGameConfig } from "@/lib/play-catalog";
import { localized, type PlayCatalog } from "@/lib/play-types";
import { pickRound, useRoundSeed } from "@/lib/play-round";
import { sitePhotos } from "@/lib/site-photos";

const DEFAULT_PUZZLES = [
  { id: "lake", photoKey: "lake", imageUrl: "", titleEn: "Wanchi crater lake", titleOm: "Haroo holqa Wancii", titleAm: "የወንጪ ገደል ሐይቅ", rows: 4, cols: 4, looseCount: 6 },
  { id: "forest", photoKey: "forest", imageUrl: "", titleEn: "Harenna Forest, Bale", titleOm: "Bosona Harannaa, Baalee", titleAm: "ሐረና ጫካ፣ ባሌ", rows: 4, cols: 4, looseCount: 6 },
  { id: "cave", photoKey: "cave", imageUrl: "", titleEn: "Sof Umar Cave", titleOm: "Holqa Soof Umar", titleAm: "ሶፍ ዑመር ዋሻ", rows: 4, cols: 4, looseCount: 6 },
] as const;

type JigsawScene = {
  id: string;
  photoKey: string;
  imageUrl: string;
  titleEn: string;
  titleOm: string;
  titleAm: string;
  rows: number;
  cols: number;
  looseCount: number;
};

function scenesFromCatalog(catalog: PlayCatalog | null): JigsawScene[] {
  const fromBank = (catalog?.pictureBank ?? [])
    .filter((item) => item.useJigsaw)
    .map((item) => ({
      id: item.id,
      photoKey: item.photoKey,
      imageUrl: item.imageUrl,
      titleEn: item.titleEn,
      titleOm: item.titleOm,
      titleAm: item.titleAm,
      rows: item.rows,
      cols: item.cols,
      looseCount: item.looseCount,
    }));
  if (fromBank.length) return fromBank;
  const fromLegacy = (catalog?.jigsawScenes ?? []).map((item) => ({
    id: item.id,
    photoKey: item.photoKey,
    imageUrl: "",
    titleEn: sitePhotos[sceneType(item.photoKey)].place,
    titleOm: sitePhotos[sceneType(item.photoKey)].place,
    titleAm: sitePhotos[sceneType(item.photoKey)].place,
    rows: item.rows,
    cols: item.cols,
    looseCount: item.looseCount,
  }));
  return fromLegacy.length ? fromLegacy : [...DEFAULT_PUZZLES];
}

function PieceFace({
  piece,
  src,
  className,
  clipPrefix,
  rows,
  cols,
}: {
  piece: JigsawPiece;
  src: string;
  className?: string;
  clipPrefix: string;
  rows: number;
  cols: number;
}) {
  const clipId = `${clipPrefix}-${piece.id}`;
  return (
    <svg viewBox="-22 -22 144 144" className={className} aria-hidden>
      <defs>
        <clipPath id={clipId}>
          <path d={jigsawPath(piece)} />
        </clipPath>
      </defs>
      <image
        href={src}
        x={-piece.col * 100}
        y={-piece.row * 100}
        width={cols * 100}
        height={rows * 100}
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${clipId})`}
      />
      <path d={jigsawPath(piece)} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.2" />
    </svg>
  );
}

export function JigsawPuzzle() {
  const { t, locale } = useI18n();
  const g = t.quests.pictorial;
  const catalog = usePlayCatalog();
  const config = useGameConfig("jigsaw");
  const allScenes = useMemo(() => scenesFromCatalog(catalog), [catalog]);
  const { seed, reroll } = useRoundSeed("jigsaw");
  const scenes = useMemo(() => pickRound(allScenes, Math.min(6, allScenes.length), seed), [allScenes, seed]);
  const [photoId, setPhotoId] = useState(scenes[0]?.id ?? "lake");
  const scene = scenes.find((item) => item.id === photoId) ?? scenes[0] ?? DEFAULT_PUZZLES[0];
  const ROWS = scene?.rows ?? 4;
  const COLS = scene?.cols ?? 4;
  const LOOSE = scene?.looseCount ?? 6;
  const photoKey = sceneType(scene?.photoKey ?? "lake");
  const photo = sitePhotos[photoKey] ?? sitePhotos.lake;
  const preferred = scene?.imageUrl?.trim() || photo.src;
  const [src, setSrc] = useState(preferred);
  const [progress, setProgress] = useState<Partial<Record<string, number[]>>>({});
  const [drag, setDrag] = useState<{ id: number; x: number; y: number; ox: number; oy: number } | null>(null);
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);

  const pieces = useMemo(() => makeJigsaw(ROWS, COLS, `jigsaw-${photoId}-${seed}`), [photoId, ROWS, COLS, seed]);
  const looseIds = useMemo(
    () => seededShuffle(pieces.map((p) => p.id), `loose-${photoId}-${seed}`).slice(0, LOOSE),
    [pieces, photoId, LOOSE, seed],
  );
  const starter = useMemo(
    () => pieces.map((p) => p.id).filter((id) => !looseIds.includes(id)),
    [pieces, looseIds],
  );
  const placed = progress[photoId] ?? starter;

  useEffect(() => {
    if (!scenes.some((item) => item.id === photoId) && scenes[0]) setPhotoId(scenes[0].id);
  }, [photoId, scenes]);

  useEffect(() => {
    setSrc(preferred);
    setDrag(null);
    setHoverSlot(null);
  }, [preferred, photoId]);

  useEffect(() => {
    if (drag?.id == null) return;
    const id = drag.id;

    function slotAt(x: number, y: number) {
      const el = document.elementFromPoint(x, y);
      const slot = el?.closest("[data-jigsaw-slot]") as HTMLElement | null;
      const slotId = slot ? Number(slot.dataset["jigsawSlot"]) : NaN;
      return Number.isFinite(slotId) ? slotId : null;
    }

    function onMove(event: PointerEvent) {
      setDrag((current) =>
        current && current.id === id
          ? { ...current, x: event.clientX, y: event.clientY }
          : current,
      );
      setHoverSlot(slotAt(event.clientX, event.clientY));
    }

    function onUp(event: PointerEvent) {
      const slotId = slotAt(event.clientX, event.clientY);
      if (slotId === id) {
        setProgress((current) => {
          const now = current[photoId] ?? starter;
          return {
            ...current,
            [photoId]: now.includes(slotId) ? now : [...now, slotId],
          };
        });
      }
      setDrag(null);
      setHoverSlot(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [drag?.id, photoId, starter]);

  const tray = looseIds.filter((id) => !placed.includes(id));
  const won = tray.length === 0 && placed.length === pieces.length;

  function reset() {
    setProgress({});
    setDrag(null);
    setHoverSlot(null);
    reroll();
  }

  function selectScene(id: string) {
    setPhotoId(id);
    setDrag(null);
    setHoverSlot(null);
  }

  function onPointerDown(event: React.PointerEvent, id: number) {
    if (placed.includes(id)) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    setDrag({
      id,
      x: event.clientX,
      y: event.clientY,
      ox: event.clientX - rect.left,
      oy: event.clientY - rect.top,
    });
  }

  return (
    <GameRound id="jigsaw" won={won} xp={config.winXp} score={won ? 1 : 0} onReset={reset}>
    <section className="mx-auto max-w-lg">
      <p className="text-sm text-muted-foreground">{g.jigsawIntro}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {scenes.map((item) => {
          const active = photoId === item.id;
          const label = localized(locale, item.titleEn, item.titleOm, item.titleAm);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectScene(item.id)}
              className={`overflow-hidden rounded-xl text-left ring-1 transition-colors ${
                active ? "ring-gold/70" : "ring-border hover:ring-primary/40"
              }`}
            >
              <span className="block aspect-[8/5] overflow-hidden">
                <SiteScene
                  type={sceneType(item.photoKey)}
                  title={label}
                  {...(item.imageUrl ? { imageUrl: item.imageUrl } : {})}
                />
              </span>
              <span
                className={`block truncate px-2 py-1.5 text-[11px] font-semibold ${
                  active ? "bg-gold/15 text-gold" : "bg-secondary"
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="glass mt-4 rounded-2xl p-4">
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:justify-center">
        <div className="relative aspect-square w-full max-w-[17.5rem] overflow-hidden rounded-lg bg-white ring-1 ring-border">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `url("${src}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div
            className="absolute inset-0 grid"
            style={{
              gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))`,
            }}
          >
            {pieces.map((piece) => {
              const isPlaced = placed.includes(piece.id);
              return (
                <div
                  key={piece.id}
                  data-jigsaw-slot={piece.id}
                  className={`relative h-full w-full ${
                    !isPlaced && hoverSlot === piece.id ? "z-10" : ""
                  }`}
                >
                  {isPlaced ? (
                    <PieceFace
                      piece={piece}
                      src={src}
                      clipPrefix={`board-${photoId}`}
                      rows={ROWS}
                      cols={COLS}
                      className="pointer-events-none absolute top-1/2 left-1/2 h-[165%] w-[165%] -translate-x-1/2 -translate-y-1/2"
                    />
                  ) : (
                    <svg viewBox="-22 -22 144 144" className="pointer-events-none absolute inset-0 h-full w-full">
                      <path
                        d={jigsawPath(piece)}
                        fill={hoverSlot === piece.id ? "#e8d7a8" : "#f4f1ea"}
                        stroke={hoverSlot === piece.id ? "#c9a227" : "#d4c4a8"}
                        strokeWidth="1.5"
                      />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex w-full max-w-[17.5rem] flex-row flex-wrap content-start justify-center gap-1.5 rounded-lg bg-secondary/50 p-1.5 sm:w-[4.25rem] sm:max-w-none sm:flex-col">
          {tray.map((id) => {
            const piece = pieces[id]!;
            return (
              <button
                key={id}
                type="button"
                onPointerDown={(e) => onPointerDown(e, id)}
                className={`relative h-14 w-14 touch-none ${
                  drag?.id === id ? "opacity-30" : ""
                }`}
                aria-label={g.jigsawHint}
              >
                <PieceFace piece={piece} src={src} clipPrefix={`tray-${photoId}`} rows={ROWS} cols={COLS} className="h-full w-full drop-shadow" />
              </button>
            );
          })}
          {tray.length === 0 && !won && <p className="p-1.5 text-[11px] text-muted-foreground">{g.jigsawHint}</p>}
        </div>
      </div>

      {drag &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[200] h-14 w-14"
            style={{ left: drag.x - drag.ox, top: drag.y - drag.oy }}
          >
            <PieceFace
              piece={pieces[drag.id]!}
              src={src}
              clipPrefix={`drag-${photoId}`}
              rows={ROWS}
              cols={COLS}
              className="h-full w-full drop-shadow-lg"
            />
          </div>,
          document.body,
        )}

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{fill(g.jigsawPieces, { n: tray.length })}</p>
        <button
          onClick={reset}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" /> {g.jigsawReset}
        </button>
      </div>
      </div>
    </section>
    </GameRound>
  );
}
