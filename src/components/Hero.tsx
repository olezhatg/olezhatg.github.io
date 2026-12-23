import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLang } from "../i18n";
import { resolveImage, useContent } from "../content";
import { goTo } from "../data/sections";
import { isCoarse, prefersReducedMotion } from "../lib/hooks";
import { Hero3D } from "./Hero3D";

const GLYPHS = "01<>/{}#$%&*+=ABCDEFGHJKLMNPRSTUVXYZ";

/** Digital assembly: every letter scrambles through random glyphs before locking into place. */
function AssembleName({ name }: { name: string }) {
  const letters = Array.from(name);
  const [state, setState] = useState<{ ch: string; mode: "hidden" | "scramble" | "done" }[]>(() =>
    letters.map((ch) => ({ ch, mode: prefersReducedMotion() ? "done" : "hidden" }))
  );

  useEffect(() => {
    if (prefersReducedMotion()) {
      setState(letters.map((ch) => ({ ch, mode: "done" })));
      return;
    }
    const t0 = performance.now();
    const start = (i: number) => 350 + i * 130;
    const id = window.setInterval(() => {
      const el = performance.now() - t0;
      let all = true;
      setState(
        letters.map((ch, i) => {
          const s = start(i);
          if (el < s) { all = false; return { ch, mode: "hidden" as const }; }
          if (el < s + 750) { all = false; return { ch: ch === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0], mode: "scramble" as const }; }
          return { ch, mode: "done" as const };
        })
      );
      if (all) clearInterval(id);
    }, 55);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  return (
    <span aria-label={name} className="inline-block">
      {state.map((s, i) => (
        <span
          key={i}
          aria-hidden
          className={`hero-letter ${s.mode === "hidden" ? "hidden-l" : ""} ${s.mode === "scramble" ? "scrambling" : ""}`}
          style={{
            ["--k" as string]: (i - (letters.length - 1) / 2) / (letters.length / 2),
            transform: "translate3d(calc(var(--mx,0) * var(--k) * -16px), calc(var(--my,0) * 10px), 0) rotateY(calc(var(--mx,0) * var(--k) * 14deg)) rotateX(calc(var(--my,0) * -8deg))",
          }}
        >
          {s.ch}
        </span>
      ))}
    </span>
  );
}

const SYMBOLS = [
  { s: "Py", x: "6%", y: "24%", size: 28, d: "0s" },
  { s: "JS", x: "46%", y: "16%", size: 24, d: "1.8s" },
  { s: "{ }", x: "40%", y: "74%", size: 34, d: "3.2s" },
  { s: "</>", x: "88%", y: "78%", size: 26, d: "2.4s" },
  { s: "01", x: "92%", y: "14%", size: 22, d: "4.1s" },
  { s: "=>", x: "12%", y: "84%", size: 24, d: "0.9s" },
  { s: "def", x: "62%", y: "56%", size: 18, d: "5s" },
];

export function Hero() {
  const { t, tr } = useLang();
  const { content } = useContent();
  const { hero, settings } = content;
  const stage = useRef<HTMLDivElement>(null);
  const bg = resolveImage(hero.bgImage);

  useEffect(() => {
    if (isCoarse() || prefersReducedMotion()) return;
    const el = stage.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--mx", String(((e.clientX / window.innerWidth) - 0.5) * 2));
        el.style.setProperty("--my", String(((e.clientY / window.innerHeight) - 0.5) * 2));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); };
  }, []);

  const name = hero.name || "OLEZHATG";

  return (
    <section id="home" className="relative flex min-h-[100svh] items-center overflow-hidden pt-24 pb-28" aria-labelledby="hero-title">
      {bg && <div className="absolute inset-0 bg-cover bg-center opacity-20 grayscale" style={{ backgroundImage: `url(${bg})` }} aria-hidden />}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,rgba(255,255,255,0.05),transparent_60%)]" aria-hidden />
      <div className="pulse-line top-[22%]" style={{ ["--pd" as string]: "0s" }} aria-hidden />
      <div className="pulse-line bottom-[18%]" style={{ ["--pd" as string]: "3s" }} aria-hidden />

      {SYMBOLS.map((s) => (
        <span key={s.s} className="float-sym hidden sm:block" style={{ left: s.x, top: s.y, fontSize: s.size, animationDelay: s.d }} aria-hidden>
          {s.s}
        </span>
      ))}

      {settings.appearance.hero3d && (
        <div className="fade-up absolute inset-y-0 right-0 w-full opacity-40 md:w-[62%] md:opacity-100 lg:w-[58%]" style={{ ["--d" as string]: "500ms" }}>
          <Hero3D accent={settings.appearance.accent} />
        </div>
      )}

      <div className="wrap relative z-10">
        <div ref={stage} style={{ perspective: 1100 }}>
          <p className="eyebrow fade-up mb-6" style={{ ["--d" as string]: "100ms" }}>// {t("footer.tag")}</p>
          <h1 id="hero-title" className="font-pixel font-bold leading-[0.95] tracking-[0.04em] text-white" style={{ fontSize: "clamp(2.6rem, 11.5vw, 9.5rem)", transformStyle: "preserve-3d" }}>
            <AssembleName name={name} />
          </h1>
          <div className="mt-8 max-w-xl">
            <p className="fade-up font-pixel text-[clamp(1.05rem,2.2vw,1.6rem)] uppercase tracking-[0.08em] text-white" style={{ ["--d" as string]: "1900ms" }}>
              {tr(hero.tagline)}
            </p>
            <p className="fade-up mt-4 text-[15px] text-white/55 sm:text-base" style={{ ["--d" as string]: "2200ms" }}>
              {tr(hero.description)}
            </p>
            <div className="fade-up mt-9 flex flex-wrap gap-4" style={{ ["--d" as string]: "2500ms" }}>
              <a href="#path" onClick={(e) => { e.preventDefault(); goTo("path"); }} className="btn">
                {t("hero.journey")} <ArrowUpRight size={14} />
              </a>
              <a href="#online" onClick={(e) => { e.preventDefault(); goTo("online"); }} className="btn btn-solid">
                {t("hero.contact")} <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        </div>
      </div>

      <a href="#about" onClick={(e) => { e.preventDefault(); goTo("about"); }} className="fade-up absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-3 font-mono text-[11px] uppercase tracking-[0.25em] text-white/50 transition hover:text-accent" style={{ ["--d" as string]: "2900ms" }}>
        {tr(hero.scrollHint)}
        <span className="scroll-hint-line" aria-hidden />
      </a>
    </section>
  );
}
