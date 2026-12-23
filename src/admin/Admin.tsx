import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ExternalLink, FolderKanban, Home, LogOut, MessageSquareQuote, Route, Settings as SettingsIcon, Share2, ShieldCheck, User, Users } from "lucide-react";
import { api, ApiError, setCsrf } from "../lib/api";
import { fetchContent } from "../content";
import { defaults } from "../data/defaults";
import type { Content } from "../types";
import { Field, UiProvider, errText, useAdminUi } from "./ui";
import { AboutEditor, HeroEditor, PasswordPanel, ProjectsEditor, QuotesEditor, SettingsEditor, SocialsEditor, TeamEditor, TimelineEditor } from "./editors";

type Status = { setupRequired: boolean; authenticated: boolean; username: string | null; csrf: string | null };
type Phase = "loading" | "offline" | "setup" | "login" | "ready";

const TABS = [
  { id: "hero", label: "Главная", icon: Home },
  { id: "about", label: "Обо мне", icon: User },
  { id: "projects", label: "Проекты", icon: FolderKanban },
  { id: "team", label: "Команда", icon: Users },
  { id: "quotes", label: "Цитаты", icon: MessageSquareQuote },
  { id: "socials", label: "Соцсети", icon: Share2 },
  { id: "timeline", label: "Шкала", icon: Route },
  { id: "settings", label: "Настройки", icon: SettingsIcon },
] as const;
type TabId = (typeof TABS)[number]["id"];

function AuthCard({ mode, onDone, error }: { mode: "setup" | "login"; onDone: (s: Status) => void; error?: string }) {
  const { toast } = useAdminUi();
  const [token, setToken] = useState("");
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [rep, setRep] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === "setup") {
      if (pass.length < 10) return toast("err", "Пароль — минимум 10 символов");
      if (pass !== rep) return toast("err", "Пароли не совпадают");
    }
    setBusy(true);
    try {
      if (mode === "setup") {
        await api("/api/admin/setup", { method: "POST", json: { token: token.trim(), username: user.trim(), password: pass } });
        toast("ok", "Администратор создан. Теперь войдите.");
      }
      const r = await api<{ csrf: string; username: string }>("/api/admin/login", { method: "POST", json: { username: user.trim(), password: pass } });
      setCsrf(r.csrf);
      onDone({ setupRequired: false, authenticated: true, username: r.username, csrf: r.csrf });
    } catch (err) {
      toast("err", errText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-md border border-white/20 bg-[#050505] p-8">
        <div className="mb-6 flex items-center gap-3"><ShieldCheck className="text-accent" /><h1 className="font-pixel text-2xl uppercase">{mode === "setup" ? "Первая настройка" : "Вход в админ-панель"}</h1></div>
        {error && <p className="mb-4 text-sm text-red-300">{error}</p>}
        {mode === "setup" && (
          <p className="mb-5 border border-dashed border-white/20 p-3 text-xs leading-relaxed text-white/55">
            Администратор ещё не создан. Одноразовый установочный токен выведен в консоль сервера при запуске (<code className="text-accent">node server/index.js</code>). Придумайте логин и надёжный пароль — по умолчанию паролей нет.
          </p>
        )}
        <div className="space-y-4">
          {mode === "setup" && <Field label="Установочный токен" value={token} onChange={setToken} />}
          <div>
            <label className="lbl" htmlFor="au">Логин</label>
            <input id="au" type="text" autoComplete="username" value={user} onChange={(e) => setUser(e.target.value)} required />
          </div>
          <div>
            <label className="lbl" htmlFor="ap">Пароль</label>
            <input id="ap" type="password" autoComplete={mode === "setup" ? "new-password" : "current-password"} value={pass} onChange={(e) => setPass(e.target.value)} required />
          </div>
          {mode === "setup" && (
            <div>
              <label className="lbl" htmlFor="ar">Повторите пароль</label>
              <input id="ar" type="password" autoComplete="new-password" value={rep} onChange={(e) => setRep(e.target.value)} required />
            </div>
          )}
        </div>
        <button className="btn btn-solid mt-7 w-full justify-center" disabled={busy}>{busy ? "Подождите…" : mode === "setup" ? "Создать администратора" : "Войти"}</button>
        <a href="/" className="link-u mt-5 inline-block text-xs">← На сайт</a>
      </form>
    </div>
  );
}

function Panel() {
  const { toast } = useAdminUi();
  const [tab, setTab] = useState<TabId>("hero");
  const [content, setContent] = useState<Content | null>(null);

  const reload = useCallback(async () => {
    const c = await fetchContent();
    if (c) setContent(c);
    else throw new Error("Не удалось загрузить содержимое сайта");
  }, []);
  useEffect(() => { reload().catch((e) => toast("err", errText(e))); }, [reload, toast]);

  if (!content) return <div className="p-8 font-mono text-sm text-white/50">Загрузка данных…</div>;
  const hide = (id: TabId) => (tab === id ? "" : "hidden");

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8">
      <nav className="sticky top-0 z-30 -mx-4 mb-8 flex gap-1 overflow-x-auto border-b border-dashed border-white/20 bg-black/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8" aria-label="Разделы админ-панели">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id} className={`flex shrink-0 items-center gap-2 border px-3.5 py-2 text-[12px] uppercase tracking-wider transition ${tab === t.id ? "border-accent bg-accent/10 text-accent" : "border-transparent text-white/55 hover:text-white"}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </nav>
      {/* All editors stay mounted so unsaved drafts survive tab switches */}
      <div className={hide("hero")}><HeroEditor initial={content.hero} onSaved={reload} /></div>
      <div className={hide("about")}><AboutEditor initial={content.about} onSaved={reload} /></div>
      <div className={hide("projects")}><ProjectsEditor projects={content.projects} onSaved={reload} /></div>
      <div className={hide("team")}><TeamEditor initial={content.team} onSaved={reload} /></div>
      <div className={hide("quotes")}><QuotesEditor initial={content.quotes} onSaved={reload} /></div>
      <div className={hide("socials")}><SocialsEditor initial={content.socials} onSaved={reload} /></div>
      <div className={hide("timeline")}><TimelineEditor initial={content.timeline} onSaved={reload} /></div>
      <div className={hide("settings")}>
        <SettingsEditor initial={content.settings} onSaved={reload} />
        <PasswordPanel />
      </div>
    </div>
  );
}

function Shell() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [user, setUser] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const { toast } = useAdminUi();

  const check = useCallback(async () => {
    try {
      const s = await api<Status>("/api/admin/status");
      setCsrf(s.csrf);
      setUser(s.username);
      setPhase(s.setupRequired ? "setup" : s.authenticated ? "ready" : "login");
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Ошибка соединения");
      setPhase("offline");
    }
  }, []);
  useEffect(() => { document.title = "Админ-панель — OLEZHATG"; check(); }, [check]);

  // A 401 anywhere means the session has expired
  useEffect(() => {
    const orig = window.fetch;
    window.fetch = async (...a) => {
      const r = await orig(...a);
      if (r.status === 401 && String(a[0]).includes("/api/admin/") && !String(a[0]).includes("/login")) { setPhase("login"); toast("err", "Сессия истекла. Войдите снова."); }
      return r;
    };
    return () => { window.fetch = orig; };
  }, [toast]);

  const logout = async () => {
    try { await api("/api/admin/logout", { method: "POST" }); } catch { /* ignore */ }
    setCsrf(null);
    setPhase("login");
  };

  if (phase === "loading") return <div className="p-8 font-mono text-sm text-white/50">Загрузка…</div>;
  if (phase === "offline")
    return (
      <div className="grid min-h-screen place-items-center p-4">
        <div className="w-full max-w-lg border border-red-400/40 bg-[#050505] p-8">
          <h1 className="font-pixel text-2xl uppercase">Сервер недоступен</h1>
          <p className="mt-4 text-sm text-white/65">{err}</p>
          <p className="mt-4 text-sm text-white/50">Админ-панель работает только вместе с backend-сервером (авторизация, база данных, загрузка файлов). Запустите:</p>
          <pre className="mt-3 overflow-x-auto border border-white/15 bg-black p-3 font-mono text-xs text-accent">npm run build{"\n"}node server/index.js</pre>
          <div className="mt-6 flex gap-3"><button className="btn !py-2.5" onClick={() => { setPhase("loading"); check(); }}>Повторить</button><a className="btn !py-2.5" href="/">На сайт</a></div>
        </div>
      </div>
    );
  if (phase === "setup") return <AuthCard mode="setup" onDone={() => { check(); }} />;
  if (phase === "login") return <AuthCard mode="login" onDone={(s) => { setUser(s.username); setPhase("ready"); }} />;

  return (
    <div className="min-h-screen">
      <header className="border-b border-dashed border-white/20">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-4 md:px-8">
          <span className="font-pixel text-2xl">OLEZHATG</span>
          <span className="border border-accent/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-accent">admin</span>
          <span className="ml-auto flex items-center gap-4 text-sm text-white/55"><User size={14} className="-mr-2" /> {user}</span>
          <a href="/" target="_blank" rel="noopener noreferrer" className="btn !px-3 !py-2 !text-[11px]"><ExternalLink size={13} /> Открыть сайт</a>
          <button onClick={logout} className="btn !px-3 !py-2 !text-[11px]"><LogOut size={13} /> Выйти</button>
        </div>
      </header>
      <Panel />
    </div>
  );
}

export default function Admin() {
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", "#00ff66");
    const m = document.querySelector('meta[name="robots"]') || Object.assign(document.createElement("meta"), { name: "robots" });
    m.setAttribute("content", "noindex,nofollow");
    document.head.appendChild(m);
  }, []);
  void defaults;
  return (
    <div className="adm min-h-screen bg-black text-white">
      <UiProvider>
        <Shell />
      </UiProvider>
    </div>
  );
}
