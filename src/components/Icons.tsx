import { Mail, Sparkles, Code2, Bug, Gamepad2, GraduationCap, Palette, Globe, Cpu, Workflow, Boxes, Brain, ShieldCheck, Link as LinkIcon, type LucideProps } from "lucide-react";
import type { ComponentType } from "react";
import { brandPaths } from "../data/brandPaths";

export const iconMap: Record<string, ComponentType<LucideProps>> = {
  sparkles: Sparkles, code: Code2, bug: Bug, gamepad: Gamepad2, graduation: GraduationCap, palette: Palette,
  globe: Globe, cpu: Cpu, workflow: Workflow, boxes: Boxes, brain: Brain, shield: ShieldCheck,
};
export const iconKeys = Object.keys(iconMap);

export function AppIcon({ name, ...p }: { name: string } & LucideProps) {
  const C = iconMap[name] || Sparkles;
  return <C {...p} />;
}

/** Recognisable brand icons. Paths come from simple-icons (CC0); Lolzteam is a hand-drawn mark. */
export function BrandIcon({ k, size = 28, className = "" }: { k: string; size?: number; className?: string }) {
  if (k === "email") return <Mail size={size} className={className} strokeWidth={1.6} aria-hidden />;
  if (k === "other") return <LinkIcon size={size} className={className} strokeWidth={1.6} aria-hidden />;
  if (k === "lolz") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
        <path d="M12 1.5 21.2 6.75v10.5L12 22.5 2.8 17.25V6.75L12 1.5Zm0 2.3L4.8 7.9v8.2l7.2 4.1 7.2-4.1V7.9L12 3.8Z" />
        <path d="M9 7.2h2.2v7.6h4.4V17H9V7.2Z" />
      </svg>
    );
  }
  const d = brandPaths[k];
  if (!d) return <LinkIcon size={size} className={className} aria-hidden />;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d={d} />
    </svg>
  );
}
