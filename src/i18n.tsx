import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { L, Lang } from "./types";
import { useContent } from "./content";

const ru = {
  "nav.home": "Главная", "nav.about": "Обо мне", "nav.learning": "Обучение", "nav.path": "Мой путь", "nav.philosophy": "Философия",
  "nav.create": "Что я создаю", "nav.projects": "Проекты", "nav.team": "Команда", "nav.quotes": "Цитаты", "nav.terminal": "Терминал",
  "nav.playground": "Редактор кода", "nav.online": "Контакты", "nav.stats": "Факты",
  "nav.menu": "МЕНЮ", "nav.close": "ЗАКРЫТЬ", "nav.openMenu": "Открыть меню", "nav.closeMenu": "Закрыть меню", "nav.sections": "Разделы сайта",
  "nav.skip": "Перейти к содержимому", "lang.switch": "Язык сайта",
  "hero.journey": "Мой путь", "hero.contact": "Связаться", "hero.desc": "Описание",
  "about.eyebrow": "01 / Обо мне", "about.directions": "Направления",
  "learning.eyebrow": "02 / Обучение", "learning.title": "ЧТО Я ИЗУЧАЮ", "learning.intro": "Четыре направления, в которых я развиваюсь прямо сейчас.",
  "path.eyebrow": "03 / История", "path.title": "МОЙ ПУТЬ", "path.intro": "От первого интереса к технологиям — до цели построить собственную команду.",
  "phil.eyebrow": "04 / Философия", "phil.title": "ДУМАЙ МАСШТАБНО. СОЗДАВАЙ ЕЩЁ БОЛЬШЕ.",
  "create.eyebrow": "05 / Деятельность", "create.title": "ЧТО Я СОЗДАЮ", "create.intro": "Направления, в которых я работаю и экспериментирую.",
  "projects.eyebrow": "06 / Проекты", "projects.title": "МОИ ПРОЕКТЫ", "projects.empty": "Пока здесь пусто. Опубликованные проекты будут появляться в этом разделе.",
  "projects.all": "Все", "projects.open": "Открыть", "projects.created": "Создан", "projects.tech": "Технологии",
  "status.in-progress": "В разработке", "status.released": "Выпущен", "status.paused": "Приостановлен", "status.archived": "В архиве",
  "team.eyebrow": "07 / Команда", "team.title": "ПРИСОЕДИНЯЙСЯ К КОМАНДЕ", "team.looking": "Кого я ищу", "team.req": "Требования", "team.cta": "ХОЧУ В КОМАНДУ", "team.ctaNote": "Заявка отправляется в Telegram",
  "quotes.eyebrow": "08 / Вдохновение", "quotes.title": "СЛОВА, КОТОРЫЕ ВДОХНОВЛЯЮТ", "quotes.prev": "Предыдущая цитата", "quotes.next": "Следующая цитата", "quotes.hint": "Листайте стрелками или свайпом", "quotes.goto": "Перейти к цитате",
  "term.eyebrow": "09 / Терминал", "term.title": "СИСТЕМНЫЙ ТЕРМИНАЛ", "term.sub": "Введите команду или просто смотрите, как код пишет сам себя.",
  "term.placeholder": "введите команду, например: help", "term.input": "Ввод команды терминала", "term.hint": "Подсказка: help · ↑↓ — история команд",
  "term.boot1": "Инициализация системы OLEZHATG...", "term.boot2": "Загрузка модулей: python, javascript, ai... OK", "term.boot3": "Система готова. Введите «help» для списка команд.",
  "term.unknown": "Команда не найдена: {cmd}. Введите «help».",
  "term.help": "Доступные команды:", "term.h.help": "список команд", "term.h.about": "информация обо мне", "term.h.skills": "мои направления обучения", "term.h.projects": "мои проекты",
  "term.h.team": "информация о команде", "term.h.contact": "способы связи", "term.h.clear": "очистить терминал",
  "term.about": "OLEZHATG, 18 лет. Разработчик, вайбкодер, программист, тестировщик, студент и создатель цифровых продуктов.",
  "term.about2": "Цель: собрать собственную команду и выпускать качественные цифровые продукты.",
  "term.skills": "Направления обучения:", "term.noProjects": "Список проектов пока пуст. Проекты публикуются через админ-панель.", "term.projects": "Проекты ({n}):",
  "term.team": "Я собираю команду для создания игр, сайтов, программ и сервисов.", "term.teamRoles": "Ищу:", "term.teamCta": "Заявка: {url}",
  "term.contact": "Способы связи:",
  "playground.eyebrow": "10 / Код", "playground.title": "ПЕСОЧНИЦА КОДА", "playground.intro": "Пишите и запускайте код в изолированной среде прямо в браузере — на сервере ничего не выполняется.",
  "playground.myCode": "МОЙ КОД", "playground.about": "ОБО МНЕ: OLEZHATG", "playground.run": "Запустить", "playground.clear": "Очистить", "playground.reset": "Пример",
  "playground.copy": "Копировать", "playground.copied": "Скопировано", "playground.output": "Вывод", "playground.empty": "Нажмите «Запустить», чтобы увидеть результат.",
  "playground.running": "Выполнение...", "playground.loadingPy": "Загрузка Python (первый запуск может занять время)...", "playground.timeout": "Выполнение остановлено: превышено время (5 с).",
  "playground.done": "Готово", "playground.editor": "Редактор кода", "playground.pyFail": "Не удалось загрузить Python. Проверьте подключение к интернету.", "playground.noOutput": "(нет вывода)",
  "online.eyebrow": "11 / Контакты", "online.title": "НАЙДИ МЕНЯ В СЕТИ", "online.intro": "Главные способы связи — Telegram и электронная почта.",
  "online.main": "Основной контакт", "online.open": "Открыть", "online.copyEmail": "Скопировать почту", "online.copied": "Почта скопирована", "online.copyDiscord": "Скопировать ник", "online.discordNote": "Контакт Discord (никнейм)", "online.copyFail": "Не удалось скопировать",
  "stats.eyebrow": "12 / Факты", "stats.title": "ФАКТЫ ОБО МНЕ",
  "stats.age": "лет мне сейчас", "stats.directions": "направления обучения", "stats.goal": "главная цель — своя команда", "stats.since": "лет — начало интереса к технологиям",
  "footer.sections": "Разделы", "footer.social": "Соцсети", "footer.contacts": "Контакты", "footer.top": "Наверх", "footer.copy": "© 2023-2026 OLEZHATG. Все права защищены. Создано и разработано OLEZHATG.",
  "footer.tag": "Разработчик. Создатель. Владелец",
  "loading": "Загрузка",
} as const;

type Key = keyof typeof ru;

const en: Record<Key, string> = {
  "nav.home": "Home", "nav.about": "About", "nav.learning": "Learning", "nav.path": "Journey", "nav.philosophy": "Philosophy",
  "nav.create": "What I create", "nav.projects": "Projects", "nav.team": "Team", "nav.quotes": "Quotes", "nav.terminal": "Terminal",
  "nav.playground": "Code editor", "nav.online": "Contacts", "nav.stats": "Facts",
  "nav.menu": "MENU", "nav.close": "CLOSE", "nav.openMenu": "Open menu", "nav.closeMenu": "Close menu", "nav.sections": "Site sections",
  "nav.skip": "Skip to content", "lang.switch": "Site language",
  "hero.journey": "My journey", "hero.contact": "Get in touch", "hero.desc": "Description",
  "about.eyebrow": "01 / About me", "about.directions": "Directions",
  "learning.eyebrow": "02 / Learning", "learning.title": "MY LEARNING PATH", "learning.intro": "Four directions I'm growing in right now.",
  "path.eyebrow": "03 / Story", "path.title": "MY JOURNEY", "path.intro": "From the first interest in technology to the goal of building my own team.",
  "phil.eyebrow": "04 / Philosophy", "phil.title": "THINK BIG. BUILD BIGGER.",
  "create.eyebrow": "05 / Activity", "create.title": "WHAT I CREATE", "create.intro": "The directions I work and experiment in.",
  "projects.eyebrow": "06 / Projects", "projects.title": "MY PROJECTS", "projects.empty": "Nothing here yet. Published projects will appear in this section.",
  "projects.all": "All", "projects.open": "Open", "projects.created": "Created", "projects.tech": "Technologies",
  "status.in-progress": "In development", "status.released": "Released", "status.paused": "Paused", "status.archived": "Archived",
  "team.eyebrow": "07 / Team", "team.title": "JOIN MY TEAM", "team.looking": "Who I'm looking for", "team.req": "Requirements", "team.cta": "I WANT TO JOIN", "team.ctaNote": "Applications go to Telegram",
  "quotes.eyebrow": "08 / Inspiration", "quotes.title": "WORDS THAT INSPIRE", "quotes.prev": "Previous quote", "quotes.next": "Next quote", "quotes.hint": "Use arrows or swipe", "quotes.goto": "Go to quote",
  "term.eyebrow": "09 / Terminal", "term.title": "SYSTEM TERMINAL", "term.sub": "Type a command or just watch the code write itself.",
  "term.placeholder": "type a command, e.g. help", "term.input": "Terminal command input", "term.hint": "Tip: help · ↑↓ — command history",
  "term.boot1": "Initializing OLEZHATG system...", "term.boot2": "Loading modules: python, javascript, ai... OK", "term.boot3": "System ready. Type “help” for the list of commands.",
  "term.unknown": "Command not found: {cmd}. Type “help”.",
  "term.help": "Available commands:", "term.h.help": "list of commands", "term.h.about": "about me", "term.h.skills": "my learning directions", "term.h.projects": "my projects",
  "term.h.team": "team information", "term.h.contact": "ways to contact me", "term.h.clear": "clear the terminal",
  "term.about": "OLEZHATG, 18 years old. Developer, vibe coder, programmer, software tester, student and creator of digital products.",
  "term.about2": "Goal: build my own team and release high-quality digital products.",
  "term.skills": "Learning directions:", "term.noProjects": "The project list is empty for now. Projects are published via the admin panel.", "term.projects": "Projects ({n}):",
  "term.team": "I'm building a team to create games, websites, software and services.", "term.teamRoles": "Looking for:", "term.teamCta": "Apply: {url}",
  "term.contact": "Ways to contact:",
  "playground.eyebrow": "10 / Code", "playground.title": "CODE PLAYGROUND", "playground.intro": "Write and run code in an isolated environment right in your browser — nothing is executed on the server.",
  "playground.myCode": "MY CODE", "playground.about": "ABOUT OLEZHATG", "playground.run": "Run", "playground.clear": "Clear", "playground.reset": "Example",
  "playground.copy": "Copy", "playground.copied": "Copied", "playground.output": "Output", "playground.empty": "Press “Run” to see the result.",
  "playground.running": "Running...", "playground.loadingPy": "Loading Python (the first run may take a while)...", "playground.timeout": "Execution stopped: time limit exceeded (5 s).",
  "playground.done": "Done", "playground.editor": "Code editor", "playground.pyFail": "Could not load Python. Check your internet connection.", "playground.noOutput": "(no output)",
  "online.eyebrow": "11 / Contacts", "online.title": "FIND ME ONLINE", "online.intro": "The main ways to reach me are Telegram and email.",
  "online.main": "Main contact", "online.open": "Open", "online.copyEmail": "Copy email", "online.copied": "Email copied", "online.copyDiscord": "Copy username", "online.discordNote": "Discord contact (username)", "online.copyFail": "Copy failed",
  "stats.eyebrow": "12 / Facts", "stats.title": "FACTS ABOUT ME",
  "stats.age": "years old", "stats.directions": "learning directions", "stats.goal": "main goal — my own team", "stats.since": "years old — when my interest in tech began",
  "footer.sections": "Sections", "footer.social": "Social", "footer.contacts": "Contacts", "footer.top": "Back to top", "footer.copy": "© 2023-2026 OLEZHATG. All rights reserved. Created and developed by OLEZHATG.",
  "footer.tag": "Developer. Creator. Owner",
  "loading": "Loading",
};

const dict = { ru, en };
export type TKey = Key;

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: Key, vars?: Record<string, string | number>) => string;
  tr: (v: L | undefined) => string;
  available: Lang[];
};
const LangCtx = createContext<Ctx>(null as never);
const STORAGE = "olezhatg-lang";

export function LangProvider({ children }: { children: ReactNode }) {
  const { content } = useContent();
  const langs = content.settings.languages;
  const available = useMemo(() => (["ru", "en"] as Lang[]).filter((l) => langs[l]), [langs]);
  const [stored, setStored] = useState<Lang | null>(() => {
    try {
      const v = localStorage.getItem(STORAGE);
      return v === "ru" || v === "en" ? v : null;
    } catch {
      return null;
    }
  });
  const fallback = available.includes(content.settings.defaultLang) ? content.settings.defaultLang : available[0] || "ru";
  const lang: Lang = stored && available.includes(stored) ? stored : fallback;

  const setLang = useCallback((l: Lang) => {
    setStored(l);
    try {
      localStorage.setItem(STORAGE, l);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      available,
      t: (k, vars) => {
        let s: string = dict[lang][k] ?? dict.ru[k];
        if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, String(b));
        return s;
      },
      tr: (v) => (v ? v[lang] || v[lang === "ru" ? "en" : "ru"] || "" : ""),
    }),
    [lang, setLang, available]
  );
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
