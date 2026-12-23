import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Content, Project } from "./types";
import { defaults } from "./data/defaults";

import steveJobs from "./assets/people/steve-jobs.jpg";
import billGates from "./assets/people/bill-gates.jpg";
import elonMusk from "./assets/people/elon-musk.jpg";
import linusTorvalds from "./assets/people/linus-torvalds.jpg";
import steveWozniak from "./assets/people/steve-wozniak.jpg";
import markZuckerberg from "./assets/people/mark-zuckerberg.jpg";
import alanTuring from "./assets/people/alan-turing.jpg";
import dennisRitchie from "./assets/people/dennis-ritchie.jpg";
import graceHopper from "./assets/people/grace-hopper.jpg";
import nikolaTesla from "./assets/people/nikola-tesla.jpg";

const builtin: Record<string, string> = {
  "steve-jobs": steveJobs, "bill-gates": billGates, "elon-musk": elonMusk, "linus-torvalds": linusTorvalds, "steve-wozniak": steveWozniak,
  "mark-zuckerberg": markZuckerberg, "alan-turing": alanTuring, "dennis-ritchie": dennisRitchie, "grace-hopper": graceHopper, "nikola-tesla": nikolaTesla,
};

/** Resolves stored image values: builtin:xxx → bundled asset, http(s)// and /uploads/ pass through, everything else is dropped. */
export function resolveImage(v: string | undefined): string {
  if (!v) return "";
  if (v.startsWith("builtin:")) return builtin[v.slice(8)] || "";
  if (/^https?:\/\//i.test(v) || v.startsWith("/uploads/")) return v;
  return "";
}
/** Only allow safe link protocols. */
export function safeUrl(v: string | undefined): string {
  if (!v) return "";
  return /^(https?:\/\/|mailto:)/i.test(v.trim()) ? v.trim() : "";
}

type Ctx = { content: Content; loaded: boolean; reload: () => Promise<void>; serverOnline: boolean };
const ContentCtx = createContext<Ctx>({ content: defaults, loaded: false, reload: async () => {}, serverOnline: false });

export function mergeContent(sections: Record<string, unknown> | undefined, projects: Project[] | undefined): Content {
  const s = sections || {};
  const settings = (s.settings || {}) as Partial<Content["settings"]>;
  return {
    ...defaults,
    ...(s as Partial<Content>),
    settings: {
      ...defaults.settings,
      ...settings,
      languages: { ...defaults.settings.languages, ...(settings.languages || {}) },
      appearance: { ...defaults.settings.appearance, ...(settings.appearance || {}) },
    },
    hero: { ...defaults.hero, ...((s.hero as object) || {}) },
    about: { ...defaults.about, ...((s.about as object) || {}) },
    team: { ...defaults.team, ...((s.team as object) || {}) },
    timeline: Array.isArray(s.timeline) ? (s.timeline as Content["timeline"]) : defaults.timeline,
    quotes: Array.isArray(s.quotes) ? (s.quotes as Content["quotes"]) : defaults.quotes,
    socials: Array.isArray(s.socials) ? (s.socials as Content["socials"]) : defaults.socials,
    projects: Array.isArray(projects) ? projects : [],
  };
}

export async function fetchContent(): Promise<Content | null> {
  try {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch("/api/content", { cache: "no-store", signal: ctrl.signal });
    clearTimeout(to);
    if (!res.ok) return null;
    const data = await res.json();
    return mergeContent(data.sections, data.projects);
  } catch {
    return null;
  }
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(defaults);
  const [loaded, setLoaded] = useState(false);
  const [serverOnline, setOnline] = useState(false);

  const reload = useCallback(async () => {
    const c = await fetchContent();
    if (c) {
      setContent(c);
      setOnline(true);
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(() => ({ content, loaded, reload, serverOnline }), [content, loaded, reload, serverOnline]);
  return <ContentCtx.Provider value={value}>{children}</ContentCtx.Provider>;
}

export const useContent = () => useContext(ContentCtx);
