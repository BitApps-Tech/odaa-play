import { Sparkles } from "lucide-react";
import { SiteScene, sceneType } from "./SiteScene";
import type { MapSiteType } from "@/lib/oromia-map";

export type PictureChoice = {
  id: string;
  photoKey: string;
  label: string;
  imageUrl?: string;
};

export function PicturePick({
  question,
  options,
  cards,
  answer,
  answerId,
  labels,
  choice,
  choiceId,
  onChoose,
  onChooseId,
  xp,
  correctLabel,
  wrongLabel,
}: {
  question: string;
  options?: MapSiteType[];
  cards?: PictureChoice[];
  answer?: MapSiteType;
  answerId?: string;
  labels?: Record<string, string>;
  choice?: MapSiteType | null;
  choiceId?: string | null;
  onChoose?: (type: MapSiteType) => void;
  onChooseId?: (id: string) => void;
  xp: number;
  correctLabel: string;
  wrongLabel: string;
}) {
  const items: PictureChoice[] =
    cards ??
    (options ?? []).map((type) => ({
      id: type,
      photoKey: type,
      label: labels?.[type] ?? type,
    }));
  const selected = choiceId ?? choice ?? null;
  const correct = answerId ?? answer ?? "";

  return (
    <div>
      <p className="text-sm font-semibold">{question}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {items.map((item) => {
          const state =
            selected === null ? "idle" : item.id === correct ? "right" : item.id === selected ? "wrong" : "idle";
          return (
            <button
              key={item.id}
              onClick={() => {
                onChooseId?.(item.id);
                onChoose?.(sceneType(item.photoKey));
              }}
              className={`overflow-hidden rounded-2xl text-left ring-1 transition-colors ${
                state === "right"
                  ? "ring-gold/70"
                  : state === "wrong"
                    ? "ring-primary/70"
                    : "ring-border hover:ring-primary/40"
              }`}
            >
              <SiteScene
                type={sceneType(item.photoKey)}
                title={item.label}
                className="aspect-[8/5] w-full"
                {...(item.imageUrl ? { imageUrl: item.imageUrl } : {})}
              />
              <span
                className={`block px-3 py-2 text-xs font-semibold ${
                  state === "right" ? "bg-gold/20 text-gold" : state === "wrong" ? "bg-primary/15" : "bg-secondary"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <p className="animate-rise mt-3 flex items-center gap-1.5 text-xs font-semibold text-gold">
          <Sparkles className="h-3.5 w-3.5" />
          {selected === correct ? correctLabel.replace("{xp}", String(xp)) : wrongLabel}
        </p>
      )}
    </div>
  );
}
