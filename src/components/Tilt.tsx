import { useRef, type CSSProperties, type ReactNode } from "react";
import { isCoarse, prefersReducedMotion } from "../lib/hooks";

/** 3D tilt-on-hover wrapper with a moving glare. Disabled on touch devices and for reduced motion. */
export function Tilt({ children, className = "", max = 9, glare = true, style }: { children: ReactNode; className?: string; max?: number; glare?: boolean; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || isCoarse() || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.classList.add("is-active");
      el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max * 2}deg) rotateY(${(px - 0.5) * max * 2}deg) translateZ(0)`;
      el.style.setProperty("--gx", `${px * 100}%`);
      el.style.setProperty("--gy", `${py * 100}%`);
    });
  };
  const reset = () => {
    cancelAnimationFrame(raf.current);
    const el = ref.current;
    if (!el) return;
    el.classList.remove("is-active");
    el.style.transform = "";
  };
  return (
    <div ref={ref} className={`tilt ${className}`} style={style} onPointerMove={onMove} onPointerLeave={reset} onPointerCancel={reset}>
      {children}
      {glare && <span className="tilt-glare" aria-hidden />}
    </div>
  );
}
