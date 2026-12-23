/**
 * OLEZHATG BIO — backend (zero-dependency Node.js server).
 *
 *  - serves the built site from ./dist
 *  - REST API under /api (public content + protected admin API)
 *  - scrypt password hashing, server-side sessions (HttpOnly + SameSite=Strict cookie), CSRF token
 *  - persistent JSON database in ./data/db.json (atomic writes), uploads in ./data/uploads
 *
 * Run:   npm run build && node server/index.js
 * First start: a one-time SETUP TOKEN is printed to the console. Open /admin and create the admin account.
 * Optional env: PORT, DATA_DIR, ADMIN_USERNAME + ADMIN_PASSWORD (to create the admin non-interactively), COOKIE_SECURE=1
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const DATA = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, "data");
const UPLOADS = path.join(DATA, "uploads");
const DB_FILE = path.join(DATA, "db.json");
const PORT = Number(process.env.PORT || 3000);
const SESSION_TTL = 12 * 60 * 60 * 1000;

fs.mkdirSync(UPLOADS, { recursive: true });

/* ------------------------------ database ------------------------------ */
const emptyDb = () => ({ admin: null, sessions: {}, content: {}, projects: [], updatedAt: Date.now() });
let db = emptyDb();
try {
  if (fs.existsSync(DB_FILE)) db = { ...emptyDb(), ...JSON.parse(fs.readFileSync(DB_FILE, "utf8")) };
} catch (e) {
  console.error("Cannot read database, refusing to start to avoid data loss:", e.message);
  process.exit(1);
}
function save() {
  db.updatedAt = Date.now();
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, DB_FILE);
}
for (const [k, s] of Object.entries(db.sessions)) if (s.exp < Date.now()) delete db.sessions[k];

/* ------------------------------ crypto ------------------------------ */
const sha = (v) => crypto.createHash("sha256").update(v).digest("hex");
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}
function verifyPassword(password, stored) {
  try {
    const [, saltHex, hashHex] = stored.split("$");
    const expected = Buffer.from(hashHex, "hex");
    const actual = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), expected.length, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
const safeEq = (a, b) => {
  const x = Buffer.from(sha(String(a))), y = Buffer.from(sha(String(b)));
  return crypto.timingSafeEqual(x, y);
};

/* ------------------------------ first-run setup ------------------------------ */
let setupToken = null;
function validateCredentials(username, password) {
  if (typeof username !== "string" || !/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) throw httpError(400, "Логин: 3–32 символа (латиница, цифры, _ . -)");
  if (typeof password !== "string" || password.length < 10 || password.length > 200) throw httpError(400, "Пароль должен содержать минимум 10 символов");
}
if (!db.admin) {
  const { ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;
  if (ADMIN_USERNAME && ADMIN_PASSWORD) {
    validateCredentials(ADMIN_USERNAME, ADMIN_PASSWORD);
    db.admin = { username: ADMIN_USERNAME, passHash: hashPassword(ADMIN_PASSWORD) };
    save();
    console.log("Admin account created from environment variables.");
  } else {
    setupToken = crypto.randomBytes(12).toString("hex");
  }
}

/* ------------------------------ helpers ------------------------------ */
function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}
function send(res, status, body, headers = {}) {
  const isBuf = Buffer.isBuffer(body);
  const payload = isBuf || typeof body === "string" ? body : JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": isBuf || typeof body === "string" ? headers["Content-Type"] || "text/plain; charset=utf-8" : "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(payload);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(httpError(413, "Слишком большой запрос"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
async function readJson(req, limit = 400_000) {
  const buf = await readBody(req, limit);
  try {
    return JSON.parse(buf.toString("utf8") || "null");
  } catch {
    throw httpError(400, "Некорректный JSON");
  }
}
function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
const isSecure = (req) => process.env.COOKIE_SECURE === "1" || req.headers["x-forwarded-proto"] === "https";
function setSessionCookie(req, token, maxAge) {
  return `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${isSecure(req) ? "; Secure" : ""}`;
}
function getSession(req) {
  const token = parseCookies(req).sid;
  if (!token) return null;
  const key = sha(token);
  const s = db.sessions[key];
  if (!s) return null;
  if (s.exp < Date.now()) {
    delete db.sessions[key];
    return null;
  }
  return { key, ...s };
}
function requireAdmin(req) {
  const s = getSession(req);
  if (!s) throw httpError(401, "Требуется авторизация");
  if (req.method !== "GET") {
    const csrf = req.headers["x-csrf-token"];
    if (!csrf || !safeEq(csrf, s.csrf)) throw httpError(403, "Неверный CSRF-токен. Обновите страницу.");
  }
  return s;
}

/* rate limiting for auth endpoints */
const attempts = new Map();
function checkRate(req) {
  const ip = req.socket.remoteAddress || "x";
  const now = Date.now();
  const rec = attempts.get(ip) || { n: 0, until: 0, first: now };
  if (rec.until > now) throw httpError(429, `Слишком много попыток. Повторите через ${Math.ceil((rec.until - now) / 60000)} мин.`);
  if (now - rec.first > 15 * 60000) {
    rec.n = 0;
    rec.first = now;
  }
  attempts.set(ip, rec);
  return {
    fail() {
      rec.n++;
      if (rec.n >= 5) rec.until = now + 15 * 60000;
    },
    ok() {
      attempts.delete(ip);
    },
  };
}

/* ------------------------------ validation ------------------------------ */
const URL_KEYS = new Set(["url", "photo", "image", "cover", "bgImage"]);
const isSafeUrl = (v) => v === "" || /^https?:\/\/[^\s]+$/i.test(v) || /^\/uploads\/[a-f0-9]{16,}\.(jpg|png|webp|gif)$/.test(v) || /^mailto:[^\s]+$/i.test(v) || /^builtin:[a-z0-9-]+$/.test(v);

function clean(value, depth = 0, key = "") {
  if (depth > 8) throw httpError(400, "Слишком глубокая вложенность");
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw httpError(400, "Некорректное число");
    return value;
  }
  if (typeof value === "string") {
    if (value.length > 20000) throw httpError(400, "Слишком длинный текст");
    if (URL_KEYS.has(key) && !isSafeUrl(value.trim())) throw httpError(400, `Недопустимая ссылка в поле «${key}»`);
    return URL_KEYS.has(key) ? value.trim() : value;
  }
  if (Array.isArray(value)) {
    if (value.length > 200) throw httpError(400, "Слишком много элементов");
    return value.map((v) => clean(v, depth + 1, key));
  }
  if (typeof value === "object") {
    const keys = Object.keys(value);
    if (keys.length > 60) throw httpError(400, "Слишком много полей");
    const out = {};
    for (const k of keys) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      out[k] = clean(value[k], depth + 1, k);
    }
    return out;
  }
  throw httpError(400, "Недопустимое значение");
}

const SECTIONS = { hero: "object", about: "object", team: "object", settings: "object", timeline: "array", quotes: "array", socials: "array" };
const STATUSES = ["in-progress", "released", "paused", "archived"];
const str = (v, max, name, required = false) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) throw httpError(400, `Поле «${name}» обязательно`);
  if (s.length > max) throw httpError(400, `Поле «${name}» слишком длинное`);
  return s;
};
function validateProject(body) {
  if (!body || typeof body !== "object") throw httpError(400, "Некорректные данные проекта");
  const status = STATUSES.includes(body.status) ? body.status : "in-progress";
  const tech = Array.isArray(body.technologies) ? body.technologies.map((t) => str(t, 40, "Технология")).filter(Boolean).slice(0, 30) : [];
  const links = (Array.isArray(body.links) ? body.links : []).slice(0, 10).map((l) => {
    const url = str(l?.url, 500, "Ссылка");
    if (!url) return null;
    if (!/^https?:\/\/[^\s]+$/i.test(url)) throw httpError(400, "Ссылки проекта должны начинаться с http:// или https://");
    return { label: str(l?.label, 40, "Название ссылки") || url.replace(/^https?:\/\//, "").slice(0, 40), url };
  }).filter(Boolean);
  const cover = str(body.cover, 500, "Обложка");
  if (!isSafeUrl(cover)) throw httpError(400, "Недопустимая ссылка на обложку");
  let createdAt = str(body.createdAt, 40, "Дата");
  if (!createdAt || Number.isNaN(Date.parse(createdAt))) createdAt = new Date().toISOString().slice(0, 10);
  return {
    title: str(body.title, 120, "Название", true),
    description: str(body.description, 3000, "Описание"),
    category: str(body.category, 60, "Категория"),
    cover,
    technologies: tech,
    links,
    status,
    createdAt,
  };
}

/* ------------------------------ uploads ------------------------------ */
function sniffImage(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  if (buf.length > 12 && buf.subarray(0, 3).toString() === "GIF") return "gif";
  return null;
}
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

/* ------------------------------ API ------------------------------ */
async function handleApi(req, res, url) {
  const p = url.pathname;
  const m = req.method;

  if (p === "/api/health" && m === "GET") return send(res, 200, { ok: true });

  if (p === "/api/content" && m === "GET") return send(res, 200, { sections: db.content, projects: db.projects, updatedAt: db.updatedAt });

  if (p === "/api/admin/status" && m === "GET") {
    const s = getSession(req);
    return send(res, 200, { setupRequired: !db.admin, authenticated: !!s, username: s ? db.admin?.username : null, csrf: s ? s.csrf : null });
  }

  if (p === "/api/admin/setup" && m === "POST") {
    if (db.admin) throw httpError(409, "Администратор уже создан");
    const rate = checkRate(req);
    const b = await readJson(req, 10_000);
    if (!b || !setupToken || !safeEq(b.token || "", setupToken)) {
      rate.fail();
      throw httpError(403, "Неверный установочный токен (смотрите консоль сервера)");
    }
    validateCredentials(b.username, b.password);
    db.admin = { username: b.username, passHash: hashPassword(b.password) };
    setupToken = null;
    save();
    rate.ok();
    return send(res, 200, { ok: true });
  }

  if (p === "/api/admin/login" && m === "POST") {
    if (!db.admin) throw httpError(409, "Сначала выполните первоначальную настройку");
    const rate = checkRate(req);
    const b = await readJson(req, 10_000);
    const userOk = b && typeof b.username === "string" && safeEq(b.username, db.admin.username);
    const passOk = b && typeof b.password === "string" && verifyPassword(b.password, db.admin.passHash);
    if (!userOk || !passOk) {
      rate.fail();
      throw httpError(401, "Неверный логин или пароль");
    }
    rate.ok();
    const token = crypto.randomBytes(32).toString("hex");
    const csrf = crypto.randomBytes(24).toString("hex");
    db.sessions[sha(token)] = { exp: Date.now() + SESSION_TTL, csrf };
    save();
    return send(res, 200, { ok: true, username: db.admin.username, csrf }, { "Set-Cookie": setSessionCookie(req, token, SESSION_TTL / 1000) });
  }

  if (p === "/api/admin/logout" && m === "POST") {
    const s = getSession(req);
    if (s) {
      delete db.sessions[s.key];
      save();
    }
    return send(res, 200, { ok: true }, { "Set-Cookie": setSessionCookie(req, "", 0) });
  }

  if (p === "/api/admin/password" && m === "POST") {
    const s = requireAdmin(req);
    const rate = checkRate(req);
    const b = await readJson(req, 10_000);
    if (!b || !verifyPassword(String(b.current || ""), db.admin.passHash)) {
      rate.fail();
      throw httpError(403, "Текущий пароль неверен");
    }
    validateCredentials(db.admin.username, b.next);
    db.admin.passHash = hashPassword(b.next);
    for (const k of Object.keys(db.sessions)) if (k !== s.key) delete db.sessions[k];
    save();
    rate.ok();
    return send(res, 200, { ok: true });
  }

  let mm;
  if ((mm = p.match(/^\/api\/admin\/content\/([a-z]+)$/))) {
    requireAdmin(req);
    const name = mm[1];
    if (!SECTIONS[name]) throw httpError(404, "Неизвестный раздел");
    if (m === "PUT") {
      const body = clean(await readJson(req, 400_000));
      const isArr = Array.isArray(body);
      if ((SECTIONS[name] === "array") !== isArr || body === null) throw httpError(400, "Некорректная структура раздела");
      db.content[name] = body;
      save();
      return send(res, 200, { ok: true, section: name });
    }
    if (m === "DELETE") {
      delete db.content[name];
      save();
      return send(res, 200, { ok: true });
    }
    throw httpError(405, "Метод не поддерживается");
  }

  if (p === "/api/admin/projects" && m === "POST") {
    requireAdmin(req);
    const project = { id: crypto.randomBytes(8).toString("hex"), ...validateProject(await readJson(req, 100_000)) };
    db.projects.unshift(project);
    save();
    return send(res, 201, project);
  }
  if ((mm = p.match(/^\/api\/admin\/projects\/([a-f0-9]+)$/))) {
    requireAdmin(req);
    const i = db.projects.findIndex((x) => x.id === mm[1]);
    if (i < 0) throw httpError(404, "Проект не найден");
    if (m === "PUT") {
      db.projects[i] = { id: mm[1], ...validateProject(await readJson(req, 100_000)) };
      save();
      return send(res, 200, db.projects[i]);
    }
    if (m === "DELETE") {
      const [removed] = db.projects.splice(i, 1);
      save();
      if (removed.cover?.startsWith("/uploads/")) fs.rm(path.join(UPLOADS, path.basename(removed.cover)), () => {});
      return send(res, 200, { ok: true });
    }
    throw httpError(405, "Метод не поддерживается");
  }

  if (p === "/api/admin/upload" && m === "POST") {
    requireAdmin(req);
    const buf = await readBody(req, 4 * 1024 * 1024);
    const ext = sniffImage(buf);
    if (!ext) throw httpError(415, "Допустимы только JPG, PNG, WEBP и GIF");
    const name = `${crypto.randomBytes(12).toString("hex")}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS, name), buf);
    return send(res, 201, { url: `/uploads/${name}` });
  }

  throw httpError(404, "Не найдено");
}

/* ------------------------------ static files ------------------------------ */
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
};
function serveFile(res, file, extra = {}) {
  const ext = path.extname(file).toLowerCase();
  const stream = fs.createReadStream(file);
  stream.on("error", () => send(res, 404, "Not found"));
  stream.on("open", () => {
    res.writeHead(200, { "Content-Type": TYPES[ext] || "application/octet-stream", "X-Content-Type-Options": "nosniff", ...extra });
    stream.pipe(res);
  });
}
function handleStatic(req, res, url) {
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, "Bad request");
  }
  if (pathname.startsWith("/uploads/")) {
    const f = path.join(UPLOADS, path.basename(pathname));
    if (!fs.existsSync(f)) return send(res, 404, "Not found");
    return serveFile(res, f, { "Cache-Control": "public, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'" });
  }
  const rel = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  let file = path.join(DIST, rel);
  if (!file.startsWith(DIST)) return send(res, 403, "Forbidden");
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, "index.html");
  if (!fs.existsSync(file)) return send(res, 503, "Сборка не найдена. Выполните: npm run build");
  const isHtml = file.endsWith(".html");
  serveFile(res, file, { "Cache-Control": isHtml ? "no-cache" : "public, max-age=86400" });
}

/* ------------------------------ server ------------------------------ */
const server = http.createServer(async (req, res) => {
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    return handleStatic(req, res, url);
  } catch (e) {
    if (e.status) return send(res, e.status, { error: e.message });
    console.error(e);
    return send(res, 500, { error: "Внутренняя ошибка сервера" });
  }
});
server.listen(PORT, () => {
  console.log(`\nOLEZHATG BIO  →  http://localhost:${PORT}   (admin: /admin)`);
  if (setupToken) {
    console.log("\n  Администратор ещё не создан.");
    console.log(`  Одноразовый установочный токен: ${setupToken}`);
    console.log("  Откройте /admin и создайте логин и пароль (токен действует до перезапуска сервера).\n");
  }
});
