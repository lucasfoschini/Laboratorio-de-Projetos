"use client";

import { useEffect, useRef } from "react";

/**
 * Cérebro em grafo 3D (estilo "graph view" do Obsidian) com ideias saindo da superfície.
 * Puramente estético (aria-hidden). Canvas 2D com projeção própria: sem three.js, sem rede.
 * - Arraste para girar (horizontal); rolagem vertical continua livre no toque (touch-action: pan-y).
 * - Pausa fora da tela e com a aba oculta; com movimento reduzido desenha um quadro estático.
 * - Anatomia: hemisférios com sulco central e fissura lateral, cerebelo em folhas, tronco encefálico.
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
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

type Sizes = { nH: number; rows: number; ring: number; stemL: number; stemM: number };
const SIZES_DESKTOP: Sizes = { nH: 480, rows: 7, ring: 10, stemL: 6, stemM: 6 }; // 586 nós
const SIZES_MOBILE: Sizes = { nH: 300, rows: 5, ring: 8, stemL: 4, stemM: 5 }; // 360 nós

/**
 * Dois hemisférios (elipsoides com face medial achatada, giros, sulco central e fissura lateral),
 * cerebelo em folhas (anéis paralelos) e tronco encefálico (tubo de anéis).
 * Ordem dos nós: hemisférios, cerebelo, tronco. Arestas entre hemisférios só raramente (corpo caloso).
 */
function buildBrain({ nH, rows, ring, stemL, stemM }: Sizes) {
  const rand = rng(7);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  const nC = rows * ring, n = nH + nC + stemL * stemM;
  const pts: V3[] = [];
  const normals: V3[] = [];
  const side = new Int8Array(n);
  const groove = new Float32Array(n);
  const C = 0.24, RX = 0.56, RY = 0.62, RZ = 0.95;

  for (let i = 0; i < nH; i++) {
    const u = norm([gauss(), gauss(), gauss()]);
    const s = i % 2 ? 1 : -1;
    if (u[0] * s < 0) u[0] *= 0.32; // face medial achatada: fissura longitudinal
    // sulco central (do topo descendo para a frente) e fissura lateral (sylviana).
    const cs = Math.exp(-(((u[2] - (0.05 + 0.35 * (1 - u[1]))) / 0.08) ** 2)) * clamp01((u[1] + 0.1) / 0.3);
    const lf = Math.exp(-(((u[1] + 0.12 - 0.15 * u[2]) / 0.08) ** 2)) * clamp01((Math.abs(u[0]) - 0.35) / 0.3) * clamp01((u[2] + 0.4) / 0.4);
    const gr = Math.max(cs, lf);
    const g = 1 + 0.08 * Math.sin(u[0] * 11 + u[1] * 5) * Math.sin(u[2] * 9 + u[1] * 7) + 0.03 * Math.sin(u[0] * 23 + u[2] * 17) - 0.15 * gr;
    const d = 0.9 + rand() * 0.1;
    const p: V3 = [s * C + u[0] * RX * g * d, u[1] * RY * g * d, u[2] * RZ * g * d];
    if (p[1] < -0.22) p[1] = -0.22 + (p[1] + 0.22) * 0.45; // base achatada
    pts.push(p);
    normals.push(norm([(p[0] - s * C) / (RX * RX), p[1] / (RY * RY), p[2] / (RZ * RZ)]));
    side[i] = s; groove[i] = gr;
  }

  // Cerebelo: `rows` anéis horizontais (folhas) de `ring` nós.
  const cy = -0.42, cz = -0.62;
  for (let r = 0; r < rows; r++) {
    const yk = cy + (r / (rows - 1) - 0.5) * 0.28;
    const t = (yk - cy) / 0.16, sc = Math.sqrt(Math.max(0.05, 1 - t * t));
    for (let j = 0; j < ring; j++) {
      const th = ((j + rand() * 0.3) / ring) * Math.PI * 2;
      const p: V3 = [0.5 * sc * Math.cos(th), yk, cz + 0.3 * sc * Math.sin(th)];
      pts.push(p);
      normals.push(norm([p[0], (yk - cy) * 2, p[2] - cz]));
    }
  }
  // Tronco encefálico: tubo descendo, levemente para trás.
  const sz = nH + nC;
  for (let l = 0; l < stemL; l++) {
    const t = l / (stemL - 1), rad = 0.1 * (1 - 0.25 * t), zc = -0.2 - t * 0.12;
    for (let m = 0; m < stemM; m++) {
      const th = (m / stemM) * Math.PI * 2;
      const p: V3 = [rad * Math.cos(th), -0.22 - t * 0.62, zc + rad * Math.sin(th)];
      pts.push(p);
      normals.push(norm([Math.cos(th), 0, Math.sin(th)]));
    }
  }

  const nbr: number[][] = pts.map(() => []);
  const ea: number[] = [], eb: number[] = [];
  const seen = new Set<number>();
  const add = (i: number, j: number) => {
    const key = i < j ? i * n + j : j * n + i;
    if (i === j || seen.has(key)) return;
    seen.add(key);
    ea.push(i); eb.push(j); nbr[i].push(j); nbr[j].push(i);
  };

  const thr = nH < 400 ? 0.12 : 0.09;
  for (let i = 0; i < nH; i++) {
    const near: [number, number][] = [];
    for (let j = 0; j < nH; j++) {
      if (i === j) continue;
      const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], dz = pts[i][2] - pts[j][2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < thr) near.push([d, j]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, j] of near.slice(0, 3)) {
      if (groove[i] > 0.5 || groove[j] > 0.5) continue; // sulco vira um vão tracejado
      if (side[i] !== side[j] && !(pts[i][1] < 0 && pts[j][1] < 0 && rand() < 0.3)) continue; // fissura longitudinal
      add(i, j);
    }
  }
  for (let r = 0; r < rows; r++) for (let j = 0; j < ring; j++) add(nH + r * ring + j, nH + r * ring + ((j + 1) % ring));
  for (let l = 0; l < stemL; l++) for (let m = 0; m < stemM; m++) {
    const k = sz + l * stemM + m;
    add(k, sz + l * stemM + ((m + 1) % stemM));
    if (l) add(k, k - stemM);
  }
  // Ancora o topo do tronco e do cerebelo ao hemisfério mais próximo.
  const anchor = (k: number) => {
    let best = 0, bd = 1e9;
    for (let j = 0; j < nH; j++) {
      const dx = pts[k][0] - pts[j][0], dy = pts[k][1] - pts[j][1], dz = pts[k][2] - pts[j][2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < bd) { bd = d; best = j; }
    }
    add(k, best);
  };
  for (let m = 0; m < stemM; m++) anchor(sz + m);
  for (let j = 0; j < ring; j += 2) anchor(nH + (rows - 1) * ring + j);

  return { pts, normals, nH, ea: Int32Array.from(ea), eb: Int32Array.from(eb), nbr };
}

const cssRgb = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).join(",") || "237,239,238";

const DASH = [2, 3];
const NODASH: number[] = [];

export function BrainGraph({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 767px)").matches;
    const { pts, normals, nH, ea, eb, nbr } = buildBrain(small ? SIZES_MOBILE : SIZES_DESKTOP);
    const N = pts.length, E = ea.length;
    const proj = new Float32Array(N * 3); // sx, sy, near(0..1)
    const lit = new Float32Array(N);
    const nodeBand = new Uint8Array(N);
    const edgeBand = new Uint8Array(E);
    const edgeOrder = new Int32Array(E);
    const bandStart = new Int32Array(5);
    const bandPos = new Int32Array(4);

    let ink = "", glow = "";
    const edgeStyle: string[] = [], nodeStyle: string[] = [];
    const setColors = () => {
      ink = cssRgb("--ink"); glow = cssRgb("--glow");
      for (let b = 0; b < 4; b++) {
        edgeStyle[b] = `rgba(${ink},${0.05 + b * 0.075})`;
        nodeStyle[b] = `rgba(${ink},${0.2 + b * 0.2})`;
      }
    };
    setColors();
    const monoFont = getComputedStyle(canvas).getPropertyValue("--font-mono").trim() || "ui-monospace";
    const themeObs = new MutationObserver(() => { setColors(); if (!running) draw(0); });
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
    let cy = 1, sy = 0, cx = 1, sx = 0;
    const setRot = () => { cy = Math.cos(rotY); sy = Math.sin(rotY); cx = Math.cos(rotX); sx = Math.sin(rotX); };

    const project = (p: V3, out: Float32Array | number[], k: number) => {
      const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
      const y1 = p[1] * cx - z1 * sx, z2 = p[1] * sx + z1 * cx;
      const F = 3.2, persp = F / (F + z2), scale = Math.min(w, h) * 0.42;
      out[k] = w / 2 + x1 * scale * persp;
      out[k + 1] = h / 2 - y1 * scale * persp;
      out[k + 2] = Math.min(1, Math.max(0, (1 - z2) / 2));
    };

    // Pulsos em pool fixo (sem alocação por frame).
    const PN = small ? 10 : 18, PMAX = PN * 2;
    const pA = new Int32Array(PMAX), pB = new Int32Array(PMAX);
    const pT = new Float32Array(PMAX), pD = new Float32Array(PMAX);
    let pc = 0;
    type Idea = { node: number; word: string; age: number; dist: number };
    const ideas: Idea[] = [];
    let wordIdx = Math.floor(Math.random() * IDEAS.length);
    let ideaTimer = 0;

    const spawnPulse = (from?: number, t0 = 0) => {
      if (pc >= PMAX) return;
      const a = from ?? Math.floor(Math.random() * N);
      if (!nbr[a].length) return;
      pA[pc] = a; pB[pc] = nbr[a][Math.floor(Math.random() * nbr[a].length)];
      pD[pc] = 380 + Math.random() * 520; pT[pc] = t0 * pD[pc]; pc++;
    };

    const spawnIdea = () => {
      // Prefere nós na silhueta (normal girada mais lateral), para a ideia sair para o lado e não para a câmera.
      let best = 0, bestScore = -1;
      for (let k = 0; k < 14; k++) {
        const i = Math.floor(Math.random() * nH);
        const nx = normals[i][0] * Math.cos(rotY) + normals[i][2] * Math.sin(rotY);
        const score = Math.abs(nx) + Math.max(0, normals[i][1]) * 0.6;
        if (score > bestScore && !ideas.some((d) => d.node === i)) { best = i; bestScore = score; }
      }
      ideas.push({ node: best, word: IDEAS[wordIdx++ % IDEAS.length], age: 0, dist: 0.55 + Math.random() * 0.35 });
      lit[best] = 1;
    };

    const ip: V3 = [0, 0, 0];
    const tmp = [0, 0, 0];
    function draw(dt: number) {
      const c = ctx!;
      c.clearRect(0, 0, w, h);
      setRot();
      for (let i = 0; i < N; i++) {
        project(pts[i], proj, i * 3);
        nodeBand[i] = Math.min(3, Math.floor(proj[i * 3 + 2] * 4));
      }

      // Arestas: ordena por faixa de profundidade (counting sort) e faz um stroke por faixa.
      bandStart.fill(0);
      for (let e = 0; e < E; e++) {
        const b = Math.min(3, Math.floor((proj[ea[e] * 3 + 2] + proj[eb[e] * 3 + 2]) * 2));
        edgeBand[e] = b; bandStart[b + 1]++;
      }
      for (let b = 0; b < 4; b++) { bandStart[b + 1] += bandStart[b]; bandPos[b] = bandStart[b]; }
      for (let e = 0; e < E; e++) edgeOrder[bandPos[edgeBand[e]]++] = e;
      c.lineWidth = 0.6;
      for (let b = 0; b < 4; b++) {
        c.beginPath();
        for (let k = bandStart[b]; k < bandStart[b + 1]; k++) {
          const e = edgeOrder[k], i = ea[e] * 3, j = eb[e] * 3;
          c.moveTo(proj[i], proj[i + 1]);
          c.lineTo(proj[j], proj[j + 1]);
        }
        c.strokeStyle = edgeStyle[b];
        c.stroke();
      }

      // Nós por faixa (mais próximos: maiores e mais opacos).
      for (let b = 0; b < 4; b++) {
        c.beginPath();
        for (let i = 0; i < N; i++) {
          if (nodeBand[i] !== b) continue;
          const r = 0.5 + proj[i * 3 + 2] * 1.6;
          c.moveTo(proj[i * 3] + r, proj[i * 3 + 1]);
          c.arc(proj[i * 3], proj[i * 3 + 1], r, 0, Math.PI * 2);
        }
        c.fillStyle = nodeStyle[b];
        c.fill();
      }
      // Halo suave nos nós mais próximos da câmera.
      c.beginPath();
      for (let i = 0; i < N; i++) {
        if (proj[i * 3 + 2] < 0.74) continue;
        const r = 3.4 + proj[i * 3 + 2] * 2;
        c.moveTo(proj[i * 3] + r, proj[i * 3 + 1]);
        c.arc(proj[i * 3], proj[i * 3 + 1], r, 0, Math.PI * 2);
      }
      c.fillStyle = `rgba(${glow},0.09)`;
      c.fill();

      // Nós acesos (sinapses recentes).
      for (let i = 0; i < N; i++) {
        if (lit[i] < 0.04) continue;
        const x = proj[i * 3], y = proj[i * 3 + 1], z = proj[i * 3 + 2];
        c.fillStyle = `rgba(${glow},${lit[i] * 0.18 * (0.4 + z)})`;
        c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill();
        c.fillStyle = `rgba(${glow},${lit[i] * (0.5 + z * 0.5)})`;
        c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill();
        lit[i] = Math.max(0, lit[i] - dt / 900);
      }

      // Impulsos percorrendo as arestas (com rastro).
      c.lineWidth = 1.1;
      for (let k = pc - 1; k >= 0; k--) {
        pT[k] += dt;
        const e = Math.min(1, pT[k] / pD[k]);
        const a = pA[k] * 3, b = pB[k] * 3;
        const dx = proj[b] - proj[a], dy = proj[b + 1] - proj[a + 1];
        const x = proj[a] + dx * e, y = proj[a + 1] + dy * e;
        const z = (proj[a + 2] + proj[b + 2]) / 2;
        const e0 = Math.max(0, e - 0.4);
        c.strokeStyle = `rgba(${glow},${0.55 * (0.3 + z)})`;
        c.beginPath(); c.moveTo(proj[a] + dx * e0, proj[a + 1] + dy * e0); c.lineTo(x, y); c.stroke();
        c.fillStyle = `rgba(${glow},${0.2 * (0.3 + z)})`;
        c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
        c.fillStyle = `rgba(${glow},${0.55 + z * 0.45})`;
        c.beginPath(); c.arc(x, y, 1.4, 0, Math.PI * 2); c.fill();
        if (e >= 1) {
          const nb = pB[k];
          pc--; pA[k] = pA[pc]; pB[k] = pB[pc]; pT[k] = pT[pc]; pD[k] = pD[pc];
          lit[nb] = Math.max(lit[nb], 0.8);
          if (Math.random() < 0.72 && pc < PMAX) spawnPulse(nb);
        }
      }

      // Ideias: nó que se desprende da superfície, ligado por uma aresta, com rótulo.
      c.font = `500 11px ${monoFont}, ui-monospace, monospace`;
      c.textBaseline = "middle";
      for (let k = ideas.length - 1; k >= 0; k--) {
        const d = ideas[k];
        d.age += dt;
        const travel = Math.min(1, d.age / 2600);
        const e = 1 - Math.pow(1 - travel, 3);
        const alpha = d.age < 5200 ? Math.min(1, d.age / 400) : Math.max(0, 1 - (d.age - 5200) / 1200);
        if (alpha <= 0 && d.age > 5200) { ideas.splice(k, 1); continue; }
        const p = pts[d.node], nn = normals[d.node];
        ip[0] = p[0] + nn[0] * d.dist * e; ip[1] = p[1] + nn[1] * d.dist * e + 0.08 * e; ip[2] = p[2] + nn[2] * d.dist * e;
        project(ip, tmp, 0);
        const ox = proj[d.node * 3], oy = proj[d.node * 3 + 1];
        const x = tmp[0], y = tmp[1];
        c.strokeStyle = `rgba(${glow},${0.45 * alpha})`;
        c.lineWidth = 0.8;
        c.setLineDash(DASH);
        c.beginPath(); c.moveTo(ox, oy); c.lineTo(x, y); c.stroke();
        c.setLineDash(NODASH);
        c.fillStyle = `rgba(${glow},${0.16 * alpha})`;
        c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fill();
        c.fillStyle = `rgba(${glow},${alpha})`;
        c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill();
        const tw = c.measureText(d.word).width;
        // Rótulo para o lado de fora, mas sem sair do canvas.
        const left = x < w / 2 ? x - 12 - tw > 4 : x + 12 + tw > w - 4;
        c.textAlign = left ? "right" : "left";
        c.fillStyle = `rgba(${ink},${0.85 * alpha * Math.min(1, travel * 1.6)})`;
        c.fillText(d.word, x + (left ? -12 : 12), y);
      }
    }

    // Quadro estático para movimento reduzido: três ideias fora da superfície e alguns pulsos a meio caminho.
    if (reduced) {
      for (let k = 0; k < 3; k++) { spawnIdea(); ideas[k].age = 3000; }
      for (let k = 0; k < 6; k++) spawnPulse(undefined, 0.3 + Math.random() * 0.5);
    }

    let running = false, raf = 0, last = 0, visible = true;
    const loop = (t: number) => {
      const dt = Math.min(50, last ? t - last : 16);
      last = t;
      if (!dragging) { velY += (AUTO - velY) * 0.03; }
      rotY += velY * dt * 0.06;
      ideaTimer += dt;
      if (ideaTimer > 1300 && ideas.length < 5) { spawnIdea(); ideaTimer = 0; }
      while (pc < PN) spawnPulse();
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
