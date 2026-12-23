import { useLang } from "../i18n";
import { resolveImage, useContent } from "../content";
import { Reveal } from "../lib/hooks";
import { Tilt } from "./Tilt";
import { AppIcon } from "./Icons";
import { SectionHead } from "./SectionHead";

export function About() {
  const { t, tr } = useLang();
  const { about } = useContent().content;
  const img = resolveImage(about.image);
  const [first, ...rest] = about.paragraphs;

  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <div className="wrap">
        <SectionHead id="about-title" eyebrow={t("about.eyebrow")} title={tr(about.title)} />
        <div className={`grid gap-12 lg:gap-20 ${img ? "lg:grid-cols-[1.3fr_1fr]" : "lg:grid-cols-[1.1fr_1fr]"}`}>
          <div>
            {first && (
              <Reveal as="p" className="text-[clamp(1.3rem,2.6vw,2rem)] font-semibold leading-snug tracking-tight text-white">
                {tr(first.text)}
              </Reveal>
            )}
          </div>
          <div className="space-y-6 text-[15px] leading-relaxed text-white/60 sm:text-base">
            {img && (
              <Reveal>
                <div className="relative mb-8 aspect-[4/3] overflow-hidden border border-white/20">
                  <img src={img} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover grayscale contrast-125" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                </div>
              </Reveal>
            )}
            {rest.map((p, i) => (
              <Reveal as="p" key={p.id} delay={i * 90}>{tr(p.text)}</Reveal>
            ))}
          </div>
        </div>

        <Reveal as="h3" className="mt-20 mb-8 font-mono text-xs uppercase tracking-[0.25em] text-white/45 md:mt-28">— {t("about.directions")}</Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" style={{ perspective: 1200 }}>
          {about.cards.map((c, i) => (
            <Reveal key={c.id} delay={(i % 3) * 100}>
              <Tilt className="card h-full p-7">
                <div className="pop-sm icon-box mb-8"><AppIcon name={c.icon} size={22} strokeWidth={1.5} /></div>
                <div className="pop">
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <h4 className="font-pixel text-xl uppercase tracking-wide">{tr(c.title)}</h4>
                    <span className="font-mono text-[11px] text-white/30">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-white/55">{tr(c.desc)}</p>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
