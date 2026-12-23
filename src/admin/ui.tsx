import { createContext, useCallback, useContext, useId, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Plus, Trash2, Upload, X, XCircle } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { resolveImage } from "../content";
import type { L } from "../types";

export const uid = () => (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10));

/* ---------------- toasts + confirm ---------------- */
type Toast = { id: number; kind: "ok" | "err"; text: string };
type Confirm = { text: string; confirmLabel: string; resolve: (v: boolean) => void };
const Ctx = createContext<{ toast: (kind: "ok" | "err", text: string) => void; confirm: (text: string, label?: string) => Promise<boolean> }>(null as never);
export const useAdminUi = () => useContext(Ctx);

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dlg, setDlg] = useState<Confirm | null>(null);
  const n = useRef(0);
  const toast = useCallback((kind: "ok" | "err", text: string) => {
    const id = ++n.current;
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "err" ? 7000 : 3200);
  }, []);
  const confirm = useCallback((text: string, confirmLabel = "Удалить") => new Promise<boolean>((resolve) => setDlg({ text, confirmLabel, resolve })), []);
  const close = (v: boolean) => { dlg?.resolve(v); setDlg(null); };
  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[300] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`slide-in flex items-start gap-3 border bg-black/95 px-4 py-3 text-sm backdrop-blur ${t.kind === "ok" ? "border-accent/60 text-white" : "border-red-400/60 text-red-200"}`} role={t.kind === "err" ? "alert" : "status"}>
            {t.kind === "ok" ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-accent" /> : <XCircle size={18} className="mt-0.5 shrink-0 text-red-400" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
      {dlg && (
        <div className="fixed inset-0 z-[310] grid place-items-center bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Подтверждение" onKeyDown={(e) => e.key === "Escape" && close(false)}>
          <div className="w-full max-w-md border border-white/25 bg-[#080808] p-6">
            <div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 shrink-0 text-amber-300" size={20} /><p className="text-[15px]">{dlg.text}</p></div>
            <div className="mt-6 flex justify-end gap-3">
              <button autoFocus className="btn !py-2.5" onClick={() => close(false)}>Отмена</button>
              <button className="btn !border-red-400 !py-2.5 !text-red-300 hover:!bg-red-500/10" onClick={() => close(true)}>{dlg.confirmLabel}</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

export const errText = (e: unknown) => (e instanceof ApiError || e instanceof Error ? e.message : "Неизвестная ошибка");

/* ---------------- form fields ---------------- */
export function Field({ label, value, onChange, type = "text", placeholder, hint, maxLength }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; hint?: string; maxLength?: number }) {
  const id = useId();
  return (
    <div>
      <label className="lbl" htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} placeholder={placeholder} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
      {hint && <p className="mt-1 text-xs text-white/35">{hint}</p>}
    </div>
  );
}
export function Area({ label, value, onChange, rows = 4, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label className="lbl" htmlFor={id}>{label}</label>
      <textarea id={id} value={value} rows={rows} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="mt-1 text-xs text-white/35">{hint}</p>}
    </div>
  );
}
/** Bilingual field (RU + EN). */
export function LField({ label, value, onChange, multiline, rows }: { label: string; value: L; onChange: (v: L) => void; multiline?: boolean; rows?: number }) {
  const v = value || { ru: "", en: "" };
  return (
    <fieldset className="border-0 p-0">
      <legend className="lbl">{label}</legend>
      <div className="grid gap-3 md:grid-cols-2">
        {(["ru", "en"] as const).map((l) => (
          <div key={l} className="relative">
            <span className="absolute right-2 top-2 z-10 font-mono text-[10px] uppercase text-accent/70">{l}</span>
            {multiline ? (
              <textarea aria-label={`${label} (${l.toUpperCase()})`} rows={rows || 4} value={v[l]} onChange={(e) => onChange({ ...v, [l]: e.target.value })} />
            ) : (
              <input type="text" aria-label={`${label} (${l.toUpperCase()})`} value={v[l]} onChange={(e) => onChange({ ...v, [l]: e.target.value })} />
            )}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="tgl flex items-center gap-3 text-sm">
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="tgl-track" aria-hidden />
      <span>{label}{hint && <span className="block text-xs text-white/35">{hint}</span>}</span>
    </label>
  );
}

export async function uploadImage(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error("Допустимы только JPG, PNG, WEBP и GIF");
  if (file.size > 4 * 1024 * 1024) throw new Error("Файл больше 4 МБ");
  const r = await api<{ url: string }>("/api/admin/upload", { method: "POST", body: file, headers: { "Content-Type": file.type } });
  return r.url;
}

export function ImageField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const { toast } = useAdminUi();
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const src = resolveImage(value);
  const pick = async (f?: File | null) => {
    if (!f) return;
    setBusy(true);
    try {
      onChange(await uploadImage(f));
      toast("ok", "Изображение загружено");
    } catch (e) {
      toast("err", errText(e));
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  };
  return (
    <div>
      <span className="lbl">{label}</span>
      <div className="flex flex-wrap items-start gap-4">
        <div className="grid h-24 w-36 shrink-0 place-items-center overflow-hidden border border-dashed border-white/25 bg-black text-[11px] text-white/30">
          {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : "нет изображения"}
        </div>
        <div className="min-w-[220px] flex-1 space-y-2">
          <input type="text" value={value} placeholder="https://… или /uploads/…" onChange={(e) => onChange(e.target.value)} aria-label={`${label}: ссылка`} />
          <div className="flex flex-wrap gap-2">
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" id={`f-${label}`} onChange={(e) => pick(e.target.files?.[0])} />
            <button type="button" className="btn !px-3 !py-2 !text-[11px]" disabled={busy} onClick={() => file.current?.click()}><Upload size={13} /> {busy ? "Загрузка…" : "Загрузить файл"}</button>
            {value && <button type="button" className="btn !px-3 !py-2 !text-[11px]" onClick={() => onChange("")}><X size={13} /> Убрать</button>}
          </div>
          {hint && <p className="text-xs text-white/35">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- list editor ---------------- */
export function ListEditor<T extends { id: string }>({ items, onChange, render, create, addLabel, title, min = 0 }: {
  items: T[]; onChange: (v: T[]) => void; render: (item: T, update: (patch: Partial<T>) => void, i: number) => ReactNode;
  create: () => T; addLabel: string; title: (item: T, i: number) => string; min?: number;
}) {
  const { confirm } = useAdminUi();
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const c = items.slice();
    [c[i], c[j]] = [c[j], c[i]];
    onChange(c);
  };
  return (
    <div className="space-y-4">
      {items.map((it, i) => (
        <div key={it.id} className="border border-white/15 bg-white/[0.02]">
          <div className="flex items-center gap-2 border-b border-dashed border-white/15 px-4 py-2">
            <span className="font-mono text-[11px] text-accent">{String(i + 1).padStart(2, "0")}</span>
            <span className="min-w-0 flex-1 truncate text-sm text-white/80">{title(it, i) || "—"}</span>
            <button type="button" className="p-1.5 text-white/50 hover:text-white disabled:opacity-20" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Вверх"><ArrowUp size={15} /></button>
            <button type="button" className="p-1.5 text-white/50 hover:text-white disabled:opacity-20" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Вниз"><ArrowDown size={15} /></button>
            <button type="button" className="p-1.5 text-red-300/70 hover:text-red-300 disabled:opacity-20" disabled={items.length <= min} aria-label="Удалить"
              onClick={async () => { if (await confirm(`Удалить элемент «${title(it, i) || i + 1}»? Изменение вступит в силу после сохранения.`)) onChange(items.filter((_, k) => k !== i)); }}>
              <Trash2 size={15} />
            </button>
          </div>
          <div className="space-y-4 p-4">{render(it, (patch) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x))), i)}</div>
        </div>
      ))}
      <button type="button" className="btn !py-2.5 !text-[11px]" onClick={() => onChange([...items, create()])}><Plus size={14} /> {addLabel}</button>
    </div>
  );
}

export function Panel({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="mb-8 border border-white/15">
      <div className="flex flex-wrap items-center gap-3 border-b border-dashed border-white/15 bg-white/[0.03] px-5 py-3">
        <h2 className="font-pixel text-lg uppercase tracking-wide">{title}</h2>
        <div className="ml-auto flex gap-2">{actions}</div>
      </div>
      <div className="space-y-5 p-5">{children}</div>
    </section>
  );
}
