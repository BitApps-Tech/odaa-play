import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { aiReply, messages, type Locale } from "@/lib/messages";

type ChatLang = Locale | "auto";
type Msg = {
  id: number;
  role: "ai" | "user";
  text: string;
  locale?: Locale;
};
type FollowUp = { id: string; text: string };

const LANGS: ChatLang[] = ["auto", "en", "am", "om"];

export function AadaaPanel({
  askRequest,
}: {
  askRequest?: { text: string; nonce: number } | null;
}) {
  const { t, locale } = useI18n();
  const nextId = useRef(1);
  const [chatLang, setChatLang] = useState<ChatLang>("auto");
  const [replyLocale, setReplyLocale] = useState<Locale>(locale);
  const [messagesList, setMessages] = useState<Msg[]>([
    { id: 0, role: "ai", text: t.ai.greeting, locale },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<number | null>(null);
  const lastAskNonce = useRef<number | null>(null);

  const chipLocale = chatLang === "auto" ? replyLocale : chatLang;
  const chipPack = messages[chipLocale];

  useEffect(() => {
    setReplyLocale(locale);
    setMessages((current) => {
      if (current.length === 1 && current[0]?.role === "ai") {
        return [{ id: 0, role: "ai", text: t.ai.greeting, locale }];
      }
      return current;
    });
  }, [locale, t.ai.greeting]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messagesList, typing, followUps]);

  useEffect(() => {
    return () => {
      if (typingTimer.current) window.clearTimeout(typingTimer.current);
    };
  }, []);

  function send(text: string) {
    const q = text.trim();
    if (!q || typing) return;
    const userMsg: Msg = { id: nextId.current++, role: "user", text: q };
    setMessages((current) => [...current, userMsg]);
    setInput("");
    setFollowUps([]);
    setTyping(true);

    const turn = aiReply(q, replyLocale, chatLang);
    const delay = Math.min(1100, 420 + turn.text.length * 4);
    typingTimer.current = window.setTimeout(() => {
      setReplyLocale(turn.locale);
      setMessages((current) => [
        ...current,
        { id: nextId.current++, role: "ai", text: turn.text, locale: turn.locale },
      ]);
      setFollowUps(turn.followUps);
      setTyping(false);
    }, delay);
  }

  useEffect(() => {
    if (!askRequest || lastAskNonce.current === askRequest.nonce) return;
    lastAskNonce.current = askRequest.nonce;
    send(askRequest.text);
    // send is recreated each render; nonce gating keeps this to one ask.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askRequest]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span className="animate-glow-pulse grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold text-gold-foreground">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold">Odaa AI</p>
          <p className="truncate text-[11px] text-muted-foreground">{t.ai.subtitle}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-2">
        <span className="mr-1 text-[11px] font-medium text-muted-foreground">{t.ai.replyIn}</span>
        {LANGS.map((lang) => {
          const active = chatLang === lang;
          const label = lang === "auto" ? t.ai.autoLanguage : t.ai.languageNames[lang];
          return (
            <button
              key={lang}
              type="button"
              onClick={() => setChatLang(lang)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? "bg-gold text-gold-foreground"
                  : "border border-border bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messagesList.map((message) => (
          <div
            key={message.id}
            className={`animate-rise max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
              message.role === "ai"
                ? "glass rounded-tl-sm text-foreground"
                : "ml-auto rounded-tr-sm bg-primary text-primary-foreground"
            }`}
            lang={message.locale}
          >
            {message.text}
          </div>
        ))}
        {typing && (
          <div className="glass animate-rise flex max-w-[85%] items-center gap-2 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm text-muted-foreground">
            <span className="flex gap-1">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold" />
            </span>
            {t.ai.typing}
          </div>
        )}
        {followUps.length > 0 && !typing && (
          <div className="animate-rise space-y-2">
            <p className="text-[11px] font-medium text-muted-foreground">{chipPack.ai.followUp}</p>
            <div className="flex flex-wrap gap-2">
              {followUps.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => send(item.text)}
                  className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20"
                >
                  {item.text}
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="flex flex-wrap gap-2 px-4 pb-3">
        {chipPack.ai.prompts.slice(0, 6).map((prompt) => (
          <button
            key={prompt.id}
            type="button"
            disabled={typing}
            onClick={() => send(prompt.text)}
            className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-[11px] font-medium text-gold transition-colors hover:bg-gold/20 disabled:opacity-50"
          >
            {prompt.text}
          </button>
        ))}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t.ai.placeholder}
          disabled={typing}
          className="min-w-0 flex-1 rounded-xl bg-secondary px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/60 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={typing || !input.trim()}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition-transform hover:scale-105 disabled:opacity-50"
          aria-label={t.ai.send}
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

export function AadaaWidget() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div
        className={`glass-strong shadow-panel fixed right-4 bottom-24 z-50 flex h-[min(32rem,calc(100vh-11rem))] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl ${
          open ? "animate-rise" : "hidden"
        }`}
      >
        <AadaaPanel />
      </div>
      <button
        onClick={() => setOpen((value) => !value)}
        aria-label={t.ai.open}
        className="animate-glow-pulse fixed right-4 bottom-5 z-50 flex items-center gap-2 rounded-full bg-gold px-5 py-3.5 font-semibold text-gold-foreground transition-transform hover:scale-105"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="text-sm">Odaa AI</span>
      </button>
    </>
  );
}
