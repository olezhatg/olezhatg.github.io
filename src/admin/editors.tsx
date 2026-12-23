import { useState, type ReactNode } from "react";
import { Plus, Save, RotateCcw, Trash2, Pencil, X } from "lucide-react";
import { api } from "../lib/api";
import { defaults } from "../data/defaults";
import { resolveImage } from "../content";
import { iconKeys } from "../components/Icons";
import type { About, Hero, Project, ProjectStatus, Quote, SectionName, Settings, Social, SocialKey, Team, TimelineEvent } from "../types";
import { Area, Field, ImageField, LField, ListEditor, Panel, Toggle, errText, uid, useAdminUi } from "./ui";

/* Generic editor for one content section: draft state, save to server, reset to defaults. */
function SectionEditor<T>({ section, title, initial, fallback, onSaved, validate, children }: {
  section: SectionName; title: string; initial: T; fallback: T; onSaved: () => Promise<void>; validate?: (d: T) => string | null;
  children: (d: T, set: (d: T) => void) => ReactNode;
}) {
  const { toast, confirm } = useAdminUi();
  const [draft, setDraft] = useState<T>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== saved;

  const save = async () => {
    const problem = validate?.(draft);
    if (problem) return toast("err", problem);
    setBusy(true);
    try {
      await api(`/api/admin/content/${section}`, { method: "PUT", json: draft });
      setSaved(JSON.stringify(draft));
      await onSaved();
      toast("ok", "Изменения сохранены и уже отображаются на сайте");
    } catch (e) {
      toast("err", `Не удалось сохранить: ${errText(e)}`);
    } finally {
      setBusy(false);
    }
  };
  const reset = async () => {
    if (!(await confirm("Сбросить раздел к стандартному содержимому? Все ваши правки в этом разделе будут удалены.", "Сбросить"))) return;
    setBusy(true);
    try {
      await api(`/api/admin/content/${section}`, { method: "DELETE" });
      setDraft(fallback);
      setSaved(JSON.stringify(fallback));
      await onSaved();
      toast("ok", "Раздел сброшен к стандартному содержимому");
    } catch (e) {
      toast("err", errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={title} actions={<button className="btn !px-3 !py-2 !text-[11px]" onClick={reset} disabled={busy}><RotateCcw size={13} /> Сбросить</button>}>
      {children(draft, setDraft)}
      <div className="sticky bottom-0 -mx-5 -mb-5 flex items-center gap-4 border-t border-dashed border-white/20 bg-black/95 px-5 py-3 backdrop-blur">
        <button className="btn btn-solid !py-2.5 !text-[11px]" onClick={save} disabled={busy || !dirty}><Save size={14} /> {busy ? "Сохранение…" : "Сохранить"}</button>
        <span className={`text-xs ${dirty ? "text-amber-300" : "text-white/35"}`}>{dirty ? "Есть несохранённые изменения" : "Все изменения сохранены"}</span>
      </div>
    </Panel>
  );
}

type P = { onSaved: () => Promise<void> };

export function HeroEditor({ initial, onSaved }: P & { initial: Hero }) {
  return (
    <SectionEditor section="hero" title="Главная страница" initial={initial} fallback={defaults.hero} onSaved={onSaved}>
      {(d, set) => (
        <>
          <Field label="Название (крупный логотип)" value={d.name} onChange={(v) => set({ ...d, name: v })} maxLength={20} hint="Отображается в шапке и в главном заголовке." />
          <LField label="Подпись под названием" value={d.tagline} onChange={(v) => set({ ...d, tagline: v })} />
          <LField label="Описание" value={d.description} onChange={(v) => set({ ...d, description: v })} multiline rows={3} />
          <LField label="Подсказка о прокрутке" value={d.scrollHint} onChange={(v) => set({ ...d, scrollHint: v })} />
          <ImageField label="Фоновое изображение главного экрана" value={d.bgImage} onChange={(v) => set({ ...d, bgImage: v })} hint="Показывается в чёрно-белом виде с низкой яркостью." />
        </>
      )}
    </SectionEditor>
  );
}

export function AboutEditor({ initial, onSaved }: P & { initial: About }) {
  return (
    <SectionEditor section="about" title="Информация обо мне" initial={initial} fallback={defaults.about} onSaved={onSaved}>
      {(d, set) => (
        <>
          <LField label="Заголовок раздела" value={d.title} onChange={(v) => set({ ...d, title: v })} />
          <ImageField label="Изображение (необязательно)" value={d.image} onChange={(v) => set({ ...d, image: v })} />
          <h3 className="pt-2 font-mono text-xs uppercase tracking-widest text-accent">Текст</h3>
          <ListEditor items={d.paragraphs} onChange={(paragraphs) => set({ ...d, paragraphs })} addLabel="Добавить абзац" create={() => ({ id: uid(), text: { ru: "", en: "" } })}
            title={(p) => p.text.ru.slice(0, 60)} render={(p, up) => <LField label="Абзац" value={p.text} onChange={(text) => up({ text })} multiline rows={4} />} />
          <h3 className="pt-2 font-mono text-xs uppercase tracking-widest text-accent">Карточки направлений</h3>
          <ListEditor items={d.cards} onChange={(cards) => set({ ...d, cards })} addLabel="Добавить карточку" create={() => ({ id: uid(), icon: "sparkles", title: { ru: "", en: "" }, desc: { ru: "", en: "" } })}
            title={(c) => c.title.ru} render={(c, up) => (
              <>
                <LField label="Название" value={c.title} onChange={(title) => up({ title })} />
                <LField label="Описание" value={c.desc} onChange={(desc) => up({ desc })} />
                <div className="max-w-xs">
                  <label className="lbl" htmlFor={`ic-${c.id}`}>Иконка</label>
                  <select id={`ic-${c.id}`} value={c.icon} onChange={(e) => up({ icon: e.target.value })}>{iconKeys.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                </div>
              </>
            )} />
        </>
      )}
    </SectionEditor>
  );
}

export function TimelineEditor({ initial, onSaved }: P & { initial: TimelineEvent[] }) {
  return (
    <SectionEditor section="timeline" title="Временная шкала" initial={initial} fallback={defaults.timeline} onSaved={onSaved}
      validate={(d) => (d.length === 0 ? "Добавьте хотя бы одно событие" : null)}>
      {(d, set) => (
        <ListEditor<TimelineEvent> items={d} onChange={set} addLabel="Добавить событие" create={() => ({ id: uid(), date: { ru: "", en: "" }, title: { ru: "", en: "" }, text: { ru: "", en: "" } })}
          title={(e) => `${e.date.ru} — ${e.title.ru}`} render={(e, up) => (
            <>
              <LField label="Дата / возраст" value={e.date} onChange={(date) => up({ date })} />
              <LField label="Заголовок" value={e.title} onChange={(title) => up({ title })} />
              <LField label="Описание" value={e.text} onChange={(text) => up({ text })} multiline rows={4} />
              <Toggle label="Выделить особо (эффектная карточка)" checked={!!e.highlight} onChange={(highlight) => up({ highlight })} />
            </>
          )} />
      )}
    </SectionEditor>
  );
}

export function TeamEditor({ initial, onSaved }: P & { initial: Team }) {
  return (
    <SectionEditor section="team" title="Команда" initial={initial} fallback={defaults.team} onSaved={onSaved}>
      {(d, set) => (
        <>
          <LField label="Описание команды" value={d.text} onChange={(text) => set({ ...d, text })} multiline rows={10} />
          <p className="-mt-3 text-xs text-white/35">Абзацы разделяйте пустой строкой.</p>
          <h3 className="pt-2 font-mono text-xs uppercase tracking-widest text-accent">Специальности</h3>
          <ListEditor items={d.roles} onChange={(roles) => set({ ...d, roles })} addLabel="Добавить специальность" create={() => ({ id: uid(), title: { ru: "", en: "" }, desc: { ru: "", en: "" } })}
            title={(r) => r.title.ru} render={(r, up) => (<><LField label="Название" value={r.title} onChange={(title) => up({ title })} /><LField label="Чем занимается" value={r.desc} onChange={(desc) => up({ desc })} multiline rows={3} /></>)} />
          <h3 className="pt-2 font-mono text-xs uppercase tracking-widest text-accent">Требования к кандидатам</h3>
          <ListEditor items={d.requirements} onChange={(requirements) => set({ ...d, requirements })} addLabel="Добавить требование" create={() => ({ id: uid(), text: { ru: "", en: "" } })}
            title={(r) => r.text.ru} render={(r, up) => <LField label="Требование" value={r.text} onChange={(text) => up({ text })} />} />
        </>
      )}
    </SectionEditor>
  );
}

export function QuotesEditor({ initial, onSaved }: P & { initial: Quote[] }) {
  return (
    <SectionEditor section="quotes" title="Цитаты" initial={initial} fallback={defaults.quotes} onSaved={onSaved}>
      {(d, set) => (
        <>
          <p className="border border-dashed border-amber-300/40 bg-amber-300/5 p-3 text-xs text-amber-100/80">Добавляйте только реальные цитаты с проверенной атрибуцией. Не приписывайте людям слова, которых они не говорили.</p>
          <ListEditor<Quote> items={d} onChange={set} addLabel="Добавить цитату" create={() => ({ id: uid(), name: "", photo: "", desc: { ru: "", en: "" }, quote: { ru: "", en: "" }, source: "" })}
            title={(q) => q.name} render={(q, up) => (
              <>
                <Field label="Имя и фамилия" value={q.name} onChange={(name) => up({ name })} />
                <ImageField label="Фотография" value={q.photo} onChange={(photo) => up({ photo })} hint={q.photo.startsWith("builtin:") ? "Используется встроенное фото. Загрузите файл, чтобы заменить." : undefined} />
                <LField label="Краткое описание достижений" value={q.desc} onChange={(desc) => up({ desc })} multiline rows={2} />
                <LField label="Цитата" value={q.quote} onChange={(quote) => up({ quote })} multiline rows={3} />
                <Field label="Источник (необязательно)" value={q.source || ""} onChange={(source) => up({ source })} placeholder="Например: Stanford, 2005" />
              </>
            )} />
        </>
      )}
    </SectionEditor>
  );
}

const SOCIAL_KEYS: SocialKey[] = ["telegram", "email", "github", "lolz", "discord", "steam", "tiktok", "twitch", "other"];
export function SocialsEditor({ initial, onSaved }: P & { initial: Social[] }) {
  return (
    <SectionEditor section="socials" title="Социальные сети и контакты" initial={initial} fallback={defaults.socials} onSaved={onSaved}>
      {(d, set) => (
        <ListEditor<Social> items={d} onChange={set} addLabel="Добавить контакт" create={() => ({ id: uid(), key: "other", label: "", value: "", url: "", enabled: true })}
          title={(s) => `${s.label}${s.enabled ? "" : " (скрыт)"}`} render={(s, up) => (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Название" value={s.label} onChange={(label) => up({ label })} />
                <div>
                  <label className="lbl" htmlFor={`k-${s.id}`}>Тип (иконка)</label>
                  <select id={`k-${s.id}`} value={s.key} onChange={(e) => up({ key: e.target.value as SocialKey })}>{SOCIAL_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}</select>
                </div>
                <Field label="Отображаемое значение" value={s.value} onChange={(value) => up({ value })} placeholder="@nickname / email" />
                <Field label="Ссылка" value={s.url} onChange={(url) => up({ url })} placeholder="https://…  или mailto:…  (пусто — текстовый контакт)" />
              </div>
              <div className="flex flex-wrap gap-8">
                <Toggle label="Показывать на сайте" checked={s.enabled} onChange={(enabled) => up({ enabled })} />
                <Toggle label="Основной способ связи" checked={!!s.primary} onChange={(primary) => up({ primary })} />
              </div>
            </>
          )} />
      )}
    </SectionEditor>
  );
}

export function SettingsEditor({ initial, onSaved }: P & { initial: Settings }) {
  return (
    <SectionEditor section="settings" title="Общие настройки" initial={initial} fallback={defaults.settings} onSaved={onSaved}
      validate={(d) => (!d.languages.ru && !d.languages.en ? "Должен быть включён хотя бы один язык" : !/^#[0-9a-f]{6}$/i.test(d.appearance.accent) ? "Цвет акцента должен быть в формате #RRGGBB" : null)}>
      {(d, set) => {
        const ap = d.appearance;
        const setAp = (patch: Partial<typeof ap>) => set({ ...d, appearance: { ...ap, ...patch } });
        return (
          <>
            <LField label="Название сайта (title)" value={d.siteTitle} onChange={(siteTitle) => set({ ...d, siteTitle })} />
            <LField label="Описание сайта (SEO)" value={d.siteDescription} onChange={(siteDescription) => set({ ...d, siteDescription })} multiline rows={3} />
            <h3 className="pt-2 font-mono text-xs uppercase tracking-widest text-accent">Языки</h3>
            <div className="flex flex-wrap items-end gap-8">
              <Toggle label="Русский (RU)" checked={d.languages.ru} onChange={(ru) => set({ ...d, languages: { ...d.languages, ru } })} />
              <Toggle label="English (EN)" checked={d.languages.en} onChange={(en) => set({ ...d, languages: { ...d.languages, en } })} />
              <div className="w-56">
                <label className="lbl" htmlFor="deflang">Язык по умолчанию</label>
                <select id="deflang" value={d.defaultLang} onChange={(e) => set({ ...d, defaultLang: e.target.value as "ru" | "en" })}><option value="ru">Русский</option><option value="en">English</option></select>
              </div>
            </div>
            <h3 className="pt-2 font-mono text-xs uppercase tracking-widest text-accent">Внешний вид</h3>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="lbl" htmlFor="accent">Акцентный цвет</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={/^#[0-9a-f]{6}$/i.test(ap.accent) ? ap.accent : "#00ff66"} onChange={(e) => setAp({ accent: e.target.value })} className="h-10 w-14 cursor-pointer border border-white/25 bg-black p-0" aria-label="Выбор цвета" />
                  <input id="accent" type="text" value={ap.accent} onChange={(e) => setAp({ accent: e.target.value })} maxLength={7} />
                </div>
              </div>
              <div>
                <label className="lbl" htmlFor="glow">Интенсивность свечения: {Math.round(ap.glow * 100)}%</label>
                <input id="glow" type="range" min={0} max={1} step={0.05} value={ap.glow} onChange={(e) => setAp({ glow: Number(e.target.value) })} className="w-full accent-[var(--accent)]" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Toggle label="Падающие строки кода" checked={ap.codeRain} onChange={(codeRain) => setAp({ codeRain })} />
              <Toggle label="Мерцающие частицы" checked={ap.particles} onChange={(particles) => setAp({ particles })} />
              <Toggle label="Эффект сканирования" checked={ap.scanlines} onChange={(scanlines) => setAp({ scanlines })} />
              <Toggle label="Кастомный курсор" checked={ap.customCursor} onChange={(customCursor) => setAp({ customCursor })} />
              <Toggle label="3D-сцена на главном экране" checked={ap.hero3d} onChange={(hero3d) => setAp({ hero3d })} />
              <Toggle label="Пиксельный шрифт заголовков" checked={ap.pixelFont} onChange={(pixelFont) => setAp({ pixelFont })} />
            </div>
          </>
        );
      }}
    </SectionEditor>
  );
}

export function PasswordPanel() {
  const { toast } = useAdminUi();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [rep, setRep] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 10) return toast("err", "Новый пароль — минимум 10 символов");
    if (next !== rep) return toast("err", "Пароли не совпадают");
    setBusy(true);
    try {
      await api("/api/admin/password", { method: "POST", json: { current: cur, next } });
      setCur(""); setNext(""); setRep("");
      toast("ok", "Пароль изменён. Остальные сессии завершены.");
    } catch (err) {
      toast("err", errText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title="Смена пароля">
      <form onSubmit={submit} className="grid max-w-xl gap-4">
        <Field label="Текущий пароль" type="password" value={cur} onChange={setCur} />
        <Field label="Новый пароль" type="password" value={next} onChange={setNext} hint="Минимум 10 символов" />
        <Field label="Повторите новый пароль" type="password" value={rep} onChange={setRep} />
        <div><button className="btn btn-solid !py-2.5 !text-[11px]" disabled={busy || !cur || !next}>Изменить пароль</button></div>
      </form>
    </Panel>
  );
}

/* ---------------- projects ---------------- */
type Draft = Omit<Project, "id"> & { id?: string };
const STATUS_LABEL: Record<ProjectStatus, string> = { "in-progress": "В разработке", released: "Выпущен", paused: "Приостановлен", archived: "В архиве" };
const emptyProject = (): Draft => ({ title: "", description: "", category: "", cover: "", technologies: [], links: [], status: "in-progress", createdAt: new Date().toISOString().slice(0, 10) });

export function ProjectsEditor({ projects, onSaved }: P & { projects: Project[] }) {
  const { toast, confirm } = useAdminUi();
  const [edit, setEdit] = useState<Draft | null>(null);
  const [techText, setTechText] = useState("");
  const [busy, setBusy] = useState(false);

  const open = (p: Draft) => { setEdit(p); setTechText(p.technologies.join(", ")); };
  const save = async () => {
    if (!edit) return;
    if (!edit.title.trim()) return toast("err", "Укажите название проекта");
    const body = { ...edit, technologies: techText.split(",").map((s) => s.trim()).filter(Boolean), links: edit.links.filter((l) => l.url.trim()) };
    setBusy(true);
    try {
      if (edit.id) await api(`/api/admin/projects/${edit.id}`, { method: "PUT", json: body });
      else await api("/api/admin/projects", { method: "POST", json: body });
      await onSaved();
      toast("ok", edit.id ? "Проект обновлён" : "Проект создан и опубликован на сайте");
      setEdit(null);
    } catch (e) {
      toast("err", `Не удалось сохранить проект: ${errText(e)}`);
    } finally {
      setBusy(false);
    }
  };
  const remove = async (p: Project) => {
    if (!(await confirm(`Удалить проект «${p.title}»? Это действие нельзя отменить.`))) return;
    try {
      await api(`/api/admin/projects/${p.id}`, { method: "DELETE" });
      await onSaved();
      toast("ok", "Проект удалён");
    } catch (e) {
      toast("err", errText(e));
    }
  };
  const cats = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));

  return (
    <Panel title="Проекты" actions={!edit && <button className="btn btn-solid !px-3 !py-2 !text-[11px]" onClick={() => open(emptyProject())}><Plus size={13} /> Новый проект</button>}>
      {edit ? (
        <div className="space-y-5">
          <h3 className="font-mono text-xs uppercase tracking-widest text-accent">{edit.id ? "Редактирование проекта" : "Новый проект"}</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Название *" value={edit.title} onChange={(title) => setEdit({ ...edit, title })} maxLength={120} />
            <div>
              <Field label="Категория" value={edit.category} onChange={(category) => setEdit({ ...edit, category })} maxLength={60} />
              {cats.length > 0 && <p className="mt-1 text-xs text-white/35">Уже есть: {cats.map((c) => (<button key={c} type="button" className="mr-2 underline hover:text-accent" onClick={() => setEdit({ ...edit, category: c })}>{c}</button>))}</p>}
            </div>
            <div>
              <label className="lbl" htmlFor="pst">Статус</label>
              <select id="pst" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as ProjectStatus })}>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </div>
            <Field label="Дата создания" type="date" value={edit.createdAt.slice(0, 10)} onChange={(createdAt) => setEdit({ ...edit, createdAt })} />
          </div>
          <Area label="Описание" value={edit.description} onChange={(description) => setEdit({ ...edit, description })} rows={5} />
          <Field label="Используемые технологии" value={techText} onChange={setTechText} placeholder="Python, JavaScript, Unity" hint="Через запятую" />
          <ImageField label="Обложка" value={edit.cover} onChange={(cover) => setEdit({ ...edit, cover })} />
          <div>
            <span className="lbl">Ссылки на проект</span>
            <div className="space-y-2">
              {edit.links.map((l, i) => (
                <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2">
                  <input type="text" aria-label="Название ссылки" placeholder="Название" value={l.label} onChange={(e) => setEdit({ ...edit, links: edit.links.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} />
                  <input type="url" aria-label="URL" placeholder="https://…" value={l.url} onChange={(e) => setEdit({ ...edit, links: edit.links.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)) })} />
                  <button type="button" className="p-2 text-red-300/70 hover:text-red-300" aria-label="Удалить ссылку" onClick={() => setEdit({ ...edit, links: edit.links.filter((_, k) => k !== i) })}><X size={16} /></button>
                </div>
              ))}
              <button type="button" className="btn !px-3 !py-2 !text-[11px]" onClick={() => setEdit({ ...edit, links: [...edit.links, { label: "", url: "" }] })}><Plus size={13} /> Добавить ссылку</button>
            </div>
          </div>
          <div className="flex gap-3 border-t border-dashed border-white/20 pt-4">
            <button className="btn btn-solid !py-2.5 !text-[11px]" onClick={save} disabled={busy}><Save size={14} /> {busy ? "Сохранение…" : "Сохранить проект"}</button>
            <button className="btn !py-2.5 !text-[11px]" onClick={() => setEdit(null)} disabled={busy}>Отмена</button>
          </div>
        </div>
      ) : projects.length === 0 ? (
        <p className="text-sm text-white/50">Проектов пока нет. Нажмите «Новый проект», чтобы добавить первый — он сразу появится на сайте.</p>
      ) : (
        <ul className="divide-y divide-dashed divide-white/15">
          {projects.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 py-3">
              <div className="h-14 w-20 shrink-0 overflow-hidden border border-white/20 bg-black">{resolveImage(p.cover) && <img src={resolveImage(p.cover)} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{p.title}</div>
                <div className="text-xs text-white/45">{[p.category, STATUS_LABEL[p.status], p.createdAt.slice(0, 10)].filter(Boolean).join(" · ")}</div>
              </div>
              <button className="btn !px-3 !py-2 !text-[11px]" onClick={() => open(p)}><Pencil size={13} /> Изменить</button>
              <button className="btn !border-red-400/60 !px-3 !py-2 !text-[11px] !text-red-300" onClick={() => remove(p)}><Trash2 size={13} /> Удалить</button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
