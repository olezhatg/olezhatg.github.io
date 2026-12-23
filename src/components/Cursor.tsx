import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../lib/hooks";

const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, summary, label.tgl, [data-magnetic]';

/** Custom cursor: glowing dot + smoothly following ring that grows and is attracted to interactive elements. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduced = prefersReducedMotion();
    document.documentElement.classList.add("has-cursor");
    let mx = -100, my = -100, rx = -100, ry = -100, tx = -100, ty = -100;
    let raf = 0;
    let pulled: HTMLElement | null = null;
    const d = dot.current!, rg = ring.current!;

    const release = () => {
      if (pulled) { pulled.style.translate = ""; pulled = null; }
    };
    const onMove = (e: PointerEvent) => {
      mx = e.clientX; my = e.clientY;
      d.classList.remove("cursor-hidden"); rg.classList.remove("cursor-hidden");
      const target = (e.target as Element | null)?.closest?.(INTERACTIVE) as HTMLElement | null;
      if (target && !target.hasAttribute("disabled")) {
        const r = target.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        tx = mx + (cx - mx) * 0.35; ty = my + (cy - my) * 0.35; // ring is attracted to the element
        rg.classList.add("hover");
        if (target.classList.contains("btn") || target.hasAttribute("data-magnetic")) {
          if (pulled !== target) release();
          pulled = target;
          target.style.translate = `${(mx - cx) * 0.12}px ${(my - cy) * 0.18}px`;
        }
      } else {
        tx = mx; ty = my;
        rg.classList.remove("hover");
        release();
      }
    };
    const onDown = () => rg.classList.add("down");
    const onUp = () => rg.classList.remove("down");
    const onLeave = () => { d.classList.add("cursor-hidden"); rg.classList.add("cursor-hidden"); release(); };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      rx += (tx - rx) * (reduced ? 1 : 0.16);
      ry += (ty - ry) * (reduced ? 1 : 0.16);
      d.style.transform = `translate3d(${mx}px,${my}px,0)`;
      rg.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      release();
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring cursor-hidden" aria-hidden />
      <div ref={dot} className="cursor-dot cursor-hidden" aria-hidden />
    </>
  );
}
