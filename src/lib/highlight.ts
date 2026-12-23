export type CodeLang = "python" | "javascript";

const PY_KW = new Set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(" "));
const PY_BI = new Set("print len range str int float bool list dict set tuple input open sum min max sorted enumerate zip map filter type isinstance abs round reversed any all super object Exception".split(" "));
const JS_KW = new Set("break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new return static super switch this throw try typeof var void while with yield async await of null undefined true false".split(" "));
const JS_BI = new Set("console Math JSON Array Object Promise String Number Boolean Date Map Set RegExp Error parseInt parseFloat setTimeout setInterval document window".split(" "));

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const span = (c: string, s: string) => `<span class="tk-${c}">${esc(s)}</span>`;

const PY_RE = /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$))|((?:[fFrRbBuU]{1,2})?"(?:\\.|[^"\\\n])*"?|(?:[fFrRbBuU]{1,2})?'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|([+\-*/%=<>!&|^~:]+)/g;
const JS_RE = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\.|[^`\\])*`?)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_$][A-Za-z0-9_$]*)|([+\-*/%=<>!&|^~?:]+)/g;

/** Returns HTML (all text escaped) with syntax-highlight spans. */
export function highlight(code: string, lang: CodeLang): string {
  const re = lang === "python" ? PY_RE : JS_RE;
  const KW = lang === "python" ? PY_KW : JS_KW;
  const BI = lang === "python" ? PY_BI : JS_BI;
  re.lastIndex = 0;
  let out = "";
  let last = 0;
  let prev = "";
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m[0] === "") { re.lastIndex++; continue; }
    out += esc(code.slice(last, m.index));
    last = m.index + m[0].length;
    const [tok, com, tri, str, num, id, op] = [m[0], m[1], m[2], m[3], m[4], m[5], m[6]];
    if (com) out += span("com", tok);
    else if (tri || str) out += span("str", tok);
    else if (num) out += span("num", tok);
    else if (id) {
      const next = code.slice(last).match(/^\s*\(/);
      if (prev === "def" || prev === "function") out += span("fn", tok);
      else if (prev === "class") out += span("cls", tok);
      else if (KW.has(tok)) out += span("kw", tok);
      else if (tok === "self" || tok === "this") out += span("self", tok);
      else if (BI.has(tok)) out += span("bi", tok);
      else if (next) out += span("fn", tok);
      else if (/^[A-Z][A-Za-z0-9]+$/.test(tok) && lang === "python") out += span("cls", tok);
      else out += esc(tok);
      prev = tok;
      continue;
    } else if (op) out += span("op", tok);
    else out += esc(tok);
    if (!/^\s+$/.test(tok)) prev = "";
  }
  out += esc(code.slice(last));
  return out;
}
