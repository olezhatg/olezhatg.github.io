import { ArrowUp } from "lucide-react";
import { useLang } from "../i18n";
import { safeUrl, useContent } from "../content";
import { goTo, sections } from "../data/sections";

export function Footer() {
  const { t } = useLang();
  const { content } = useContent();
  const socials = content.socials.filter((s) => s.enabled);
  const links = socials.filter((s) => safeUrl(s.url) && s.key !== "email" && s.key !== "telegram");
  const contacts = socials.filter((s) => s.primary);
  const nav = ["about", "learning", "path", "projects", "team", "terminal", "online"];

  return (
    <footer className="relative border-t border-dashed border-white/20 bg-black/60 backdrop-blur-sm">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <div className="font-pixel text-3xl">{content.hero.name || "OLEZHATG"}</div>
          <p className="mt-3 max-w-[28ch] text-sm text-white/45">{t("footer.tag")}</p>
          <button onClick={() => goTo("home")} className="btn mt-6 !px-4 !py-2.5 !text-[11px]"><ArrowUp size={13} /> {t("footer.top")}</button>
        </div>
        <nav aria-label={t("footer.sections")}>
          <h2 className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">{t("footer.sections")}</h2>
          <ul className="space-y-2 text-sm">
            {nav.map((id) => {
              const s = sections.find((x) => x.id === id)!;
              return <li key={id}><a href={`#${id}`} onClick={(e) => { e.preventDefault(); goTo(id); }} className="link-u">{t(s.key)}</a></li>;
            })}
          </ul>
        </nav>
        <nav aria-label={t("footer.social")}>
          <h2 className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">{t("footer.social")}</h2>
          <ul className="space-y-2 text-sm">
            {links.map((s) => <li key={s.id}><a href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer" className="link-u">{s.label}</a></li>)}
          </ul>
        </nav>
        <div>
          <h2 className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">{t("footer.contacts")}</h2>
          <ul className="space-y-2 text-sm">
            {contacts.map((s) => {
              const u = safeUrl(s.url);
              const ext = u && !u.startsWith("mailto:");
              return <li key={s.id}>{u ? <a href={u} {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="link-u break-all">{s.value}</a> : <span className="text-white/60">{s.value}</span>}</li>;
            })}
          </ul>
        </div>
      </div>
      <div className="border-t border-dashed border-white/15 py-6">
        <p className="wrap text-center text-[11px] leading-relaxed text-white/40">{t("footer.copy")}</p>
      </div>
    </footer>
  );
}
