import { useLayoutEffect, useMemo, useRef } from "react";
import { highlight, type CodeLang } from "../lib/highlight";

/** Lightweight editor: syntax highlighting + line numbers over a transparent textarea. */
export function CodeEditor({ value, onChange, lang, label, minHeight = 340 }: { value: string; onChange: (v: string) => void; lang: CodeLang; label: string; minHeight?: number }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const pendingSel = useRef<number | null>(null);
  const html = useMemo(() => highlight(value, lang) + "\n", [value, lang]);
  const lineCount = value.split("\n").length;

  useLayoutEffect(() => {
    if (pendingSel.current !== null && ta.current) {
      ta.current.selectionStart = ta.current.selectionEnd = pendingSel.current;
      pendingSel.current = null;
    }
  });

  const edit = (start: number, end: number, text: string, caret: number) => {
    const next = value.slice(0, start) + text + value.slice(end);
    pendingSel.current = caret;
    onChange(next);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const { selectionStart: s, selectionEnd: en } = el;
    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      edit(s, en, "    ", s + 4);
    } else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const lineStart = value.lastIndexOf("\n", s - 1) + 1;
      const cur = value.slice(lineStart, s);
      const indent = /^\s*/.exec(cur)![0];
      const extra = /[:{(\[]\s*$/.test(cur) ? "    " : "";
      edit(s, en, "\n" + indent + extra, s + 1 + indent.length + extra.length);
    }
  };

  return (
    <div className="ed flex max-h-[460px] overflow-auto bg-[#050505]" style={{ minHeight }}>
      <div className="gutter sticky left-0 z-10 bg-[#050505]" aria-hidden>
        {Array.from({ length: lineCount }, (_, i) => <div key={i}>{i + 1}</div>)}
      </div>
      <div className="relative min-w-0 flex-1" style={{ minWidth: "max-content" }}>
        <pre aria-hidden className="pointer-events-none text-white/90" dangerouslySetInnerHTML={{ __html: html }} />
        <textarea
          ref={ta}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          aria-label={label}
          wrap="off"
        />
      </div>
    </div>
  );
}
