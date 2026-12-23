import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "../i18n";
import { resolveImage, useContent } from "../content";
import { Reveal } from "../lib/hooks";
import { SectionHead } from "./SectionHead";

function useNarrow() {
  const [n, setN] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const f = () => setN(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  return n;
}

function Photo({ src, name }: { src: string; name: string }) {
  const [bad, setBad] = useState(false);
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2);
  if (!src || bad) return <div className="grid h-full w-full place-items-center bg-white/5 font-pixel text-3xl text-white/40">{initials}</div>;
  return <img src={src} alt={name} loading="lazy" decoding="async" draggable={false} onError={() => setBad(true)} className="photo-mono h-full w-full object-cover object-top" />;
}

export function Quotes() {
  const { t, tr } = useLang();
  const { quotes } = useContent().content;
  const narrow = useNarrow();
  const [index, setIndex] = useState(0);
  const n = quotes.length;
  const drag = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);

  const go = useCallback((d: number) => setIndex((i) => (n ? (i + d + n) % n : 0)), [n]);
  useEffect(() => { if (index >= n) setIndex(0); }, [n, index]);
  if (!n) return null;

  const offsetOf = (i: number) => {
    let o = i - index;
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
    return o;
  };

  return (
    <section id="quotes" className="section overflow-hidden" aria-labelledby="quotes-title">
      <div className="wrap">
        <SectionHead id="quotes-title" eyebrow={t("quotes.eyebrow")} title={t("quotes.title")} />
      </div>

      <Reveal>
        <div
          className="relative mx-auto h-[640px] max-w-[1400px] select-none outline-none sm:h-[560px]"
          style={{ perspective: 1400, touchAction: "pan-y" }}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={t("quotes.title")}
          onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
          onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; moved.current = false; }}
          onPointerUp={(e) => {
            const d = drag.current; drag.current = null;
            if (!d) return;
            const dx = e.clientX - d.x;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { moved.current = true; go(dx < 0 ? 1 : -1); }
          }}
          onPointerCancel={() => { drag.current = null; }}
        >
          {quotes.map((q, i) => {
            const o = offsetOf(i);
            const a = Math.abs(o);
            const visible = narrow ? a === 0 : a <= 2;
            const tx = narrow ? o * 110 : o * 62;
            return (
              <article
                key={q.id}
                className={`qc-card ${o === 0 ? "current" : ""}`}
                aria-hidden={o !== 0}
                aria-label={`${i + 1} / ${n}`}
                onClick={() => { if (o !== 0 && !moved.current) setIndex(i); }}
                style={{
                  height: "calc(100% - 20px)",
                  transform: `translateX(calc(-50% + ${tx}%)) translateZ(${-a * 160}px) rotateY(${narrow ? 0 : -o * 24}deg) scale(${1 - a * 0.06})`,
                  opacity: visible ? Math.max(0, 1 - a * 0.42) : 0,
                  filter: a ? `blur(${a * 1.5}px) brightness(0.7)` : "none",
                  pointerEvents: visible ? "auto" : "none",
                  zIndex: 10 - a,
                  cursor: o !== 0 ? "pointer" : undefined,
                }}
              >
                <div className={`card flex h-full flex-col p-6 sm:p-8 ${o === 0 ? "!border-accent/50 shadow-[0_0_60px_color-mix(in_srgb,var(--accent)_14%,transparent)]" : ""}`}>
                  <div className="flex items-center gap-5">
                    <div className="h-28 w-24 shrink-0 overflow-hidden border border-white/25 sm:h-32 sm:w-28"><Photo src={resolveImage(q.photo)} name={q.name} /></div>
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-white/35">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</div>
                      <h3 className="mt-1 font-pixel text-[clamp(1.3rem,2.4vw,1.8rem)] uppercase leading-tight">{q.name}</h3>
                    </div>
                  </div>
                  <p className="mt-5 text-[13px] leading-relaxed text-white/50">{tr(q.desc)}</p>
                  <div className="mt-5 flex flex-1 flex-col justify-end border-t border-dashed border-white/20 pt-5">
                    <span className="font-pixel text-5xl leading-none text-accent" aria-hidden>“</span>
                    <blockquote className="mt-1 text-[clamp(1.02rem,1.6vw,1.25rem)] font-medium leading-snug text-white">{tr(q.quote)}</blockquote>
                    {q.source && <cite className="mt-3 block font-mono text-[11px] not-italic text-white/35">— {q.source}</cite>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Reveal>

      <div className="wrap mt-6 flex flex-col items-center gap-6">
        <div className="flex items-center gap-5">
          <button onClick={() => go(-1)} aria-label={t("quotes.prev")} className="btn !p-3.5"><ChevronLeft size={18} /></button>
          <div className="flex max-w-[60vw] flex-wrap justify-center gap-2" role="tablist">
            {quotes.map((q, i) => (
              <button key={q.id} role="tab" aria-selected={i === index} aria-label={`${t("quotes.goto")}: ${q.name}`} onClick={() => setIndex(i)} className={`h-2 transition-all duration-500 ${i === index ? "w-8 bg-accent shadow-[0_0_10px_var(--accent)]" : "w-2 bg-white/30 hover:bg-white"}`} />
            ))}
          </div>
          <button onClick={() => go(1)} aria-label={t("quotes.next")} className="btn !p-3.5"><ChevronRight size={18} /></button>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/35" aria-live="polite">{t("quotes.hint")}</p>
      </div>
    </section>
  );
}
