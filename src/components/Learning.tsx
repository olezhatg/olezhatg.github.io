import { Brain, Sparkles } from "lucide-react";
import { useLang } from "../i18n";
import { learning } from "../data/static";
import { Reveal } from "../lib/hooks";
import { Tilt } from "./Tilt";
import { BrandIcon } from "./Icons";
import { SectionHead } from "./SectionHead";

function LIcon({ k }: { k: string }) {
  if (k === "python") return <BrandIcon k="python" size={30} />;
  if (k === "js") return <BrandIcon k="javascript" size={30} />;
  if (k === "vibe") return <Sparkles size={30} strokeWidth={1.4} />;
  return <Brain size={30} strokeWidth={1.4} />;
}

export function Learning() {
  const { t, tr } = useLang();
  return (
    <section id="learning" className="section" aria-labelledby="learning-title">
      <div className="wrap">
        <SectionHead id="learning-title" eyebrow={t("learning.eyebrow")} title={t("learning.title")} intro={t("learning.intro")} />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" style={{ perspective: 1200 }}>
          {learning.map((l, i) => (
            <Reveal key={l.key} delay={i * 110}>
              <Tilt className="card group flex h-full min-h-[300px] flex-col overflow-hidden p-7">
                <div className="pop-sm flex items-start justify-between">
                  <div className="icon-box transition-transform duration-500 group-hover:rotate-[360deg]"><LIcon k={l.key} /></div>
                  <span className="font-pixel text-4xl text-white/15 transition group-hover:text-accent/60">0{i + 1}</span>
                </div>
                <h3 className="pop mt-10 font-pixel text-[1.45rem] uppercase leading-tight">{tr(l.title)}</h3>
                <p className="pop-sm mt-3 flex-1 text-sm leading-relaxed text-white/55">{tr(l.desc)}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {l.tags.map((g) => <span key={g} className="chip">{g}</span>)}
                </div>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-accent shadow-[0_0_12px_var(--accent)] transition-transform duration-700 group-hover:scale-x-100" aria-hidden />
              </Tilt>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
