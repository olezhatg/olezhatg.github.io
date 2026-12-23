import { useLang } from "../i18n";
import { create } from "../data/static";
import { Reveal } from "../lib/hooks";
import { AppIcon } from "./Icons";
import { SectionHead } from "./SectionHead";

function SpinCube() {
  return (
    <div className="grid h-full min-h-[220px] place-items-center" aria-hidden style={{ perspective: 600 }}>
      <div className="relative h-24 w-24" style={{ transformStyle: "preserve-3d", animation: "cubespin 14s linear infinite" }}>
        {["rotateY(0deg)", "rotateY(90deg)", "rotateY(180deg)", "rotateY(270deg)", "rotateX(90deg)", "rotateX(-90deg)"].map((tf) => (
          <span key={tf} className="absolute inset-0 border border-white/60 bg-white/[0.02]" style={{ transform: `${tf} translateZ(48px)` }} />
        ))}
        <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 bg-accent shadow-[0_0_20px_var(--accent)]" />
      </div>
      <style>{`@keyframes cubespin { from { transform: rotateX(-24deg) rotateY(0deg); } to { transform: rotateX(-24deg) rotateY(360deg); } }`}</style>
    </div>
  );
}

export function Create() {
  const { t, tr } = useLang();
  return (
    <section id="create" className="section" aria-labelledby="create-title">
      <div className="wrap">
        <SectionHead id="create-title" eyebrow={t("create.eyebrow")} title={t("create.title")} intro={t("create.intro")} />
        <div className="grid border-l border-t border-dashed border-white/20 sm:grid-cols-2 lg:grid-cols-4">
          {create.map((c, i) => (
            <Reveal key={i} delay={(i % 4) * 80} className="group relative border-b border-r border-dashed border-white/20 p-7 transition-colors duration-500 hover:bg-white/[0.035]">
              <div className="mb-10 flex items-center justify-between">
                <AppIcon name={c.icon} size={30} strokeWidth={1.3} className="text-white transition duration-500 group-hover:-translate-y-1 group-hover:text-accent group-hover:drop-shadow-[0_0_10px_var(--accent)]" />
                <span className="font-mono text-[11px] text-white/30">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="font-pixel text-lg uppercase leading-snug">{tr(c.title)}</h3>
              <p className="mt-3 text-sm text-white/50">{tr(c.desc)}</p>
              <span className="absolute bottom-0 left-0 h-px w-0 bg-accent shadow-[0_0_10px_var(--accent)] transition-all duration-700 group-hover:w-full" aria-hidden />
            </Reveal>
          ))}
          <div className="hidden border-b border-r border-dashed border-white/20 lg:block"><SpinCube /></div>
        </div>
      </div>
    </section>
  );
}
