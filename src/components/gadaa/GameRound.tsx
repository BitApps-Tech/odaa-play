import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@tanstack/react-router";
import { Check, Clock, PartyPopper, RotateCcw, Sparkles, TimerOff } from "lucide-react";
import { fill, useI18n } from "@/lib/i18n";
import { formatClock } from "@/lib/game-clock";
import { useGameConfig } from "@/lib/play-catalog";
import type { QuestGameId } from "@/lib/quest-games";
import { submitGameRound } from "@/lib/player-fns";

type SaveState = "idle" | "saving" | "saved" | "failed";

const MODAL_MS = 6500;
const SPARKS = [
  { left: "12%", top: "18%", delay: "0ms", size: "h-2 w-2" },
  { left: "78%", top: "14%", delay: "120ms", size: "h-1.5 w-1.5" },
  { left: "22%", top: "72%", delay: "220ms", size: "h-1.5 w-1.5" },
  { left: "84%", top: "64%", delay: "80ms", size: "h-2 w-2" },
  { left: "48%", top: "8%", delay: "180ms", size: "h-1 w-1" },
  { left: "8%", top: "46%", delay: "300ms", size: "h-1 w-1" },
];

export function GameRound({
  id,
  won,
  xp,
  score,
  onReset,
  children,
}: {
  id: QuestGameId;
  won: boolean;
  xp?: number;
  score?: number;
  onReset: () => void;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const g = t.quests.timer;
  const config = useGameConfig(id);
  const seconds = config.timerSeconds;
  const prize = xp ?? config.winXp;
  const roundScore = score ?? (won ? 1 : 0);
  const [run, setRun] = useState(0);
  const [left, setLeft] = useState(seconds);
  const [lost, setLost] = useState(false);
  const [awarded, setAwarded] = useState(prize);
  const [prizeName, setPrizeName] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [modalOpen, setModalOpen] = useState(false);
  const submitted = useRef(false);
  const started = useRef(Date.now());
  const dismissReady = useRef(false);

  useEffect(() => {
    setLeft(seconds);
    setLost(false);
    submitted.current = false;
    started.current = Date.now();
    setPrizeName(null);
    setAwarded(prize);
    setSaveState("idle");
    setModalOpen(false);
    dismissReady.current = false;
  }, [run]);

  useEffect(() => {
    if (!won && !lost) setLeft(seconds);
  }, [seconds, won, lost]);

  useEffect(() => {
    if (won || lost) return;
    const timer = window.setInterval(() => {
      setLeft((n) => {
        if (n <= 1) {
          setLost(true);
          return 0;
        }
        return n - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [won, lost, run]);

  useEffect(() => {
    if (!won && !lost) return;
    setModalOpen(true);
  }, [won, lost, run]);

  useEffect(() => {
    if (!won && !lost) return;
    if (submitted.current) return;
    submitted.current = true;
    const timeUsed = Math.max(0, Math.round((Date.now() - started.current) / 1000));
    setSaveState("saving");
    void submitGameRound({
      data: {
        gameId: id,
        won,
        score: roundScore,
        timeUsed,
        xpHint: won ? prize : config.timeoutXp,
      },
    })
      .then((result) => {
        setAwarded(result.xpAwarded);
        if (result.prize) setPrizeName(result.prize.name);
        setSaveState("saved");
        void router.invalidate();
      })
      .catch(() => {
        setAwarded(0);
        setSaveState("failed");
      });
  }, [won, lost, id, prize, roundScore, config.timeoutXp, router]);

  useEffect(() => {
    if (!modalOpen) {
      dismissReady.current = false;
      return;
    }
    dismissReady.current = false;
    const arm = window.setTimeout(() => {
      dismissReady.current = true;
    }, 420);
    const onPointerUp = () => {
      window.setTimeout(() => {
        dismissReady.current = true;
      }, 40);
    };
    const closeTimer = window.setTimeout(() => setModalOpen(false), MODAL_MS);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!dismissReady.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-modal-keep]")) return;
      setModalOpen(false);
    };
    window.addEventListener("pointerup", onPointerUp, { once: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(arm);
      window.clearTimeout(closeTimer);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [modalOpen, run]);

  const status = lost ? "lost" : won ? "won" : "play";
  const urgent = left <= 10 && status === "play";
  const saveMessage =
    saveState === "saving" ? g.saving : saveState === "saved" ? g.saved : saveState === "failed" ? g.saveFailed : null;

  function retry() {
    onReset();
    setRun((n) => n + 1);
  }

  const modal =
    modalOpen && status !== "play" && typeof document !== "undefined"
      ? createPortal(
          <div
            className="animate-modal-fade fixed inset-0 z-[80] grid place-items-center bg-[#04110a]/78 p-4 backdrop-blur-lg"
            role="dialog"
            aria-modal="true"
            aria-label={status === "won" ? g.congrats : g.gameOver}
          >
            {status === "won" &&
              SPARKS.map((spark, index) => (
                <span
                  key={index}
                  className={`pointer-events-none absolute animate-modal-spark rounded-full bg-gold ${spark.size}`}
                  style={{ left: spark.left, top: spark.top, animationDelay: spark.delay }}
                />
              ))}

            <div
              className={`animate-modal-pop relative max-h-[min(38rem,calc(100vh-2rem))] w-full max-w-[22.5rem] overflow-y-auto rounded-[2rem] px-6 pt-8 pb-5 text-center shadow-2xl ${
                status === "won"
                  ? "bg-[color-mix(in_oklab,var(--card)_94%,var(--gold))] ring-1 ring-gold/45"
                  : "bg-[color-mix(in_oklab,var(--card)_96%,var(--primary))] ring-1 ring-primary/35"
              }`}
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-36"
                style={{
                  backgroundImage:
                    status === "won"
                      ? "radial-gradient(circle at 50% 0%, color-mix(in oklab, var(--gold) 42%, transparent), transparent 72%)"
                      : "radial-gradient(circle at 50% 0%, color-mix(in oklab, var(--primary) 34%, transparent), transparent 72%)",
                }}
              />

              <span
                className={`relative mx-auto grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full ${
                  status === "won"
                    ? "animate-modal-bounce bg-gold text-gold-foreground shadow-gold"
                    : "animate-modal-bounce bg-primary/15 text-primary ring-1 ring-primary/40"
                }`}
              >
                {status === "won" ? <PartyPopper className="h-9 w-9" /> : <TimerOff className="h-9 w-9" />}
              </span>

              <h3
                className={`relative mt-5 font-display text-[2.15rem] leading-none font-bold ${
                  status === "won" ? "text-gold" : "text-foreground"
                }`}
              >
                {status === "won" ? g.congrats : g.gameOver}
              </h3>
              <p className="relative mx-auto mt-3 max-w-[18rem] text-sm leading-relaxed text-muted-foreground">
                {status === "won" ? g.congratsBody : g.gameOverBody}
              </p>

              <div className="relative mt-6 grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-secondary/80 px-3 py-3.5">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    {t.progress.score}
                  </p>
                  <p className="mt-1 font-display text-3xl font-bold tabular-nums">{roundScore}</p>
                </div>
                <div className="rounded-2xl bg-gold/14 px-3 py-3.5">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-gold uppercase">{t.progress.xp}</p>
                  <p className="mt-1 inline-flex items-center justify-center gap-1 font-display text-3xl font-bold text-gold tabular-nums">
                    <Sparkles className="h-4 w-4" />
                    {status === "won" ? awarded : 0}
                  </p>
                </div>
              </div>

              {prizeName && <p className="relative mt-3 text-sm font-semibold text-gold">{prizeName}</p>}
              {saveMessage && (
                <p
                  className={`relative mt-3 inline-flex items-center justify-center gap-1.5 text-xs ${
                    saveState === "failed" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {saveState === "saved" && <Check className="h-3.5 w-3.5 text-gold" />}
                  {saveMessage}
                </p>
              )}

              <button
                type="button"
                data-modal-keep
                onClick={(event) => {
                  event.stopPropagation();
                  retry();
                }}
                className={`relative mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-3.5 text-sm font-semibold ${
                  status === "won" ? "bg-gold text-gold-foreground" : "bg-primary text-primary-foreground"
                }`}
              >
                <RotateCcw className="h-4 w-4" /> {g.tryAgain}
              </button>

              <p className="relative mt-3 text-[11px] leading-relaxed text-muted-foreground">
                {g.tapAnywhere}
                <span className="mx-1.5 opacity-50">·</span>
                {g.closingSoon}
              </p>
              <div className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className={`h-full origin-left rounded-full ${status === "won" ? "bg-gold" : "bg-primary"}`}
                  style={{ animation: `modal-drain ${MODAL_MS}ms linear forwards` }}
                />
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="relative">
      <div
        className={`mb-4 flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold ${
          urgent
            ? "animate-pulse bg-primary/15 text-primary"
            : status === "won"
              ? "bg-gold/15 text-gold"
              : status === "lost"
                ? "bg-secondary text-muted-foreground"
                : "bg-secondary/70"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4" />
          {g.label}
        </span>
        <span className="font-display text-lg tabular-nums">{formatClock(left)}</span>
      </div>

      <div className={status === "play" ? "" : "pointer-events-none select-none opacity-40"}>{children}</div>

      {status !== "play" && !modalOpen && (
        <div
          className={`animate-rise mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 ${
            status === "won" ? "bg-gold/12 ring-1 ring-gold/30" : "bg-secondary/80 ring-1 ring-border"
          }`}
        >
          <div>
            <p className={`font-display text-lg font-bold ${status === "won" ? "text-gold" : "text-foreground"}`}>
              {status === "won" ? g.congrats : g.gameOver}
            </p>
            <p className="text-xs text-muted-foreground">
              {fill(g.score, { score: roundScore })}
              {status === "won" ? ` · ${fill(g.xp, { xp: awarded })}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            <RotateCcw className="h-4 w-4" /> {g.tryAgain}
          </button>
        </div>
      )}

      {modal}
    </div>
  );
}
