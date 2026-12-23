export type Lang = "ru" | "en";
export type L = { ru: string; en: string };

export type Appearance = {
  accent: string;
  glow: number; // 0..1
  codeRain: boolean;
  particles: boolean;
  scanlines: boolean;
  customCursor: boolean;
  hero3d: boolean;
  pixelFont: boolean;
};

export type Settings = {
  siteTitle: L;
  siteDescription: L;
  languages: { ru: boolean; en: boolean };
  defaultLang: Lang;
  appearance: Appearance;
};

export type Hero = { name: string; tagline: L; description: L; scrollHint: L; bgImage: string };
export type AboutCard = { id: string; icon: string; title: L; desc: L };
export type About = { title: L; paragraphs: { id: string; text: L }[]; cards: AboutCard[]; image: string };
export type TimelineEvent = { id: string; date: L; title: L; text: L; highlight?: boolean };
export type Team = {
  text: L; // paragraphs separated by blank line
  roles: { id: string; title: L; desc: L }[];
  requirements: { id: string; text: L }[];
};
export type Quote = { id: string; name: string; photo: string; desc: L; quote: L; source?: string };
export type SocialKey = "lolz" | "github" | "telegram" | "discord" | "steam" | "tiktok" | "twitch" | "email" | "other";
export type Social = { id: string; key: SocialKey; label: string; value: string; url: string; enabled: boolean; primary?: boolean };

export type ProjectStatus = "in-progress" | "released" | "paused" | "archived";
export type Project = {
  id: string;
  title: string;
  description: string;
  category: string;
  cover: string;
  technologies: string[];
  links: { label: string; url: string }[];
  status: ProjectStatus;
  createdAt: string;
};

export type Content = {
  settings: Settings;
  hero: Hero;
  about: About;
  timeline: TimelineEvent[];
  team: Team;
  quotes: Quote[];
  socials: Social[];
  projects: Project[];
};

export type SectionName = "settings" | "hero" | "about" | "timeline" | "team" | "quotes" | "socials";
