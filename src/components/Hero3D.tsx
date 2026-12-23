import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { isMobile, prefersReducedMotion } from "../lib/hooks";

/** Monochrome geometric scene: chrome icosahedron, wireframe cubes and drifting micro-cubes. Mouse parallax, pauses off-screen. */
export function Hero3D({ accent }: { accent: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const mobile = isMobile();
    const reduced = prefersReducedMotion();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: true, powerPreference: "high-performance" });
    } catch {
      return; // WebGL unavailable — the hero still works without the 3D scene
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    camera.position.set(0, 0, 9);

    const root = new THREE.Group();
    scene.add(root);

    const disposables: { dispose(): void }[] = [];
    const track = <T extends { dispose(): void }>(o: T) => (disposables.push(o), o);

    const chrome = track(new THREE.MeshStandardMaterial({ color: 0xe8e8e8, metalness: 1, roughness: 0.12, flatShading: true, envMapIntensity: 1.25 }));
    const glass = track(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.55, flatShading: true }));
    const lineMat = track(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
    const lineDim = track(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 }));
    const accentMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(accent) }));
    const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.8, roughness: 0.35, flatShading: true }));

    // hero gem
    const gemGeo = track(new THREE.IcosahedronGeometry(1.55, 0));
    const gem = new THREE.Mesh(gemGeo, chrome);
    gem.position.set(2.2, 1.35, 0);
    const gemEdges = new THREE.LineSegments(track(new THREE.EdgesGeometry(gemGeo)), lineMat);
    gem.add(gemEdges);
    const inner = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.75, 0)), glass);
    gem.add(inner);
    root.add(gem);

    // wireframe cubes
    const cubeGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const cubeEdges = track(new THREE.EdgesGeometry(cubeGeo));
    const cubes: { m: THREE.Object3D; base: THREE.Vector3; s: number; ph: number }[] = [];
    const addCube = (x: number, y: number, z: number, s: number, mat = lineMat) => {
      const c = new THREE.LineSegments(cubeEdges, mat);
      c.position.set(x, y, z);
      c.scale.setScalar(s);
      c.rotation.set(0.5, 0.6, 0.1);
      root.add(c);
      cubes.push({ m: c, base: c.position.clone(), s, ph: Math.random() * 6 });
    };
    addCube(-1.2, 1.2, -0.5, 1.5);
    addCube(0.4, 0.3, 0.3, 1.2);
    addCube(-2.2, -0.9, 0.2, 1.1, lineDim);
    addCube(1.2, -1.2, 0.6, 1.0);
    addCube(2.8, -0.5, -0.4, 0.8, lineDim);

    const solid = new THREE.Mesh(cubeGeo, glass);
    solid.scale.setScalar(0.62);
    solid.position.set(-0.4, -1.6, 1);
    solid.add(new THREE.LineSegments(cubeEdges, lineMat));
    root.add(solid);

    // micro cubes
    const micro: { m: THREE.Mesh; v: THREE.Vector3; ph: number }[] = [];
    const count = mobile ? 26 : 56;
    const microGeo = track(new THREE.BoxGeometry(1, 1, 1));
    for (let i = 0; i < count; i++) {
      const isAccent = i % 11 === 0;
      const m = new THREE.Mesh(microGeo, isAccent ? accentMat : i % 3 === 0 ? chrome : darkMat);
      const s = (isAccent ? 0.06 : 0.04) + Math.random() * 0.07;
      m.scale.setScalar(s);
      m.position.set((Math.random() - 0.35) * 8, (Math.random() - 0.5) * 5.5, (Math.random() - 0.5) * 4);
      m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      root.add(m);
      micro.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12, 0), ph: Math.random() * 6 });
    }

    // lights: white key + faint green rim
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 4, 5);
    scene.add(key);
    const rim = new THREE.PointLight(new THREE.Color(accent), 14, 14);
    rim.position.set(-3, -2, 3);
    scene.add(rim);

    const size = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w / h < 0.9 ? 17 : 9;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let visible = true, raf = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    io.observe(el);
    const t0 = performance.now();

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const t = (performance.now() - t0) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      root.rotation.y = mouse.x * 0.35 + Math.sin(t * 0.2) * 0.12;
      root.rotation.x = mouse.y * 0.22;
      gem.rotation.x = t * 0.25; gem.rotation.y = t * 0.35;
      gem.position.y = 1.35 + Math.sin(t * 0.8) * 0.12;
      for (const c of cubes) {
        c.m.rotation.x += 0.003; c.m.rotation.y += 0.004;
        c.m.position.y = c.base.y + Math.sin(t * 0.6 + c.ph) * 0.18;
      }
      solid.rotation.x = t * 0.3; solid.rotation.y = t * 0.2;
      for (const p of micro) {
        p.m.position.x += p.v.x * 0.016; p.m.position.y += p.v.y * 0.016 + Math.sin(t + p.ph) * 0.0015;
        p.m.rotation.x += 0.01; p.m.rotation.y += 0.008;
        if (p.m.position.x > 5 || p.m.position.x < -5) p.v.x *= -1;
        if (p.m.position.y > 3.2 || p.m.position.y < -3.2) p.v.y *= -1;
      }
      renderer.render(scene, camera);
    };
    if (reduced) { renderer.render(scene, camera); } else { frame(); }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      window.removeEventListener("pointermove", onMove);
      disposables.forEach((d) => d.dispose());
      envTex.dispose(); pmrem.dispose(); renderer.dispose();
      renderer.domElement.remove();
    };
  }, [accent]);

  return <div ref={host} className="h-full w-full" aria-hidden />;
}
