import { useState } from "react";
import { ArrowUpRight, Copy, Check } from "lucide-react";
import { useLang } from "../i18n";
import { safeUrl, useContent } from "../content";
import { Reveal } from "../lib/hooks";
import { Tilt } from "./Tilt";
import { BrandIcon } from "./Icons";
import { SectionHead } from "./SectionHead";
import type { Social } from "../types";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyBtn({ text, label, doneLabel }: { text: string; label: string; doneLabel: string }) {
  const { t } = useLang();
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");
  return (
    <button
      type="button"
      className="btn !px-4 !py-2.5 !text-[11px]"
      onClick={async () => {
        setState((await copyText(text)) ? "ok" : "err");
        setTimeout(() => setState("idle"), 2000);
      }}
    >
      {state === "ok" ? <Check size={13} /> : <Copy size={13} />}
      <span aria-live="polite">{state === "ok" ? doneLabel : state === "err" ? t("online.copyFail") : label}</span>
    </button>
  );
}

function Card({ s, big }: { s: Social; big: boolean }) {
  const { t } = useLang();
  const url = safeUrl(s.url);
  const external = url && !url.startsWith("mailto:");
  const isEmail = s.key === "email";
  const isDiscord = s.key === "discord" && !url;

  return (
    <Tilt className={`card group h-full ${big ? "soc-primary p-8 sm:p-10" : "p-6"}`} max={big ? 6 : 10}>
      {big && <span className="absolute right-5 top-5 border border-accent/50 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-accent">{t("online.main")}</span>}
      <div className={`pop-sm icon-box ${big ? "mb-10 !h-20 !w-20" : "mb-6"}`}>
        <BrandIcon k={s.key} size={big ? 38 : 24} className="transition duration-500 group-hover:drop-shadow-[0_0_10px_var(--accent)]" />
      </div>
      <h3 className={`pop font-pixel uppercase ${big ? "text-3xl sm:text-4xl" : "text-xl"}`}>{s.label}</h3>
      <p className={`pop-sm mt-2 break-all font-mono ${big ? "text-base text-white/80" : "text-[13px] text-white/50"}`}>{s.value}</p>
      {isDiscord && <p className="mt-1 text-[11px] uppercase tracking-widest text-white/35">{t("online.discordNote")}</p>}
      <div className={`mt-6 flex flex-wrap gap-3 ${big ? "sm:mt-9" : ""}`}>
        {url && (
          <a href={url} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={`btn ${big ? "btn-solid" : ""} !px-4 !py-2.5 !text-[11px]`} aria-label={`${s.label}: ${t("online.open")}`}>
            {t("online.open")} <ArrowUpRight size={13} />
          </a>
        )}
        {isEmail && <CopyBtn text={s.value} label={t("online.copyEmail")} doneLabel={t("online.copied")} />}
        {isDiscord && <CopyBtn text={s.value} label={t("online.copyDiscord")} doneLabel={t("playground.copied")} />}
      </div>
    </Tilt>
  );
}

export function Socials() {
  const { t } = useLang();
  const { socials } = useContent().content;
  const list = socials.filter((s) => s.enabled);
  const main = list.filter((s) => s.primary);
  const rest = list.filter((s) => !s.primary);

  return (
    <section id="online" className="section" aria-labelledby="online-title">
      <div className="wrap">
        <SectionHead id="online-title" eyebrow={t("online.eyebrow")} title={t("online.title")} intro={t("online.intro")} />
        {main.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2" style={{ perspective: 1400 }}>
            {main.map((s, i) => <Reveal key={s.id} delay={i * 100}><Card s={s} big /></Reveal>)}
          </div>
        )}
        {rest.length > 0 && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" style={{ perspective: 1400 }}>
            {rest.map((s, i) => <Reveal key={s.id} delay={(i % 3) * 90}><Card s={s} big={false} /></Reveal>)}
          </div>
        )}
      </div>
    </section>
  );
}
