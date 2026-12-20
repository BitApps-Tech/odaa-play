import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ImageIcon, Languages, BookOpen, Pencil, Plus } from "lucide-react";
import { AdminCard, AdminField, adminButtonClass, adminInputClass } from "@/components/admin/AdminShell";
import {
  AdminActionButton,
  AdminBadge,
  AdminDataTable,
  AdminModal,
  AdminPageHeader,
  AdminToolbar,
  adminGhostButtonClass,
  matchesQuery,
} from "@/components/admin/AdminUi";
import {
  listAdminContent,
  saveFactCheck,
  savePictureCard,
  saveSiteSettings,
  saveTriviaQuestion,
  saveWordPuzzle,
  saveWordSearchWord,
} from "@/lib/admin-fns";
import { mapSiteTypes, isMapSiteType } from "@/lib/oromia-map";
import { sitePhotos } from "@/lib/site-photos";

export const Route = createFileRoute("/admin/content")({
  loader: () => listAdminContent(),
  component: AdminContentPage,
});

type ContentData = Awaited<ReturnType<typeof listAdminContent>>;
type FamilyId = "language" | "pictures" | "trivia";
type TabId = "words" | "search" | "pictures" | "trivia" | "facts";
type StatusFilter = "all" | "active" | "hidden";

const families: Array<{
  id: FamilyId;
  title: string;
  blurb: string;
  icon: typeof Languages;
  tabs: Array<{ id: TabId; label: string; addLabel: string }>;
}> = [
  {
    id: "language",
    title: "Language",
    blurb: "Add word-builder puzzles and word-search words. Each play shuffles tiles and rebuilds the letter grid.",
    icon: Languages,
    tabs: [
      { id: "words", label: "Word puzzles", addLabel: "Add puzzle" },
      { id: "search", label: "Word search", addLabel: "Add word" },
    ],
  },
  {
    id: "pictures",
    title: "Picture games",
    blurb: "Add photos for jigsaw, match, odd-one-out, and memory. Rounds pick a fresh mix each time.",
    icon: ImageIcon,
    tabs: [{ id: "pictures", label: "Picture library", addLabel: "Add picture" }],
  },
  {
    id: "trivia",
    title: "Trivia",
    blurb: "Add questions and true/false statements. Each round draws a new set and shuffles the answers.",
    icon: BookOpen,
    tabs: [
      { id: "trivia", label: "Questions", addLabel: "Add question" },
      { id: "facts", label: "True or false", addLabel: "Add statement" },
    ],
  },
];

function AdminContentPage() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const [family, setFamily] = useState<FamilyId>("language");
  const [tab, setTab] = useState<TabId>("words");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [searchSize, setSearchSize] = useState(data.settings?.wordSearchSize ?? 10);
  const [wordEdit, setWordEdit] = useState<ContentData["wordPuzzles"][number] | "new" | null>(null);
  const [searchEdit, setSearchEdit] = useState<ContentData["wordSearchWords"][number] | "new" | null>(null);
  const [pictureEdit, setPictureEdit] = useState<ContentData["pictureBank"][number] | "new" | null>(null);
  const [triviaEdit, setTriviaEdit] = useState<ContentData["trivia"][number] | "new" | null>(null);
  const [factEdit, setFactEdit] = useState<ContentData["facts"][number] | "new" | null>(null);

  const currentFamily = families.find((item) => item.id === family) ?? families[0]!;
  const currentTab = currentFamily.tabs.find((item) => item.id === tab) ?? currentFamily.tabs[0]!;

  async function refresh() {
    await router.invalidate();
  }

  function openFamily(next: FamilyId) {
    const group = families.find((item) => item.id === next) ?? families[0]!;
    setFamily(next);
    setTab(group.tabs[0]!.id);
    setQuery("");
  }

  function openAdd() {
    if (tab === "words") setWordEdit("new");
    if (tab === "search") setSearchEdit("new");
    if (tab === "pictures") setPictureEdit("new");
    if (tab === "trivia") setTriviaEdit("new");
    if (tab === "facts") setFactEdit("new");
  }

  function visible<T extends { active: boolean }>(rows: T[]) {
    if (status === "active") return rows.filter((row) => row.active);
    if (status === "hidden") return rows.filter((row) => !row.active);
    return rows;
  }

  const wordRows = useMemo(
    () => visible(data.wordPuzzles).filter((row) => matchesQuery(query, row.id, row.answer, row.promptEn)),
    [data.wordPuzzles, query, status],
  );
  const searchRows = useMemo(
    () => visible(data.wordSearchWords).filter((row) => matchesQuery(query, row.word, row.id)),
    [data.wordSearchWords, query, status],
  );
  const pictureRows = useMemo(
    () =>
      visible(data.pictureBank).filter((row) =>
        matchesQuery(query, row.id, row.titleEn, row.photoKey, row.siteType),
      ),
    [data.pictureBank, query, status],
  );
  const triviaRows = useMemo(
    () => visible(data.trivia).filter((row) => matchesQuery(query, row.id, row.questionEn, row.categoryEn)),
    [data.trivia, query, status],
  );
  const factRows = useMemo(
    () => visible(data.facts).filter((row) => matchesQuery(query, row.id, row.statementEn)),
    [data.facts, query, status],
  );

  const counts = {
    words: data.wordPuzzles.length,
    search: data.wordSearchWords.length,
    pictures: data.pictureBank.length,
    trivia: data.trivia.length,
    facts: data.facts.length,
  };

  return (
    <div>
      <AdminPageHeader
        title="Content"
        description="Choose a game family, then add or edit the words, pictures, and questions players see. Games pick a fresh mix from whatever you keep active."
        actions={
          <button type="button" className={adminButtonClass} onClick={openAdd}>
            <Plus className="mr-1 h-4 w-4" />
            {currentTab.addLabel}
          </button>
        }
      />

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {families.map((item) => {
          const Icon = item.icon;
          const total = item.tabs.reduce((sum, entry) => sum + counts[entry.id], 0);
          const active = family === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => openFamily(item.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? "border-[#d4af37] bg-[#d4af37]/12 shadow-[0_12px_30px_rgba(0,0,0,0.18)]"
                  : "border-[#d4af37]/20 bg-[#0d2418] hover:border-[#d4af37]/50"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#d4af37]/15 text-[#e4c15a]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold text-[#e8f5e9]/50">{total} items</span>
              </span>
              <span className="mt-3 block font-display text-lg font-bold text-[#e4c15a]">{item.title}</span>
              <span className="mt-1 block text-sm text-[#e8f5e9]/60">{item.blurb}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {currentFamily.tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setQuery("");
            }}
            className={`rounded-full px-3 py-1.5 text-sm ${
              tab === item.id ? "bg-[#d4af37] font-semibold text-[#1a1404]" : "bg-white/5 text-[#e8f5e9]/75"
            }`}
          >
            {item.label} · {counts[item.id]}
          </button>
        ))}
      </div>

      <AdminToolbar search={query} onSearch={setQuery} placeholder={`Search ${currentTab.label.toLowerCase()}`}>
        {(["all", "active", "hidden"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStatus(item)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
              status === item ? "bg-[#d4af37] text-[#1a1404]" : "bg-white/5 text-[#e8f5e9]/75"
            }`}
          >
            {item}
          </button>
        ))}
      </AdminToolbar>

      {tab === "words" && (
        <AdminDataTable
          rows={wordRows}
          rowKey={(row) => row.id}
          resetKey={`${tab}-${query}-${status}`}
          empty="No word puzzles yet. Add the first puzzle to start a language round."
          columns={[
            { key: "answer", header: "Answer", render: (row) => <span className="font-semibold">{row.answer}</span> },
            { key: "prompt", header: "Prompt", render: (row) => row.promptEn },
            { key: "tiles", header: "Tiles", render: (row) => row.tiles.join(" · ") },
            { key: "xp", header: "XP", render: (row) => row.xp },
            {
              key: "status",
              header: "Status",
              render: (row) => <AdminBadge tone={row.active ? "success" : "neutral"}>{row.active ? "Active" : "Hidden"}</AdminBadge>,
            },
            {
              key: "actions",
              header: "Actions",
              render: (row) => (
                <AdminActionButton onClick={() => setWordEdit(row)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </AdminActionButton>
              ),
            },
          ]}
        />
      )}

      {tab === "search" && (
        <>
          <div className="mt-5 max-w-md">
            <AdminCard title="Word search grid">
              <p className="mb-3 text-sm text-[#e8f5e9]/60">
                Each round hides a random set of these words and fills the rest of the board with new letters.
              </p>
              <AdminField label="Grid size">
                <input
                  className={adminInputClass}
                  type="number"
                  min={6}
                  max={16}
                  value={searchSize}
                  onChange={(e) => setSearchSize(Number(e.target.value))}
                />
              </AdminField>
              <button
                type="button"
                className={`${adminButtonClass} mt-3`}
                onClick={() =>
                  void saveSiteSettings({
                    data: {
                      bannerEnabled: data.settings?.bannerEnabled ?? true,
                      maintenance: data.settings?.maintenance ?? false,
                      slogan: data.settings?.slogan ?? "",
                      sourceLine: data.settings?.sourceLine ?? "",
                      wordSearchSize: searchSize,
                    },
                  }).then(refresh)
                }
              >
                Save size
              </button>
            </AdminCard>
          </div>
          <AdminDataTable
            rows={searchRows}
            rowKey={(row) => row.id}
            resetKey={`${tab}-${query}-${status}`}
            empty="No word-search words yet. Add words that fit the grid."
            columns={[
              { key: "word", header: "Word", render: (row) => <span className="font-semibold tracking-wide">{row.word}</span> },
              { key: "length", header: "Letters", render: (row) => row.word.length },
              {
                key: "status",
                header: "Status",
                render: (row) => <AdminBadge tone={row.active ? "success" : "neutral"}>{row.active ? "Active" : "Hidden"}</AdminBadge>,
              },
              {
                key: "actions",
                header: "Actions",
                render: (row) => (
                  <AdminActionButton onClick={() => setSearchEdit(row)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </AdminActionButton>
                ),
              },
            ]}
          />
        </>
      )}

      {tab === "pictures" && (
        <AdminDataTable
          rows={pictureRows}
          rowKey={(row) => row.id}
          resetKey={`${tab}-${query}-${status}`}
          empty="No pictures yet. Add a photo and choose which picture games can use it."
          columns={[
            {
              key: "preview",
              header: "Photo",
              render: (row) => <PictureThumb photoKey={row.photoKey} imageUrl={row.imageUrl} title={row.titleEn} />,
            },
            { key: "title", header: "Title", render: (row) => <span className="font-semibold">{row.titleEn}</span> },
            { key: "type", header: "Type", render: (row) => row.siteType },
            {
              key: "games",
              header: "Used in",
              render: (row) =>
                [row.useJigsaw && "Jigsaw", row.usePicture && "Match", row.useOdd && "Odd one", row.useMemory && "Memory"]
                  .filter(Boolean)
                  .join(" · ") || "None",
            },
            {
              key: "status",
              header: "Status",
              render: (row) => <AdminBadge tone={row.active ? "success" : "neutral"}>{row.active ? "Active" : "Hidden"}</AdminBadge>,
            },
            {
              key: "actions",
              header: "Actions",
              render: (row) => (
                <AdminActionButton onClick={() => setPictureEdit(row)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </AdminActionButton>
              ),
            },
          ]}
        />
      )}

      {tab === "trivia" && (
        <AdminDataTable
          rows={triviaRows}
          rowKey={(row) => row.id}
          resetKey={`${tab}-${query}-${status}`}
          empty="No trivia questions yet. Add a question with three answers."
          columns={[
            { key: "category", header: "Category", render: (row) => row.categoryEn },
            { key: "question", header: "Question", render: (row) => row.questionEn },
            {
              key: "status",
              header: "Status",
              render: (row) => <AdminBadge tone={row.active ? "success" : "neutral"}>{row.active ? "Active" : "Hidden"}</AdminBadge>,
            },
            {
              key: "actions",
              header: "Actions",
              render: (row) => (
                <AdminActionButton onClick={() => setTriviaEdit(row)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </AdminActionButton>
              ),
            },
          ]}
        />
      )}

      {tab === "facts" && (
        <AdminDataTable
          rows={factRows}
          rowKey={(row) => row.id}
          resetKey={`${tab}-${query}-${status}`}
          empty="No fact statements yet. Add a true or false statement."
          columns={[
            { key: "statement", header: "Statement", render: (row) => row.statementEn },
            {
              key: "truth",
              header: "Answer",
              render: (row) => <AdminBadge tone={row.truth ? "success" : "danger"}>{row.truth ? "True" : "False"}</AdminBadge>,
            },
            { key: "xp", header: "XP", render: (row) => row.xp },
            {
              key: "status",
              header: "Status",
              render: (row) => <AdminBadge tone={row.active ? "success" : "neutral"}>{row.active ? "Active" : "Hidden"}</AdminBadge>,
            },
            {
              key: "actions",
              header: "Actions",
              render: (row) => (
                <AdminActionButton onClick={() => setFactEdit(row)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </AdminActionButton>
              ),
            },
          ]}
        />
      )}

      {wordEdit === "new" ? (
        <WordPuzzleEditor
          onClose={() => setWordEdit(null)}
          onSaved={async () => {
            setWordEdit(null);
            await refresh();
          }}
        />
      ) : wordEdit ? (
        <WordPuzzleEditor
          puzzle={wordEdit}
          onClose={() => setWordEdit(null)}
          onSaved={async () => {
            setWordEdit(null);
            await refresh();
          }}
        />
      ) : null}

      {searchEdit ? (
        <WordSearchEditor
          word={searchEdit === "new" ? null : searchEdit}
          onClose={() => setSearchEdit(null)}
          onSaved={async () => {
            setSearchEdit(null);
            await refresh();
          }}
        />
      ) : null}

      {pictureEdit === "new" ? (
        <PictureEditor
          onClose={() => setPictureEdit(null)}
          onSaved={async () => {
            setPictureEdit(null);
            await refresh();
          }}
        />
      ) : pictureEdit ? (
        <PictureEditor
          item={pictureEdit}
          onClose={() => setPictureEdit(null)}
          onSaved={async () => {
            setPictureEdit(null);
            await refresh();
          }}
        />
      ) : null}

      {triviaEdit === "new" ? (
        <TriviaEditor
          onClose={() => setTriviaEdit(null)}
          onSaved={async () => {
            setTriviaEdit(null);
            await refresh();
          }}
        />
      ) : triviaEdit ? (
        <TriviaEditor
          item={triviaEdit}
          onClose={() => setTriviaEdit(null)}
          onSaved={async () => {
            setTriviaEdit(null);
            await refresh();
          }}
        />
      ) : null}

      {factEdit === "new" ? (
        <FactEditor
          onClose={() => setFactEdit(null)}
          onSaved={async () => {
            setFactEdit(null);
            await refresh();
          }}
        />
      ) : factEdit ? (
        <FactEditor
          item={factEdit}
          onClose={() => setFactEdit(null)}
          onSaved={async () => {
            setFactEdit(null);
            await refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function PictureThumb({ photoKey, imageUrl, title }: { photoKey: string; imageUrl: string; title: string }) {
  const type = isMapSiteType(photoKey) ? photoKey : "lake";
  const src = imageUrl.trim() || sitePhotos[type].src;
  return <img src={src} alt={title} className="h-10 w-16 rounded-lg object-cover ring-1 ring-[#d4af37]/20" />;
}

function PhotoPicker({
  photoKey,
  onPick,
}: {
  photoKey: string;
  onPick: (key: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {mapSiteTypes.map((type) => {
        const active = photoKey === type;
        return (
          <button
            key={type}
            type="button"
            onClick={() => onPick(type)}
            className={`overflow-hidden rounded-xl text-left ring-1 ${
              active ? "ring-[#d4af37]" : "ring-white/10 hover:ring-[#d4af37]/40"
            }`}
          >
            <img src={sitePhotos[type].src} alt={sitePhotos[type].place} className="aspect-[8/5] w-full object-cover" />
            <span className={`block truncate px-2 py-1 text-[11px] ${active ? "bg-[#d4af37]/20 text-[#e4c15a]" : "bg-white/5"}`}>
              {sitePhotos[type].place}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function WordPuzzleEditor({
  puzzle,
  onClose,
  onSaved,
}: {
  puzzle?: ContentData["wordPuzzles"][number];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [answer, setAnswer] = useState(puzzle?.answer ?? "");
  const [tiles, setTiles] = useState(puzzle?.tiles.join(", ") ?? "");
  const [promptEn, setPromptEn] = useState(puzzle?.promptEn ?? "");
  const [promptOm, setPromptOm] = useState(puzzle?.promptOm ?? "");
  const [promptAm, setPromptAm] = useState(puzzle?.promptAm ?? "");
  const [xp, setXp] = useState(puzzle?.xp ?? 20);
  const [active, setActive] = useState(puzzle?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  return (
    <AdminModal
      open
      wide
      title={puzzle ? "Edit word puzzle" : "Add word puzzle"}
      description="Players tap tiles to build the answer. Leave tiles empty to split the answer into words."
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={adminButtonClass}
            disabled={saving}
            onClick={() => {
              if (!answer.trim() || !promptEn.trim()) {
                setError("Add an answer and an English prompt.");
                return;
              }
              setSaving(true);
              void saveWordPuzzle({
                data: {
                  ...(puzzle ? { id: puzzle.id } : {}),
                  answer,
                  tiles: tiles.split(",").map((item) => item.trim()).filter(Boolean),
                  promptEn: promptEn || answer,
                  promptOm: promptOm || promptEn || answer,
                  promptAm: promptAm || promptEn || answer,
                  xp,
                  active,
                },
              })
                .then(onSaved)
                .catch(() => setError("Could not save this puzzle."))
                .finally(() => setSaving(false));
            }}
          >
            {puzzle ? "Save puzzle" : "Add puzzle"}
          </button>
        </>
      }
    >
      {error ? <p className="mb-3 text-sm text-[#f0b4b4]">{error}</p> : null}
      <div className="grid gap-3 md:grid-cols-2">
        <AdminField label="Answer">
          <input className={adminInputClass} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="GALATOOMAA" />
        </AdminField>
        <AdminField label="Tiles (comma separated)">
          <input className={adminInputClass} value={tiles} onChange={(e) => setTiles(e.target.value)} placeholder="TOO, GA, MAA, LA" />
        </AdminField>
        <AdminField label="Prompt English">
          <input className={adminInputClass} value={promptEn} onChange={(e) => setPromptEn(e.target.value)} />
        </AdminField>
        <AdminField label="Prompt Afaan Oromoo">
          <input className={adminInputClass} value={promptOm} onChange={(e) => setPromptOm(e.target.value)} />
        </AdminField>
        <AdminField label="Prompt Amharic">
          <input className={adminInputClass} value={promptAm} onChange={(e) => setPromptAm(e.target.value)} />
        </AdminField>
        <AdminField label="XP">
          <input className={adminInputClass} type="number" value={xp} onChange={(e) => setXp(Number(e.target.value))} />
        </AdminField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Show in the game
        </label>
      </div>
    </AdminModal>
  );
}

function WordSearchEditor({
  word,
  onClose,
  onSaved,
}: {
  word: ContentData["wordSearchWords"][number] | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [value, setValue] = useState(word?.word ?? "");
  const [active, setActive] = useState(word?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return (
    <AdminModal
      open
      title={word ? "Edit word" : "Add word"}
      description="Use A–Z letters. The board places a random subset of active words each round."
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={adminButtonClass}
            disabled={saving}
            onClick={() => {
              if (!value.trim()) {
                setError("Enter a word.");
                return;
              }
              setSaving(true);
              void saveWordSearchWord({
                data: word ? { id: word.id, word: value, active } : { word: value, active: true },
              })
                .then(onSaved)
                .catch(() => setError("That word could not be saved. It may already be in the list."))
                .finally(() => setSaving(false));
            }}
          >
            {word ? "Save" : "Add"}
          </button>
        </>
      }
    >
      {error ? <p className="mb-3 text-sm text-[#f0b4b4]">{error}</p> : null}
      <AdminField label="Word">
        <input className={adminInputClass} value={value} onChange={(e) => setValue(e.target.value)} placeholder="NAGAA" />
      </AdminField>
      {word ? (
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Show in the game
        </label>
      ) : null}
    </AdminModal>
  );
}

function PictureEditor({
  item,
  onClose,
  onSaved,
}: {
  item?: ContentData["pictureBank"][number];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [photoKey, setPhotoKey] = useState(item?.photoKey ?? "lake");
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? "");
  const [siteType, setSiteType] = useState(item?.siteType ?? "lake");
  const [titleEn, setTitleEn] = useState(item?.titleEn ?? "");
  const [titleOm, setTitleOm] = useState(item?.titleOm ?? "");
  const [titleAm, setTitleAm] = useState(item?.titleAm ?? "");
  const [useJigsaw, setUseJigsaw] = useState(item?.useJigsaw ?? true);
  const [usePicture, setUsePicture] = useState(item?.usePicture ?? true);
  const [useOdd, setUseOdd] = useState(item?.useOdd ?? true);
  const [useMemory, setUseMemory] = useState(item?.useMemory ?? true);
  const [rows, setRows] = useState(item?.rows ?? 4);
  const [cols, setCols] = useState(item?.cols ?? 4);
  const [looseCount, setLooseCount] = useState(item?.looseCount ?? 6);
  const [active, setActive] = useState(item?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  return (
    <AdminModal
      open
      wide
      title={item ? "Edit picture" : "Add picture"}
      description="Pick a built-in Oromia photo or paste an image URL, then choose which picture games can use it."
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={adminButtonClass}
            disabled={saving}
            onClick={() => {
              if (!titleEn.trim()) {
                setError("Add an English title.");
                return;
              }
              setSaving(true);
              void savePictureCard({
                data: {
                  ...(item ? { id: item.id } : {}),
                  photoKey,
                  imageUrl,
                  siteType,
                  titleEn,
                  titleOm: titleOm || titleEn,
                  titleAm: titleAm || titleEn,
                  useJigsaw,
                  usePicture,
                  useOdd,
                  useMemory,
                  rows,
                  cols,
                  looseCount,
                  active,
                },
              })
                .then(onSaved)
                .catch(() => setError("Could not save this picture."))
                .finally(() => setSaving(false));
            }}
          >
            {item ? "Save picture" : "Add picture"}
          </button>
        </>
      }
    >
      {error ? <p className="mb-3 text-sm text-[#f0b4b4]">{error}</p> : null}
      <p className="mb-2 text-sm text-[#e8f5e9]/70">Built-in photo</p>
      <PhotoPicker
        photoKey={photoKey}
        onPick={(key) => {
          setPhotoKey(key);
          if (!item) {
            setSiteType(key);
            if (!titleEn) setTitleEn(sitePhotos[isMapSiteType(key) ? key : "lake"].place);
          }
        }}
      />
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <AdminField label="Custom image URL (optional)">
          <input className={adminInputClass} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://" />
        </AdminField>
        <AdminField label="Site type">
          <select className={adminInputClass} value={siteType} onChange={(e) => setSiteType(e.target.value)}>
            {mapSiteTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Title English">
          <input className={adminInputClass} value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
        </AdminField>
        <AdminField label="Title Afaan Oromoo">
          <input className={adminInputClass} value={titleOm} onChange={(e) => setTitleOm(e.target.value)} />
        </AdminField>
        <AdminField label="Title Amharic">
          <input className={adminInputClass} value={titleAm} onChange={(e) => setTitleAm(e.target.value)} />
        </AdminField>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={useJigsaw} onChange={(e) => setUseJigsaw(e.target.checked)} /> Use in jigsaw</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={usePicture} onChange={(e) => setUsePicture(e.target.checked)} /> Use in picture match</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={useOdd} onChange={(e) => setUseOdd(e.target.checked)} /> Use in odd one out</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={useMemory} onChange={(e) => setUseMemory(e.target.checked)} /> Use in memory</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Show in games</label>
      </div>
      {useJigsaw ? (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <AdminField label="Jigsaw rows">
            <input className={adminInputClass} type="number" min={2} max={6} value={rows} onChange={(e) => setRows(Number(e.target.value))} />
          </AdminField>
          <AdminField label="Jigsaw columns">
            <input className={adminInputClass} type="number" min={2} max={6} value={cols} onChange={(e) => setCols(Number(e.target.value))} />
          </AdminField>
          <AdminField label="Loose pieces">
            <input className={adminInputClass} type="number" min={1} max={12} value={looseCount} onChange={(e) => setLooseCount(Number(e.target.value))} />
          </AdminField>
        </div>
      ) : null}
    </AdminModal>
  );
}

function TriviaEditor({
  item,
  onClose,
  onSaved,
}: {
  item?: ContentData["trivia"][number];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [categoryEn, setCategoryEn] = useState(item?.categoryEn ?? "");
  const [categoryOm, setCategoryOm] = useState(item?.categoryOm ?? "");
  const [categoryAm, setCategoryAm] = useState(item?.categoryAm ?? "");
  const [questionEn, setQuestionEn] = useState(item?.questionEn ?? "");
  const [questionOm, setQuestionOm] = useState(item?.questionOm ?? "");
  const [questionAm, setQuestionAm] = useState(item?.questionAm ?? "");
  const [optionsEn, setOptionsEn] = useState<[string, string, string]>(item?.optionsEn ?? ["", "", ""]);
  const [optionsOm, setOptionsOm] = useState<[string, string, string]>(item?.optionsOm ?? ["", "", ""]);
  const [optionsAm, setOptionsAm] = useState<[string, string, string]>(item?.optionsAm ?? ["", "", ""]);
  const [answer, setAnswer] = useState(item?.answer ?? 0);
  const [active, setActive] = useState(item?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function setOption(
    setter: (value: [string, string, string]) => void,
    current: [string, string, string],
    index: 0 | 1 | 2,
    value: string,
  ) {
    const next: [string, string, string] = [...current];
    next[index] = value;
    setter(next);
  }

  return (
    <AdminModal
      open
      wide
      title={item ? "Edit trivia question" : "Add trivia question"}
      description="Write the question in three languages and mark the correct answer. Each round shuffles the option order."
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={adminButtonClass}
            disabled={saving}
            onClick={() => {
              if (!questionEn.trim() || optionsEn.some((option) => !option.trim())) {
                setError("Add an English question and three English answers.");
                return;
              }
              setSaving(true);
              void saveTriviaQuestion({
                data: {
                  ...(item ? { id: item.id } : {}),
                  categoryEn: categoryEn || "General",
                  categoryOm: categoryOm || categoryEn || "General",
                  categoryAm: categoryAm || categoryEn || "General",
                  questionEn,
                  questionOm: questionOm || questionEn,
                  questionAm: questionAm || questionEn,
                  optionsEn,
                  optionsOm: optionsOm.map((option, index) => option || optionsEn[index] || "") as [string, string, string],
                  optionsAm: optionsAm.map((option, index) => option || optionsEn[index] || "") as [string, string, string],
                  answer,
                  active,
                },
              })
                .then(onSaved)
                .catch(() => setError("Could not save this question."))
                .finally(() => setSaving(false));
            }}
          >
            {item ? "Save question" : "Add question"}
          </button>
        </>
      }
    >
      {error ? <p className="mb-3 text-sm text-[#f0b4b4]">{error}</p> : null}
      <div className="grid gap-3 md:grid-cols-3">
        <AdminField label="Category English"><input className={adminInputClass} value={categoryEn} onChange={(e) => setCategoryEn(e.target.value)} /></AdminField>
        <AdminField label="Category Afaan Oromoo"><input className={adminInputClass} value={categoryOm} onChange={(e) => setCategoryOm(e.target.value)} /></AdminField>
        <AdminField label="Category Amharic"><input className={adminInputClass} value={categoryAm} onChange={(e) => setCategoryAm(e.target.value)} /></AdminField>
        <AdminField label="Question English"><input className={adminInputClass} value={questionEn} onChange={(e) => setQuestionEn(e.target.value)} /></AdminField>
        <AdminField label="Question Afaan Oromoo"><input className={adminInputClass} value={questionOm} onChange={(e) => setQuestionOm(e.target.value)} /></AdminField>
        <AdminField label="Question Amharic"><input className={adminInputClass} value={questionAm} onChange={(e) => setQuestionAm(e.target.value)} /></AdminField>
      </div>
      <div className="mt-4 grid gap-3">
        {([0, 1, 2] as const).map((index) => (
          <div key={index} className="rounded-xl border border-[#d4af37]/15 bg-white/5 p-3">
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <input type="radio" name="trivia-answer" checked={answer === index} onChange={() => setAnswer(index)} />
              Answer {index + 1} {answer === index ? "· correct" : ""}
            </label>
            <div className="grid gap-2 md:grid-cols-3">
              <input className={adminInputClass} value={optionsEn[index]} onChange={(e) => setOption(setOptionsEn, optionsEn, index, e.target.value)} placeholder="English" />
              <input className={adminInputClass} value={optionsOm[index]} onChange={(e) => setOption(setOptionsOm, optionsOm, index, e.target.value)} placeholder="Afaan Oromoo" />
              <input className={adminInputClass} value={optionsAm[index]} onChange={(e) => setOption(setOptionsAm, optionsAm, index, e.target.value)} placeholder="Amharic" />
            </div>
          </div>
        ))}
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Show in the game
      </label>
    </AdminModal>
  );
}

function FactEditor({
  item,
  onClose,
  onSaved,
}: {
  item?: ContentData["facts"][number];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [statementEn, setStatementEn] = useState(item?.statementEn ?? "");
  const [statementOm, setStatementOm] = useState(item?.statementOm ?? "");
  const [statementAm, setStatementAm] = useState(item?.statementAm ?? "");
  const [truth, setTruth] = useState(item?.truth ?? true);
  const [xp, setXp] = useState(item?.xp ?? 10);
  const [active, setActive] = useState(item?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return (
    <AdminModal
      open
      wide
      title={item ? "Edit statement" : "Add statement"}
      description="Players decide if the statement is true or false. Each round draws a new set."
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={adminButtonClass}
            disabled={saving}
            onClick={() => {
              if (!statementEn.trim()) {
                setError("Add an English statement.");
                return;
              }
              setSaving(true);
              void saveFactCheck({
                data: {
                  ...(item ? { id: item.id } : {}),
                  statementEn,
                  statementOm: statementOm || statementEn,
                  statementAm: statementAm || statementEn,
                  truth,
                  xp,
                  active,
                },
              })
                .then(onSaved)
                .catch(() => setError("Could not save this statement."))
                .finally(() => setSaving(false));
            }}
          >
            {item ? "Save statement" : "Add statement"}
          </button>
        </>
      }
    >
      {error ? <p className="mb-3 text-sm text-[#f0b4b4]">{error}</p> : null}
      <div className="grid gap-3">
        <AdminField label="Statement English"><input className={adminInputClass} value={statementEn} onChange={(e) => setStatementEn(e.target.value)} /></AdminField>
        <AdminField label="Statement Afaan Oromoo"><input className={adminInputClass} value={statementOm} onChange={(e) => setStatementOm(e.target.value)} /></AdminField>
        <AdminField label="Statement Amharic"><input className={adminInputClass} value={statementAm} onChange={(e) => setStatementAm(e.target.value)} /></AdminField>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div className="flex gap-2">
          <button type="button" className={truth ? adminButtonClass : adminGhostButtonClass} onClick={() => setTruth(true)}>True</button>
          <button type="button" className={!truth ? adminButtonClass : adminGhostButtonClass} onClick={() => setTruth(false)}>False</button>
        </div>
        <AdminField label="XP">
          <input className={adminInputClass} type="number" value={xp} onChange={(e) => setXp(Number(e.target.value))} />
        </AdminField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Show in the game
        </label>
      </div>
    </AdminModal>
  );
}
