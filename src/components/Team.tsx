import { Check, Code2, Palette, Bug, Gamepad2, ArrowUpRight } from "lucide-react";
import { useLang } from "../i18n";
import { safeUrl, useContent } from "../content";
import { Reveal } from "../lib/hooks";
import { Tilt } from "./Tilt";
import { SectionHead } from "./SectionHead";

export const TEAM_TELEGRAM = "https://t.me/olezatg";
const roleIcons = [Code2, Palette, Bug, Gamepad2];

export function Team() {
  const { t, tr } = useLang();
  const { team, socials } = useContent().content;
  const tg = safeUrl(socials.find((s) => s.key === "telegram")?.url) || TEAM_TELEGRAM;
  const paragraphs = tr(team.text).split(/\n\s*\n/).filter(Boolean);

  return (
    <section id="team" className="section" aria-labelledby="team-title">
      <div className="wrap">
        <SectionHead id="team-title" eyebrow={t("team.eyebrow")} title={t("team.title")} />
        <div className="grid gap-14 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div className="space-y-6 text-[15px] leading-relaxed text-white/65 sm:text-lg">
            {paragraphs.map((p, i) => (
              <Reveal as="p" key={i} delay={i * 100} className={i === 0 ? "text-[clamp(1.15rem,2.3vw,1.7rem)] font-semibold leading-snug tracking-tight text-white" : ""}>{p}</Reveal>
            ))}
          </div>
          <Reveal delay={120}>
            <div className="card p-7">
              <h3 className="mb-5 font-mono text-xs uppercase tracking-[0.25em] text-accent">{t("team.req")}</h3>
              <ul className="space-y-3.5">
                {team.requirements.map((r) => (
                  <li key={r.id} className="flex items-start gap-3 text-[15px] text-white/80">
                    <Check size={16} className="mt-1 shrink-0 text-accent" /> {tr(r.text)}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal as="h3" className="mt-20 mb-8 font-mono text-xs uppercase tracking-[0.25em] text-white/45">— {t("team.looking")}</Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" style={{ perspective: 1200 }}>
          {team.roles.map((r, i) => {
            const Ico = roleIcons[i % roleIcons.length];
            return (
              <Reveal key={r.id} delay={i * 90}>
                <Tilt className="card h-full p-7">
                  <div className="pop-sm icon-box mb-8"><Ico size={22} strokeWidth={1.5} /></div>
                  <h4 className="pop font-pixel text-xl uppercase">{tr(r.title)}</h4>
                  <p className="pop-sm mt-3 text-sm leading-relaxed text-white/55">{tr(r.desc)}</p>
                </Tilt>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-16 flex flex-col items-center gap-4 border border-dashed border-white/25 px-6 py-14 text-center md:py-20">
          <a href={tg} target="_blank" rel="noopener noreferrer" className="btn btn-solid btn-lg font-pixel !text-[clamp(1.1rem,2.6vw,1.8rem)] !tracking-[0.08em]">
            {t("team.cta")} <ArrowUpRight size={22} />
          </a>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/40">{t("team.ctaNote")}</span>
        </Reveal>
      </div>
    </section>
  );
}
