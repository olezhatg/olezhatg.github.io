import { useEffect, useRef, useState } from "react";
import { Users } from "lucide-react";
import { useLang } from "../i18n";
import { useContent } from "../content";
import { Reveal } from "../lib/hooks";
import { SectionHead } from "./SectionHead";

export function Timeline() {
  const { t, tr } = useLang();
  const { timeline } = useContent().content;
  const listRef = useRef<HTMLOListElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [fill, setFill] = useState(0);

  useEffect(() => {
    let raf = 0;
    const calc = () => {
      const list = listRef.current;
      if (!list) return;
      const lr = list.getBoundingClientRect();
      const line = window.innerHeight * 0.55;
      let idx = -1;
      itemRefs.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top < line) idx = i;
      });
      setActive(Math.max(idx, 0));
      setFill(Math.max(0, Math.min(lr.height, line - lr.top)));
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(calc); };
    calc();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [timeline.length]);

  const jump = (i: number) => itemRefs.current[i]?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });

  return (
    <section id="path" className="section" aria-labelledby="path-title">
      <div className="wrap">
        <SectionHead id="path-title" eyebrow={t("path.eyebrow")} title={t("path.title")} intro={t("path.intro")} />

        <Reveal className="mb-14 flex flex-wrap gap-2" >
          {timeline.map((e, i) => (
            <button key={e.id} onClick={() => jump(i)} aria-label={`${tr(e.date)} — ${tr(e.title)}`} className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest transition ${active === i ? "border-accent text-accent shadow-[0_0_16px_color-mix(in_srgb,var(--accent)_35%,transparent)]" : "border-white/25 text-white/55 hover:border-white hover:text-white"}`}>
              {tr(e.date)}
            </button>
          ))}
        </Reveal>

        <ol ref={listRef} className="relative list-none space-y-14 p-0 md:space-y-20">
          <div className="tl-rail" aria-hidden />
          <div className="tl-fill" style={{ height: fill }} aria-hidden />
          {timeline.map((e, i) => {
            const right = i % 2 === 1;
            const done = i <= active;
            return (
              <li key={e.id} ref={(el) => { itemRefs.current[i] = el; }} className={`tl-item relative pl-14 md:grid md:grid-cols-2 md:gap-24 md:pl-0 ${done ? "active" : ""}`}>
                <span className="tl-dot absolute left-0 top-1 md:left-1/2 md:-translate-x-1/2" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                <Reveal className={`${right ? "md:col-start-2" : "md:col-start-1 md:text-right"}`}>
                  {e.highlight ? (
                    <div className="future-card p-7 sm:p-10" style={{ perspective: 800 }}>
                      <div className="relative">
                        <div className={`mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-accent ${right ? "" : "md:justify-end"}`}>
                          <Users size={16} /> {tr(e.date)}
                        </div>
                        <h3 className="font-pixel text-[clamp(1.8rem,4.2vw,3.2rem)] uppercase leading-tight text-white" style={{ textShadow: "0 0 28px color-mix(in srgb, var(--accent) 50%, transparent)" }}>{tr(e.title)}</h3>
                        <p className="mt-5 text-[15px] leading-relaxed text-white/75">{tr(e.text)}</p>
                        <div className={`mt-7 flex gap-1.5 ${right ? "" : "md:justify-end"}`} aria-hidden>
                          {Array.from({ length: 12 }).map((_, k) => (
                            <span key={k} className="h-2 w-2 bg-accent" style={{ opacity: 0.25 + (k / 12) * 0.75, animation: `blink 1.6s ${k * 0.12}s infinite` }} />
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="group">
                      <div className="font-pixel text-[clamp(2.2rem,5.5vw,4rem)] leading-none text-white transition group-hover:text-accent">{tr(e.date)}</div>
                      <h3 className="mt-3 font-mono text-xs uppercase tracking-[0.2em] text-accent">{tr(e.title)}</h3>
                      <p className="mt-4 text-[15px] leading-relaxed text-white/60">{tr(e.text)}</p>
                    </div>
                  )}
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
