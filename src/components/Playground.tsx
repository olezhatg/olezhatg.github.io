import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Eraser, Copy, Check, RotateCcw, Loader2 } from "lucide-react";
import { useLang } from "../i18n";
import { highlight, type CodeLang } from "../lib/highlight";
import { runCode, type OutKind } from "../lib/runner";
import { Reveal, useOnScreen, prefersReducedMotion } from "../lib/hooks";
import { CodeEditor } from "./CodeEditor";
import { SectionHead } from "./SectionHead";

const STARTER: Record<CodeLang, string> = {
  javascript: `const skills = ["Python", "Vibe Coding", "AI", "JavaScript"];

skills.forEach((skill, i) => {
  console.log(\`\${i + 1}. \${skill}\`);
});

console.log("Total:", skills.length);`,
  python: `skills = ["Python", "Vibe Coding", "AI", "JavaScript"]

for i, skill in enumerate(skills, start=1):
    print(f"{i}. {skill}")

print("Total:", len(skills))`,
};

export const ABOUT_CODE = `class OLEZHATG:
    def __init__(self):
        self.name = "OLEZHATG"
        self.age = 18
        self.role = [
            "Vibe Coder",
            "Programmer",
            "Software Tester",
            "Game Developer",
            "Student"
        ]

        self.learning = [
            "Python",
            "Vibe Coding",
            "Artificial Intelligence",
            "JavaScript"
        ]

        self.goal = "Build my own development team"

    def create_future(self):
        return "Ideas into reality"


developer = OLEZHATG()
print(developer.create_future())`;

function WinBar({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="win-bar">
      <div className="win-dots flex gap-1.5" aria-hidden><span className="bg-[#ff5f57]" /><span className="bg-[#febc2e]" /><span className="bg-[#28c840]" /></div>
      <span className="ml-2 font-mono text-[11px] uppercase tracking-[0.18em] text-white/60">{title}</span>
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </div>
  );
}

function MyCode() {
  const { t } = useLang();
  const [lang, setLang] = useState<CodeLang>("javascript");
  const [codes, setCodes] = useState<Record<CodeLang, string>>(STARTER);
  const [out, setOut] = useState<{ kind: OutKind; text: string }[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "running" | "done">("idle");
  const cancel = useRef<(() => void) | null>(null);
  const outRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => cancel.current?.(), []);
  useEffect(() => { outRef.current?.scrollTo({ top: outRef.current.scrollHeight }); }, [out]);

  const run = () => {
    cancel.current?.();
    setOut([]);
    setStatus("running");
    let count = 0;
    const r = runCode(lang, codes[lang], {
      onLine: (kind, text) => { if (count++ < 500) setOut((o) => [...o, { kind, text }]); },
      onStatus: (s) => setStatus(s),
    }, { timeout: t("playground.timeout"), pyFail: t("playground.pyFail") });
    cancel.current = r.cancel;
    r.done.then(() => { setStatus("done"); });
  };
  const clear = () => {
    cancel.current?.();
    setCodes((c) => ({ ...c, [lang]: "" }));
    setOut([]);
    setStatus("idle");
  };
  const busy = status === "running" || status === "loading";

  return (
    <div className="win flex h-full flex-col">
      <WinBar title={t("playground.myCode")}>
        <div role="tablist" className="flex border border-white/25 font-mono text-[10px] uppercase">
          {(["javascript", "python"] as CodeLang[]).map((l) => (
            <button key={l} role="tab" aria-selected={lang === l} onClick={() => { setLang(l); setOut([]); setStatus("idle"); }} className={`px-2.5 py-1 tracking-widest transition ${lang === l ? "bg-white text-black" : "text-white/60 hover:text-accent"}`}>
              {l === "javascript" ? "JS" : "PY"}
            </button>
          ))}
        </div>
      </WinBar>
      <CodeEditor value={codes[lang]} onChange={(v) => setCodes((c) => ({ ...c, [lang]: v }))} lang={lang} label={t("playground.editor")} />
      <div className="flex flex-wrap items-center gap-3 border-y border-dashed border-white/20 bg-[#0b0b0b] px-3 py-2.5">
        <button onClick={run} disabled={busy} className="btn btn-solid !px-4 !py-2.5 !text-[11px]">
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} {t("playground.run")}
        </button>
        <button onClick={clear} className="btn !px-4 !py-2.5 !text-[11px]"><Eraser size={13} /> {t("playground.clear")}</button>
        <button onClick={() => { setCodes((c) => ({ ...c, [lang]: STARTER[lang] })); setOut([]); setStatus("idle"); }} className="btn !px-4 !py-2.5 !text-[11px]"><RotateCcw size={13} /> {t("playground.reset")}</button>
        <span className="ml-auto font-mono text-[11px] text-white/40" aria-live="polite">
          {status === "loading" ? t("playground.loadingPy") : status === "running" ? t("playground.running") : status === "done" ? t("playground.done") : ""}
        </span>
      </div>
      <div className="px-4 pt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-white/35">{t("playground.output")}</div>
      <div ref={outRef} className="min-h-[130px] flex-1 overflow-auto px-4 pb-4 pt-2 font-mono text-[13px] leading-relaxed" role="log" aria-live="polite">
        {out.length === 0 && status !== "running" && status !== "loading" && <span className="text-white/30">{status === "done" ? t("playground.noOutput") : t("playground.empty")}</span>}
        {out.map((l, i) => <div key={i} className={`whitespace-pre-wrap break-words ${l.kind === "err" ? "text-[#ff7b7b]" : "text-accent"}`}>{l.text}</div>)}
      </div>
    </div>
  );
}

function AboutCode() {
  const { t } = useLang();
  const [ref, visible] = useOnScreen<HTMLDivElement>();
  const [n, setN] = useState(prefersReducedMotion() ? ABOUT_CODE.length : 0);
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!visible || started.current) return;
    started.current = true;
    if (prefersReducedMotion()) { setN(ABOUT_CODE.length); return; }
    const iv = window.setInterval(() => {
      setN((x) => {
        if (x >= ABOUT_CODE.length) { clearInterval(iv); return x; }
        return Math.min(ABOUT_CODE.length, x + 4);
      });
    }, 30);
    return () => clearInterval(iv);
  }, [visible]);

  const shown = ABOUT_CODE.slice(0, n);
  const html = useMemo(() => highlight(shown, "python"), [shown]);
  const lines = shown.split("\n").length;

  const copy = async () => {
    try { await navigator.clipboard.writeText(ABOUT_CODE); } catch {
      const ta = document.createElement("textarea"); ta.value = ABOUT_CODE; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div ref={ref} className="win flex h-full flex-col">
      <WinBar title={`${t("playground.about")} — olezhatg.py`}>
        <button onClick={copy} className="btn !px-3 !py-1.5 !text-[10px]">{copied ? <Check size={12} /> : <Copy size={12} />} {copied ? t("playground.copied") : t("playground.copy")}</button>
      </WinBar>
      <div className="ed flex max-h-[560px] flex-1 overflow-auto bg-[#050505]" style={{ minHeight: 340 }}>
        <div className="gutter sticky left-0 bg-[#050505]" aria-hidden>
          {Array.from({ length: Math.max(lines, 1) }, (_, i) => <div key={i}>{i + 1}</div>)}
        </div>
        <pre className="min-w-max flex-1 select-text text-white/90" tabIndex={0} aria-label={t("playground.about")}>
          <code dangerouslySetInnerHTML={{ __html: html }} />
          {n < ABOUT_CODE.length && <span className="caret" aria-hidden />}
        </pre>
      </div>
    </div>
  );
}

export function Playground() {
  const { t } = useLang();
  return (
    <section id="playground" className="section" aria-labelledby="playground-title">
      <div className="wrap">
        <SectionHead id="playground-title" eyebrow={t("playground.eyebrow")} title={t("playground.title")} intro={t("playground.intro")} />
        <div className="grid gap-6 lg:grid-cols-2">
          <Reveal><MyCode /></Reveal>
          <Reveal delay={120}><AboutCode /></Reveal>
        </div>
      </div>
    </section>
  );
}
