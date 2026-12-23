import { useLang, type TKey } from "../i18n";
import { useCountUp, useInView } from "../lib/hooks";
import { SectionHead } from "./SectionHead";

// Only confirmed facts: age, number of learning directions, one main goal, age when the interest began.
const facts: { value: number; label: TKey }[] = [
  { value: 18, label: "stats.age" },
  { value: 4, label: "stats.directions" },
  { value: 1, label: "stats.goal" },
  { value: 9, label: "stats.since" },
];

function Fact({ value, label, i }: { value: number; label: string; i: number }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const v = useCountUp(value, seen, 1400 + i * 200);
  return (
    <div ref={ref} className={`reveal ${seen ? "in" : ""} px-4 py-10 text-center ${i ? "md:border-l md:border-dashed md:border-white/20" : ""} ${i % 2 ? "border-l border-dashed border-white/20 md:border-l" : ""}`} style={{ ["--d" as string]: `${i * 120}ms` }}>
      <div className="stat-num text-white" style={{ textShadow: seen ? "0 0 30px color-mix(in srgb, var(--accent) 35%, transparent)" : "none" }} aria-label={String(value)}>{v}</div>
      <div className="mx-auto mt-4 max-w-[16ch] text-sm text-white/50">{label}</div>
    </div>
  );
}

export function Stats() {
  const { t } = useLang();
  return (
    <section id="stats" className="section" aria-labelledby="stats-title">
      <div className="wrap">
        <SectionHead id="stats-title" eyebrow={t("stats.eyebrow")} title={t("stats.title")} small />
        <div className="grid grid-cols-2 border-y border-dashed border-white/20 md:grid-cols-4">
          {facts.map((f, i) => <Fact key={f.label} value={f.value} label={t(f.label)} i={i} />)}
        </div>
      </div>
    </section>
  );
}
