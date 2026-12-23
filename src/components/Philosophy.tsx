import { useEffect, useRef, useState } from "react";
import { useLang } from "../i18n";
import { philosophy } from "../data/static";
import { Reveal, prefersReducedMotion } from "../lib/hooks";

/** Words light up progressively while scrolling; key phrases are set in large pixel type. */
export function Philosophy() {
  const { t, tr } = useLang();
  const refs = useRef<(HTMLParagraphElement | null)[]>([]);
  const [prog, setProg] = useState<number[]>(() => philosophy.map(() => (prefersReducedMotion() ? 1 : 0)));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    const calc = () => {
      const vh = window.innerHeight;
      setProg((old) => {
        let changed = false;
        const next = refs.current.map((el, i) => {
          if (!el) return old[i] ?? 0;
          const r = el.getBoundingClientRect();
          const p = Math.max(0, Math.min(1, (vh * 0.88 - r.top) / (vh * 0.38 + r.height * 0.3)));
          const q = Math.max(old[i] ?? 0, Math.round(p * 100) / 100); // once lit, stays lit
          if (q !== old[i]) changed = true;
          return q;
        });
        return changed ? next : old;
      });
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(calc); };
    calc();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);

  return (
    <section id="philosophy" className="section overflow-hidden" aria-labelledby="phil-title">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden" aria-hidden>
        <span className="select-none font-pixel text-[28vw] uppercase leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.05)]">BUILD</span>
      </div>
      <div className="wrap relative">
        <Reveal as="p" className="eyebrow mb-5">{t("phil.eyebrow")}</Reveal>
        <Reveal as="h2" id="phil-title" delay={80} className="h-pixel mb-20 md:mb-28" style={{ fontSize: "clamp(2.2rem, 7.5vw, 6rem)" }}>{t("phil.title")}</Reveal>

        <div className="space-y-12 md:space-y-20">
          {philosophy.map((line, i) => {
            const words = tr(line.text).split(" ");
            const lit = Math.ceil(words.length * (prog[i] ?? 0));
            return (
              <p
                key={i}
                ref={(el) => { refs.current[i] = el; }}
                className={line.big ? `font-pixel uppercase leading-[1.12] tracking-wide text-white ${i % 2 ? "md:ml-[12%]" : ""}` : `max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl ${i % 2 ? "md:ml-[30%]" : "md:ml-[6%]"}`}
                style={line.big ? { fontSize: "clamp(1.6rem, 4.6vw, 3.6rem)" } : undefined}
              >
                {words.map((w, k) => (
                  <span key={k} className={`pw ${line.big ? "pw-big" : ""} ${k < lit ? "on" : ""}`} style={{ transitionDelay: `${(k % 8) * 20}ms` }}>
                    {w}{" "}
                  </span>
                ))}
              </p>
            );
          })}
        </div>
      </div>
    </section>
  );
}
