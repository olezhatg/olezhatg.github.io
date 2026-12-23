import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "../i18n";
import { learning } from "../data/static";
import { useContent } from "../content";
import { useOnScreen } from "../lib/hooks";
import { Reveal } from "../lib/hooks";
import { SectionHead } from "./SectionHead";
import { TEAM_TELEGRAM } from "./Team";
import type { Content, L } from "../types";
import type { TKey } from "../i18n";

type Ctx = { t: (k: TKey, v?: Record<string, string | number>) => string; tr: (v: L | undefined) => string; content: Content };
type Kind = "in" | "out" | "err" | "sys" | "amb";
type Line = { id: number; kind: Kind; build: (c: Ctx) => string; shown: number };

const COMMANDS = ["help", "about", "skills", "projects", "team", "contact", "clear"] as const;
const AMBIENT = [
  "for idea in ideas: build(idea)", "const future = await create();", "def create_future(): return \"Ideas into reality\"", "git commit -m \"build bigger\"",
  "import ai, games, web", "while learning: improve()", "console.log(\"think big\");", "assert goal == \"own team\"", "model.fit(dreams, effort)",
  "npm run build  # OK", "class Dev(Creator, Owner): ...", "[ OK ] module loaded", "tests passed: all green", "fetch('/future').then(go)",
];

let uid = 1;

export function Terminal() {
  const { t, tr } = useLang();
  const { content } = useContent();
  const ctxRef = useRef<Ctx>({ t, tr, content });
  ctxRef.current = { t, tr, content };

  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const histIdx = useRef(-1);
  const [boxRef, visible] = useOnScreen<HTMLDivElement>();
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const booted = useRef(false);
  const userActive = useRef(false);
  const lastActivity = useRef(Date.now());

  const push = useCallback((kind: Kind, build: Line["build"]) => {
    setLines((l) => [...l.slice(-150), { id: uid++, kind, build, shown: kind === "in" ? 9999 : 0 }]);
  }, []);

  const execute = useCallback((raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    push("in", () => cmd);
    const name = cmd.toLowerCase().split(/\s+/)[0];
    switch (name) {
      case "help":
        push("sys", ({ t }) => t("term.help"));
        COMMANDS.forEach((c) => push("out", ({ t }) => `  ${c.padEnd(9)} — ${t(`term.h.${c}` as TKey)}`));
        break;
      case "about":
        push("out", ({ t }) => t("term.about"));
        push("out", ({ t }) => t("term.about2"));
        break;
      case "skills":
        push("sys", ({ t }) => t("term.skills"));
        learning.forEach((l) => push("out", ({ tr }) => `  [+] ${tr(l.title)}`));
        break;
      case "projects":
        push("out", ({ t, content }) =>
          content.projects.length ? t("term.projects", { n: content.projects.length }) : t("term.noProjects")
        );
        content.projects.slice(0, 20).forEach((_, i) =>
          push("out", ({ t, content }) => {
            const p = content.projects[i];
            return p ? `  [${t(`status.${p.status}` as TKey)}] ${p.title}${p.category ? ` — ${p.category}` : ""}` : "";
          })
        );
        break;
      case "team":
        push("out", ({ t }) => t("term.team"));
        push("sys", ({ t }) => t("term.teamRoles"));
        content.team.roles.forEach((r) => push("out", ({ tr }) => `  [+] ${tr(r.title)}`));
        push("out", ({ t, content }) => t("term.teamCta", { url: content.socials.find((s) => s.key === "telegram")?.url || TEAM_TELEGRAM }));
        break;
      case "contact":
        push("sys", ({ t }) => t("term.contact"));
        content.socials.filter((s) => s.enabled).forEach((s) => push("out", () => `  ${s.label.padEnd(9)} ${s.value}`));
        break;
      case "clear":
        setLines([]);
        break;
      default:
        push("err", ({ t }) => t("term.unknown", { cmd: cmd.slice(0, 40) }));
    }
  }, [push, content]);

  /* boot sequence + self-typing demo when first visible */
  useEffect(() => {
    if (!visible || booted.current) return;
    booted.current = true;
    push("sys", ({ t }) => t("term.boot1"));
    push("sys", ({ t }) => t("term.boot2"));
    push("sys", ({ t }) => t("term.boot3"));
    const timers: number[] = [];
    const demo = "about";
    timers.push(window.setTimeout(() => {
      if (userActive.current) return;
      let i = 0;
      const iv = window.setInterval(() => {
        if (userActive.current) { clearInterval(iv); setValue(""); return; }
        i++;
        setValue(demo.slice(0, i));
        if (i >= demo.length) {
          clearInterval(iv);
          timers.push(window.setTimeout(() => { if (!userActive.current) { setValue(""); execute(demo); } }, 450));
        }
      }, 140);
      timers.push(iv);
    }, 3600));
    return () => timers.forEach((x) => { clearTimeout(x); clearInterval(x); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  /* typing animation engine */
  useEffect(() => {
    const iv = window.setInterval(() => {
      setLines((ls) => {
        const i = ls.findIndex((l) => l.kind !== "in" && l.shown < l.build(ctxRef.current).length);
        if (i < 0) return ls;
        const len = ls[i].build(ctxRef.current).length;
        const step = Math.max(2, Math.ceil(len / 45));
        const copy = ls.slice();
        copy[i] = { ...ls[i], shown: Math.min(len, ls[i].shown + step) };
        return copy;
      });
    }, 22);
    return () => clearInterval(iv);
  }, []);

  /* ambient random code lines while idle and visible */
  useEffect(() => {
    if (!visible) return;
    const iv = window.setInterval(() => {
      if (Date.now() - lastActivity.current < 7000 || !booted.current) return;
      const s = AMBIENT[(Math.random() * AMBIENT.length) | 0];
      push("amb", () => `# ${s}`);
    }, 4200);
    return () => clearInterval(iv);
  }, [visible, push]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    userActive.current = true;
    lastActivity.current = Date.now();
    const v = value;
    if (v.trim()) setHistory((h) => [...h, v].slice(-50));
    histIdx.current = -1;
    setValue("");
    execute(v);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    userActive.current = true;
    lastActivity.current = Date.now();
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      histIdx.current = histIdx.current < 0 ? history.length - 1 : Math.max(0, histIdx.current - 1);
      setValue(history[histIdx.current]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx.current < 0) return;
      histIdx.current++;
      if (histIdx.current >= history.length) { histIdx.current = -1; setValue(""); } else setValue(history[histIdx.current]);
    } else if (e.key === "Tab") {
      const m = COMMANDS.filter((c) => c.startsWith(value.toLowerCase()));
      if (value && m.length === 1) { e.preventDefault(); setValue(m[0]); }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  const ctx = ctxRef.current;
  const typingIdx = lines.findIndex((l) => l.kind !== "in" && l.shown < l.build(ctx).length);

  return (
    <section id="terminal" className="section" aria-labelledby="terminal-title">
      <div className="wrap">
        <SectionHead id="terminal-title" eyebrow={t("term.eyebrow")} title={t("term.title")} intro={t("term.sub")} />
        <Reveal>
          <div ref={boxRef} className="term overflow-hidden">
            <div className="flex items-center gap-3 border-b border-dashed border-accent/30 bg-black/60 px-4 py-2.5">
              <div className="win-dots flex gap-1.5" aria-hidden><span className="bg-[#ff5f57]" /><span className="bg-[#febc2e]" /><span className="bg-[#28c840]" /></div>
              <span className="mx-auto font-mono text-[11px] text-accent/70">olezhatg@system: ~</span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-accent/50">{t("term.hint").split("·")[0]}</span>
            </div>
            <div
              ref={scroller}
              className="term-body h-[360px] cursor-text overflow-y-auto px-4 py-4 sm:h-[420px] sm:px-6"
              onClick={() => inputRef.current?.focus({ preventScroll: true })}
              role="log"
              aria-live="polite"
            >
              {lines.map((l, idx) => {
                const text = l.kind === "in" ? l.build(ctx) : l.build(ctx).slice(0, l.shown);
                return (
                  <div key={l.id} className={`slide-in whitespace-pre-wrap break-words ${l.kind === "err" ? "!text-[#ff6b6b]" : ""} ${l.kind === "amb" ? "opacity-40" : ""} ${l.kind === "sys" ? "font-medium text-white" : ""} ${l.kind === "in" ? "text-white/90" : ""}`}>
                    {l.kind === "in" && <span className="mr-2 text-accent">$</span>}
                    {text}
                    {idx === typingIdx && <span className="caret ml-0.5" aria-hidden />}
                  </div>
                );
              })}
              <form onSubmit={submit} className="mt-1 flex items-center gap-2">
                <label htmlFor="term-input" className="sr-only">{t("term.input")}</label>
                <span className="shrink-0 text-accent">$</span>
                <div className="relative min-w-0 flex-1">
                {!value && <span className="caret pointer-events-none absolute left-0 top-1/2 -translate-y-1/2" aria-hidden />}
                <input
                  id="term-input"
                  ref={inputRef}
                  value={value}
                  onChange={(e) => { userActive.current = true; lastActivity.current = Date.now(); setValue(e.target.value); }}
                  onKeyDown={onKey}
                  onFocus={() => { userActive.current = true; }}
                  placeholder={t("term.placeholder")}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={120}
                  className={`w-full border-0 bg-transparent p-0 font-[inherit] text-[inherit] text-white caret-[var(--accent)] outline-none placeholder:text-accent/30 ${value ? "" : "pl-[1.1em]"}`}
                />
                </div>
              </form>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-accent/30 bg-black/60 px-4 py-3">
              {COMMANDS.map((c) => (
                <button key={c} onClick={() => { userActive.current = true; lastActivity.current = Date.now(); execute(c); }} className="border border-accent/30 px-2.5 py-1 font-mono text-[11px] text-accent/80 transition hover:border-accent hover:bg-accent/10 hover:text-accent">
                  {c}
                </button>
              ))}
              <span className="ml-auto hidden font-mono text-[11px] text-white/30 md:block">{t("term.hint")}</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
