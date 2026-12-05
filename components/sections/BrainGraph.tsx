"use client";

import { useEffect, useRef } from "react";

/**
 * Cérebro em grafo 3D (estilo "graph view" do Obsidian) com ideias saindo da superfície.
 * Puramente estético (aria-hidden). Canvas 2D com projeção própria: sem three.js, sem rede.
 * - Arraste para girar (horizontal); rolagem vertical continua livre no toque (touch-action: pan-y).
 * - Pausa fora da tela e com a aba oculta; com movimento reduzido desenha um quadro estático.
 */

type V3 = [number, number, number];

const IDEAS = [
  "robótica", "IoT", "comunidade", "energia", "educação", "simulação", "impressão 3D",
  "sustentabilidade", "automação", "dados", "extensão", "manufatura", "acessibilidade", "sensores",
];

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** Dois hemisférios (elipsoides com face medial achatada e giros) + cerebelo; arestas por vizinhos próximos. */
function buildBrain(n: number) {
  const rand = rng(7);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  const pts: V3[] = [];
  const normals: V3[] = [];
  const C = 0.24, RX = 0.56, RY = 0.62, RZ = 0.95;

  for (let i = 0; i < n; i++) {
    const u = norm([gauss(), gauss(), gauss()]);
    if (i < n * 0.88) {
      const s = i % 2 ? 1 : -1;
      if (u[0] * s < 0) u[0] *= 0.32; // face medial achatada: fissura entre hemisférios
      const g = 1 + 0.07 * Math.sin(u[0] * 11 + u[1] * 5) * Math.sin(u[2] * 9 + u[1] * 7);
      const d = 0.9 + rand() * 0.1;
      const p: V3 = [s * C + u[0] * RX * g * d, u[1] * RY * g * d, u[2] * RZ * g * d];
      if (p[1] < -0.22) p[1] = -0.22 + (p[1] + 0.22) * 0.45; // base achatada
      pts.push(p);
      normals.push(norm([(p[0] - s * C) / (RX * RX), p[1] / (RY * RY), p[2] / (RZ * RZ)]));
    } else {
      const p: V3 = [u[0] * 0.48, -0.36 + u[1] * 0.17, -0.6 + u[2] * 0.3];
      pts.push(p);
      normals.push(norm([p[0], p[1] + 0.36, p[2] + 0.6]));
    }
  }

  const nbr: number[][] = pts.map(() => []);
  const edges: [number, number][] = [];
  const seen = new Set<number>();
  for (let i = 0; i < n; i++) {
    const near: [number, number][] = [];
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], dz = pts[i][2] - pts[j][2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < 0.09) near.push([d, j]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, j] of near.slice(0, 3)) {
      const key = i < j ? i * n + j : j * n + i;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([i, j]);
      nbr[i].push(j); nbr[j].push(i);
    }
  }
  return { pts, normals, edges, nbr };
}

const cssRgb = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).join(",") || "237,239,238";

export function BrainGraph({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 640px)").matches;
    const { pts, normals, edges, nbr } = buildBrain(small ? 320 : 540);
    const N = pts.length;
    const proj = new Float32Array(N * 3); // sx, sy, near(0..1)
    const lit = new Float32Array(N);

    let ink = cssRgb("--ink"), glow = cssRgb("--glow");
    const monoFont = getComputedStyle(canvas).getPropertyValue("--font-mono").trim() || "ui-monospace";
    const themeObs = new MutationObserver(() => { ink = cssRgb("--ink"); glow = cssRgb("--glow"); if (!running) draw(0); });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) draw(0);
    };

    // Estado de rotação (arrasto com inércia; giro automático lento).
    let rotY = 0.6, rotX = -0.32, velY = 0, dragging = false, lastX = 0, lastY = 0;
    const AUTO = 0.0018;

    const project = (p: V3, out: Float32Array | number[], k: number) => {
      const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
      const y1 = p[1] * cx - z1 * sx, z2 = p[1] * sx + z1 * cx;
      const F = 3.2, persp = F / (F + z2), scale = Math.min(w, h) * 0.42;
      out[k] = w / 2 + x1 * scale * persp;
      out[k + 1] = h / 2 - y1 * scale * persp;
      out[k + 2] = Math.min(1, Math.max(0, (1 - z2) / 2));
    };

    type Pulse = { a: number; b: number; t: number; dur: number };
    type Idea = { node: number; word: string; age: number; dist: number };
    const pulses: Pulse[] = [];
    const ideas: Idea[] = [];
    let wordIdx = Math.floor(Math.random() * IDEAS.length);
    let ideaTimer = 0;

    const spawnPulse = (from?: number) => {
      const a = from ?? Math.floor(Math.random() * N);
      if (!nbr[a].length) return;
      pulses.push({ a, b: nbr[a][Math.floor(Math.random() * nbr[a].length)], t: 0, dur: 380 + Math.random() * 520 });
    };

    const spawnIdea = () => {
      // Prefere nós na silhueta (normal girada mais lateral), para a ideia sair para o lado e não para a câmera.
      let best = 0, bestScore = -1;
      for (let k = 0; k < 14; k++) {
        const i = Math.floor(Math.random() * N * 0.88);
        const nx = normals[i][0] * Math.cos(rotY) + normals[i][2] * Math.sin(rotY);
        const score = Math.abs(nx) + Math.max(0, normals[i][1]) * 0.6;
        if (score > bestScore && !ideas.some((d) => d.node === i)) { best = i; bestScore = score; }
      }
      ideas.push({ node: best, word: IDEAS[wordIdx++ % IDEAS.length], age: 0, dist: 0.55 + Math.random() * 0.35 });
      lit[best] = 1;
    };

    const ideaPos = (d: Idea, e: number): V3 => {
      const p = pts[d.node], nn = normals[d.node];
      return [p[0] + nn[0] * d.dist * e, p[1] + nn[1] * d.dist * e + 0.08 * e, p[2] + nn[2] * d.dist * e];
    };

    const tmp = [0, 0, 0];
    function draw(dt: number) {
      ctx!.clearRect(0, 0, w, h);
      for (let i = 0; i < N; i++) project(pts[i], proj, i * 3);

      // Arestas em 4 faixas de profundidade (um stroke por faixa).
      ctx!.lineWidth = 0.6;
      for (let b = 0; b < 4; b++) {
        ctx!.beginPath();
        for (const [i, j] of edges) {
          const z = (proj[i * 3 + 2] + proj[j * 3 + 2]) / 2;
          if (Math.min(3, Math.floor(z * 4)) !== b) continue;
          ctx!.moveTo(proj[i * 3], proj[i * 3 + 1]);
          ctx!.lineTo(proj[j * 3], proj[j * 3 + 1]);
        }
        ctx!.strokeStyle = `rgba(${ink},${0.05 + b * 0.07})`;
        ctx!.stroke();
      }

      // Nós.
      for (let b = 0; b < 4; b++) {
        ctx!.beginPath();
        for (let i = 0; i < N; i++) {
          const z = proj[i * 3 + 2];
          if (Math.min(3, Math.floor(z * 4)) !== b) continue;
          const r = 0.5 + z * 1.3;
          ctx!.moveTo(proj[i * 3] + r, proj[i * 3 + 1]);
          ctx!.arc(proj[i * 3], proj[i * 3 + 1], r, 0, Math.PI * 2);
        }
        ctx!.fillStyle = `rgba(${ink},${0.18 + b * 0.2})`;
        ctx!.fill();
      }

      // Nós acesos (sinapses recentes).
      for (let i = 0; i < N; i++) {
        if (lit[i] < 0.04) continue;
        const x = proj[i * 3], y = proj[i * 3 + 1], z = proj[i * 3 + 2];
        ctx!.fillStyle = `rgba(${glow},${lit[i] * 0.18 * (0.4 + z)})`;
        ctx!.beginPath(); ctx!.arc(x, y, 6, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = `rgba(${glow},${lit[i] * (0.5 + z * 0.5)})`;
        ctx!.beginPath(); ctx!.arc(x, y, 1.8, 0, Math.PI * 2); ctx!.fill();
        lit[i] = Math.max(0, lit[i] - dt / 900);
      }

      // Impulsos percorrendo as arestas.
      for (let k = pulses.length - 1; k >= 0; k--) {
        const p = pulses[k];
        p.t += dt;
        const e = Math.min(1, p.t / p.dur);
        const x = proj[p.a * 3] + (proj[p.b * 3] - proj[p.a * 3]) * e;
        const y = proj[p.a * 3 + 1] + (proj[p.b * 3 + 1] - proj[p.a * 3 + 1]) * e;
        const z = proj[p.a * 3 + 2];
        ctx!.fillStyle = `rgba(${glow},${0.2 * (0.3 + z)})`;
        ctx!.beginPath(); ctx!.arc(x, y, 4, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = `rgba(${glow},${0.55 + z * 0.45})`;
        ctx!.beginPath(); ctx!.arc(x, y, 1.4, 0, Math.PI * 2); ctx!.fill();
        if (e >= 1) {
          pulses.splice(k, 1);
          lit[p.b] = Math.max(lit[p.b], 0.8);
          if (Math.random() < 0.72 && pulses.length < 40) spawnPulse(p.b);
        }
      }

      // Ideias: nó que se desprende da superfície, ligado por uma aresta, com rótulo.
      ctx!.font = `500 11px ${monoFont}, ui-monospace, monospace`;
      ctx!.textBaseline = "middle";
      for (let k = ideas.length - 1; k >= 0; k--) {
        const d = ideas[k];
        d.age += dt;
        const travel = Math.min(1, d.age / 2600);
        const e = 1 - Math.pow(1 - travel, 3);
        const alpha = d.age < 5200 ? Math.min(1, d.age / 400) : Math.max(0, 1 - (d.age - 5200) / 1200);
        if (alpha <= 0 && d.age > 5200) { ideas.splice(k, 1); continue; }
        project(ideaPos(d, e), tmp, 0);
        const ox = proj[d.node * 3], oy = proj[d.node * 3 + 1];
        const [x, y] = tmp;
        ctx!.strokeStyle = `rgba(${glow},${0.45 * alpha})`;
        ctx!.lineWidth = 0.8;
        ctx!.setLineDash([2, 3]);
        ctx!.beginPath(); ctx!.moveTo(ox, oy); ctx!.lineTo(x, y); ctx!.stroke();
        ctx!.setLineDash([]);
        ctx!.fillStyle = `rgba(${glow},${0.16 * alpha})`;
        ctx!.beginPath(); ctx!.arc(x, y, 8, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = `rgba(${glow},${alpha})`;
        ctx!.beginPath(); ctx!.arc(x, y, 3, 0, Math.PI * 2); ctx!.fill();
        const tw = ctx!.measureText(d.word).width;
        // Rótulo para o lado de fora, mas sem sair do canvas.
        const left = x < w / 2 ? x - 12 - tw > 4 : x + 12 + tw > w - 4;
        ctx!.textAlign = left ? "right" : "left";
        ctx!.fillStyle = `rgba(${ink},${0.85 * alpha * Math.min(1, travel * 1.6)})`;
        ctx!.fillText(d.word, x + (left ? -12 : 12), y);
      }
    }

    // Quadro estático para movimento reduzido: três ideias já fora da superfície.
    if (reduced) {
      for (let k = 0; k < 3; k++) { spawnIdea(); ideas[k].age = 3000; }
    }

    let running = false, raf = 0, last = 0, visible = true;
    const loop = (t: number) => {
      const dt = Math.min(50, last ? t - last : 16);
      last = t;
      if (!dragging) { velY += (AUTO - velY) * 0.03; }
      rotY += velY * dt * 0.06;
      ideaTimer += dt;
      if (ideaTimer > 1300 && ideas.length < 5) { spawnIdea(); ideaTimer = 0; }
      while (pulses.length < 16) spawnPulse();
      draw(dt);
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (running || reduced || !visible || document.hidden) return; running = true; last = 0; raf = requestAnimationFrame(loop); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else stop(); });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const onDown = (e: PointerEvent) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      velY = (e.clientX - lastX) * 0.012;
      rotX = Math.max(-0.9, Math.min(0.5, rotX + (e.clientY - lastY) * 0.004));
      lastX = e.clientX; lastY = e.clientY;
      if (reduced) { rotY += velY * 0.5; draw(0); }
    };
    const onUp = () => { dragging = false; };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    if (reduced) draw(0);
    else start();

    return () => {
      stop(); io.disconnect(); ro.disconnect(); themeObs.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={className}
      style={{ touchAction: "pan-y", cursor: "grab" }}
    />
  );
}
