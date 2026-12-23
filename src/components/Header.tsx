import { useEffect, useState } from "react";
import { useLang } from "../i18n";
import { useContent } from "../content";
import { goTo, sections } from "../data/sections";

export function Header() {
  const { t, lang, setLang, available } = useLang();
  const { content } = useContent();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState("home");

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 20);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setProgress(max > 0 ? y / max : 0);
        let cur = "home";
        for (const s of sections) {
          const el = document.getElementById(s.id);
          if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = s.id;
        }
        setCurrent(cur);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const nav = (id: string) => {
    setOpen(false);
    setTimeout(() => goTo(id), open ? 60 : 0);
  };

  const quick = ["about", "path", "projects", "team", "online"];

  return (
    <>
      <a href="#about" onClick={(e) => { e.preventDefault(); nav("about"); }} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-white focus:px-3 focus:py-2 focus:text-black">
        {t("nav.skip")}
      </a>
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled || open ? "bg-black/80 backdrop-blur-md" : ""} ${scrolled ? "border-b border-dashed border-white/15" : ""}`}>
        <div className="wrap flex h-[68px] items-center justify-between gap-4">
          <a href="#home" onClick={(e) => { e.preventDefault(); nav("home"); }} className="font-pixel text-2xl leading-none tracking-wider text-white transition hover:text-accent" aria-label="OLEZHATG — home">
            {content.hero.name || "OLEZHATG"}
          </a>
          <nav className="hidden items-center gap-7 lg:flex" aria-label={t("nav.sections")}>
            {quick.map((id) => {
              const s = sections.find((x) => x.id === id)!;
              return (
                <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); nav(id); }} className={`text-[12px] uppercase tracking-[0.16em] transition hover:text-accent ${current === id ? "text-accent" : "text-white/65"}`}>
                  {t(s.key)}
                </a>
              );
            })}
          </nav>
          <div className="flex items-center gap-4 sm:gap-6">
            {available.length > 1 && (
              <div role="group" aria-label={t("lang.switch")} className="flex border border-white/30 font-mono text-[11px]">
                {available.map((l) => (
                  <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={`px-2.5 py-1.5 uppercase tracking-widest transition ${lang === l ? "bg-white text-black" : "text-white/70 hover:text-accent"}`}>
                    {l}
                  </button>
                ))}
              </div>
            )}
            <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")} className="group flex items-center gap-3 text-[12px] tracking-[0.2em] text-white transition hover:text-accent">
              <span className="hidden sm:inline">{open ? t("nav.close") : t("nav.menu")}</span>
              <span className="relative block h-[14px] w-8" aria-hidden>
                <span className={`absolute right-0 h-[2px] bg-current transition-all duration-300 ${open ? "top-[6px] w-8 rotate-45" : "top-0 w-8"}`} />
                <span className={`absolute right-0 top-[6px] h-[2px] bg-current transition-all duration-300 ${open ? "w-0 opacity-0" : "w-5 group-hover:w-8"}`} />
                <span className={`absolute right-0 h-[2px] bg-current transition-all duration-300 ${open ? "top-[6px] w-8 -rotate-45" : "top-[12px] w-8"}`} />
              </span>
            </button>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-px bg-transparent" aria-hidden>
          <div className="h-px origin-left bg-accent shadow-[0_0_10px_var(--accent)]" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </header>

      <div className={`fixed inset-0 z-40 bg-black/95 backdrop-blur-xl transition-all duration-500 ${open ? "visible opacity-100" : "invisible opacity-0"}`} aria-hidden={!open}>
        <div className="wrap flex h-full flex-col justify-center pt-20">
          <nav aria-label={t("nav.sections")} className="grid gap-x-12 gap-y-2 sm:grid-cols-2">
            {sections.map((s, i) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                tabIndex={open ? 0 : -1}
                onClick={(e) => { e.preventDefault(); nav(s.id); }}
                className={`menu-link flex items-baseline gap-4 py-1 ${current === s.id ? "cur" : ""}`}
                style={{ transitionDelay: open ? `${i * 25}ms` : "0ms" }}
              >
                <span className="font-mono text-xs text-white/30">{String(i).padStart(2, "0")}</span>
                {t(s.key)}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
