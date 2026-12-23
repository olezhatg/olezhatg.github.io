import type { ReactNode } from "react";
import { Reveal } from "../lib/hooks";

export function SectionHead({ id, eyebrow, title, intro, small }: { id?: string; eyebrow: string; title: string; intro?: ReactNode; small?: boolean }) {
  return (
    <div className="mb-12 md:mb-16">
      <Reveal as="p" className="eyebrow mb-5">{eyebrow}</Reveal>
      <Reveal as="h2" id={id} delay={80} className={`h-pixel ${small ? "sm" : ""}`}>{title}</Reveal>
      {intro && <Reveal as="p" delay={160} className="lead mt-6">{intro}</Reveal>}
    </div>
  );
}
