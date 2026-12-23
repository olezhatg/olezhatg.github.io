import { useMemo, useState } from "react";
import { ArrowUpRight, FolderOpen } from "lucide-react";
import { useLang } from "../i18n";
import { resolveImage, safeUrl, useContent } from "../content";
import { Reveal } from "../lib/hooks";
import { Tilt } from "./Tilt";
import { SectionHead } from "./SectionHead";

const statusColor: Record<string, string> = {
  "in-progress": "bg-amber-300", released: "bg-accent", paused: "bg-white/50", archived: "bg-white/25",
};

export function Projects() {
  const { t, lang } = useLang();
  const { projects } = useContent().content;
  const [cat, setCat] = useState("");
  const cats = useMemo(() => Array.from(new Set(projects.map((p) => p.category).filter(Boolean))), [projects]);
  const list = cat ? projects.filter((p) => p.category === cat) : projects;
  const fmt = (d: string) => {
    const dt = new Date(d);
    return Number.isNaN(dt.getTime()) ? d : new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-US", { year: "numeric", month: "long", day: "numeric" }).format(dt);
  };

  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="wrap">
        <SectionHead id="projects-title" eyebrow={t("projects.eyebrow")} title={t("projects.title")} />
        {projects.length === 0 ? (
          <Reveal className="flex items-center gap-4 border border-dashed border-white/20 px-6 py-5 text-sm text-white/50">
            <FolderOpen size={20} strokeWidth={1.4} className="shrink-0" /> {t("projects.empty")}
          </Reveal>
        ) : (
          <>
            {cats.length > 1 && (
              <div className="mb-8 flex flex-wrap gap-2">
                {["", ...cats].map((c) => (
                  <button key={c || "all"} onClick={() => setCat(c)} aria-pressed={cat === c} className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest transition ${cat === c ? "border-accent text-accent" : "border-white/25 text-white/55 hover:text-white"}`}>
                    {c || t("projects.all")}
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" style={{ perspective: 1200 }}>
              {list.map((p, i) => {
                const cover = resolveImage(p.cover);
                return (
                  <Reveal key={p.id} delay={(i % 3) * 100}>
                    <Tilt className="card group flex h-full flex-col">
                      <div className="pop-sm relative aspect-[16/10] overflow-hidden border-b border-dashed border-white/20 bg-white/[0.03]">
                        {cover ? (
                          <img src={cover} alt={p.title} loading="lazy" decoding="async" className="h-full w-full object-cover grayscale transition duration-700 group-hover:scale-105 group-hover:grayscale-0" />
                        ) : (
                          <div className="grid h-full place-items-center font-pixel text-5xl text-white/10">{p.title.slice(0, 2).toUpperCase()}</div>
                        )}
                        <span className="absolute left-3 top-3 flex items-center gap-2 bg-black/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest backdrop-blur">
                          <i className={`inline-block h-1.5 w-1.5 rounded-full ${statusColor[p.status] || "bg-white/40"}`} /> {t(`status.${p.status}` as "status.released")}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-6">
                        {p.category && <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">{p.category}</div>}
                        <h3 className="pop mt-2 font-pixel text-2xl uppercase leading-tight">{p.title}</h3>
                        {p.description && <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-white/55">{p.description}</p>}
                        {p.technologies.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5" aria-label={t("projects.tech")}>
                            {p.technologies.map((x) => <span key={x} className="chip">{x}</span>)}
                          </div>
                        )}
                        <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                          {p.links.map((l) => {
                            const u = safeUrl(l.url);
                            return u ? (
                              <a key={l.url} href={u} target="_blank" rel="noopener noreferrer" className="btn !px-4 !py-2.5 !text-[11px]">
                                {l.label || t("projects.open")} <ArrowUpRight size={12} />
                              </a>
                            ) : null;
                          })}
                          <span className="ml-auto font-mono text-[11px] text-white/35">{t("projects.created")}: {fmt(p.createdAt)}</span>
                        </div>
                      </div>
                    </Tilt>
                  </Reveal>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
