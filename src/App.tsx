import { useEffect } from "react";
import { ContentProvider, useContent } from "./content";
import { LangProvider, useLang } from "./i18n";
import { BackgroundFX } from "./components/BackgroundFX";
import { Cursor } from "./components/Cursor";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { About } from "./components/About";
import { Learning } from "./components/Learning";
import { Timeline } from "./components/Timeline";
import { Philosophy } from "./components/Philosophy";
import { Create } from "./components/Create";
import { Projects } from "./components/Projects";
import { Team } from "./components/Team";
import { Quotes } from "./components/Quotes";
import { Terminal } from "./components/Terminal";
import { Playground } from "./components/Playground";
import { Socials } from "./components/Socials";
import { Stats } from "./components/Stats";
import { Footer } from "./components/Footer";

function Site() {
  const { content } = useContent();
  const { tr, lang } = useLang();
  const { appearance, siteTitle, siteDescription } = content.settings;

  useEffect(() => {
    const r = document.documentElement;
    r.style.setProperty("--accent", /^#[0-9a-f]{6}$/i.test(appearance.accent) ? appearance.accent : "#00ff66");
    r.style.setProperty("--glow", String(Math.max(0, Math.min(1, appearance.glow))));
    r.classList.toggle("no-pixel", !appearance.pixelFont);
  }, [appearance]);

  useEffect(() => {
    document.title = tr(siteTitle);
    const d = tr(siteDescription);
    for (const sel of ['meta[name="description"]', 'meta[property="og:description"]']) document.querySelector(sel)?.setAttribute("content", d);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", tr(siteTitle));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, siteTitle, siteDescription]);

  // jump to #hash target after the first render (e.g. when opening /#team)
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && !id.startsWith("/")) setTimeout(() => document.getElementById(id)?.scrollIntoView(), 300);
  }, []);

  return (
    <div className="relative min-h-screen bg-black text-white">
      <BackgroundFX accent={appearance.accent} rain={appearance.codeRain} particles={appearance.particles} />
      {appearance.scanlines && <div className="fx-scan" aria-hidden />}
      {appearance.customCursor && <Cursor />}
      <Header />
      <main className="relative z-10">
        <Hero />
        <About />
        <Learning />
        <Timeline />
        <Philosophy />
        <Create />
        <Projects />
        <Team />
        <Quotes />
        <Terminal />
        <Playground />
        <Socials />
        <Stats />
      </main>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <LangProvider>
        <Site />
      </LangProvider>
    </ContentProvider>
  );
}
