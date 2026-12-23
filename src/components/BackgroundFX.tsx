import { useEffect, useRef } from "react";
import { isMobile, prefersReducedMotion } from "../lib/hooks";

const TOKENS = [
  "def ", "import ", "class ", "return ", "print(", "self.", "lambda ", "async ", "await ", "const ", "let ", "=> ", "function ", "for i in ", "if __name__", "while True:",
  "{ }", "[]", "0101", "1101", "</>", "AI", "py", "js", "==", "!=", "&&", "||", "True", "None", "null", "fetch(", "npm run", "git push", "build()", "create_future()",
];

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [0, 255, 102];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

type Col = { x: number; y: number; speed: number; text: string; alpha: number };
type Dot = { x: number; y: number; vx: number; vy: number; r: number; ph: number; sp: number };

/** Falling code strings + drifting green particles on one canvas. Light on resources; pauses when tab is hidden. */
export function BackgroundFX({ accent, rain, particles }: { accent: string; rain: boolean; particles: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || (!rain && !particles)) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const mobile = isMobile();
    const reduced = prefersReducedMotion();
    const [r, g, b] = hexToRgb(accent);
    const fontSize = mobile ? 12 : 14;
    const spacing = mobile ? 46 : 30;
    const tail = mobile ? 9 : 14;
    const fps = mobile ? 20 : 30;
    let w = 0, h = 0, dpr = 1;
    let cols: Col[] = [];
    let dots: Dot[] = [];
    let raf = 0, last = 0;

    const makeText = () => {
      let s = "";
      while (s.length < 60) s += TOKENS[(Math.random() * TOKENS.length) | 0];
      return s;
    };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = rain
        ? Array.from({ length: Math.ceil(w / spacing) }, (_, i) => ({
            x: i * spacing + Math.random() * 8,
            y: -Math.random() * h,
            speed: 28 + Math.random() * 60,
            text: makeText(),
            alpha: 0.25 + Math.random() * 0.5,
          })).filter(() => Math.random() > 0.35)
        : [];
      const n = particles ? (mobile ? 22 : 55) : 0;
      dots = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 10, vy: -4 - Math.random() * 12, r: 0.8 + Math.random() * 1.6, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.6 }));
    };

    const draw = (t: number, dt: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${fontSize}px "JetBrains Mono", monospace`;
      ctx.textBaseline = "top";
      for (const c of cols) {
        c.y += c.speed * dt;
        if (c.y - tail * fontSize > h) {
          c.y = -Math.random() * 200;
          c.text = makeText();
          c.speed = 28 + Math.random() * 60;
        }
        const head = Math.floor(c.y / fontSize);
        for (let i = 0; i < tail; i++) {
          const row = head - i;
          const py = row * fontSize;
          if (py < -fontSize || py > h) continue;
          const ch = c.text[((row % c.text.length) + c.text.length) % c.text.length];
          if (ch === " ") continue;
          const a = (i === 0 ? 0.9 : (1 - i / tail) * 0.5) * c.alpha;
          ctx.fillStyle = i === 0 ? `rgba(220,255,235,${a * 0.6})` : `rgba(${r},${g},${b},${a * 0.5})`;
          ctx.fillText(ch, c.x, py);
        }
      }
      for (const d of dots) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y < -10) { d.y = h + 10; d.x = Math.random() * w; }
        if (d.x < -10) d.x = w + 10;
        if (d.x > w + 10) d.x = -10;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t / 1000 * d.sp + d.ph));
        ctx.fillStyle = `rgba(${r},${g},${b},${0.08 * tw})`;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 4, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(${r},${g},${b},${0.75 * tw})`;
        ctx.fillRect(d.x - d.r / 2, d.y - d.r / 2, d.r, d.r);
      }
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) { last = t; return; }
      if (t - last < 1000 / fps) return;
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      draw(t, dt);
    };

    resize();
    if (reduced) {
      draw(0, 0.5);
    } else {
      raf = requestAnimationFrame(loop);
    }
    let to = 0;
    const onResize = () => { clearTimeout(to); to = window.setTimeout(() => { resize(); if (reduced) draw(0, 0.5); }, 200); };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(to);
      window.removeEventListener("resize", onResize);
    };
  }, [accent, rain, particles]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-60" />;
}
