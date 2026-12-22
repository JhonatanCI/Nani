/* ============================================================
   bouquet.js — Ramo de tulipanes generado con código
   ------------------------------------------------------------
   Motor propio en Canvas 2D:
   1. Dibuja un ramo procedural (papel, tallos, hojas, tulipanes,
      listón, flores silvestres y pétalos) en un lienzo pequeño.
   2. Lo amplía como mosaico pixelado, sin texto ni texturas encima.
   3. Lo compone sobre un fondo negro violáceo con polvo lila.
   Sin modelos 3D, sin librerías externas.
   ============================================================ */

(function () {
  'use strict';

  const TAU = Math.PI * 2;

  /* ---------- Utilidades ---------- */
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t, s = 1.35) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  const seg = (T, a, b) => easeOutCubic(clamp((T - a) / (b - a)));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const target = amt < 0 ? 0 : 255;
    const p = Math.abs(amt);
    const mix = (v) => Math.round(lerp(v, target, p));
    return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Mundo del ramo ---------- */
  const WORLD = { xMin: -1.26, xMax: 1.26, yMin: -1.18, yMax: 1.34 };
  const ASSEMBLY_DURATION = 3.4;

  /* Paletas de tulipán: [pétalo trasero central, pétalos traseros, lateral izq, lateral der, pétalo frontal, sombra, brillo] */
  const PALETTES = [
    ['#35105f', '#4a1a82', '#6b2cae', '#7c3cc2', '#9858df', '#250743', '#e2ccff'], // violeta real
    ['#45156b', '#5e1e8c', '#8228b4', '#963cc8', '#b35ce2', '#300b4d', '#f1dcff'], // orquídea
    ['#2a0e42', '#3b145c', '#511b78', '#62248c', '#7d38ab', '#1d0730', '#cdb0f4'], // berenjena
    ['#48276d', '#603690', '#7c4cb8', '#8f5fcb', '#ae80e4', '#341a54', '#f4e8ff'], // lila
  ];

  /* Tulipanes: x, y (base de la flor), s (escala), rot, pal (paleta), layer (0 atrás, 1 medio, 2 frente), d (retraso) */
  const TULIPS = [
    { x: -0.48, y: 0.63, s: 0.55, rot: -0.14, pal: 3, layer: 0, d: 0.30 },
    { x: -0.18, y: 0.71, s: 0.56, rot: -0.05, pal: 0, layer: 0, d: 0.16 },
    { x: 0.18, y: 0.71, s: 0.56, rot: 0.05, pal: 1, layer: 0, d: 0.20 },
    { x: 0.48, y: 0.62, s: 0.55, rot: 0.14, pal: 2, layer: 0, d: 0.34 },

    { x: -0.68, y: 0.40, s: 0.57, rot: -0.20, pal: 2, layer: 1, d: 0.42 },
    { x: -0.36, y: 0.45, s: 0.59, rot: -0.08, pal: 1, layer: 1, d: 0.24 },
    { x: 0.00, y: 0.43, s: 0.60, rot: 0.00, pal: 0, layer: 1, d: 0.10 },
    { x: 0.36, y: 0.45, s: 0.59, rot: 0.08, pal: 2, layer: 1, d: 0.28 },
    { x: 0.68, y: 0.39, s: 0.57, rot: 0.20, pal: 3, layer: 1, d: 0.46 },

    { x: -0.54, y: 0.13, s: 0.60, rot: -0.12, pal: 0, layer: 2, d: 0.48 },
    { x: -0.19, y: 0.08, s: 0.62, rot: -0.04, pal: 2, layer: 2, d: 0.36 },
    { x: 0.19, y: 0.08, s: 0.62, rot: 0.04, pal: 1, layer: 2, d: 0.40 },
    { x: 0.54, y: 0.13, s: 0.60, rot: 0.12, pal: 0, layer: 2, d: 0.52 },
    { x: 0.00, y: 0.29, s: 0.61, rot: 0.00, pal: 2, layer: 2, d: 0.22 },
  ];

  const STEM_COLORS = ['#3a5138', '#44603d', '#4f6e44', '#405a3a'];

  /* Hojas: punto de origen, control, punta, ancho, color, retraso */
  const LEAVES = [
    { p0: [-0.05, -0.30], c: [-0.62, -0.16], tip: [-1.12, 0.16], w: 0.080, col: '#35503a', d: 0.02, phase: 0.3 },
    { p0: [0.05, -0.30], c: [0.62, -0.16], tip: [1.12, 0.16], w: 0.080, col: '#3b5940', d: 0.06, phase: 1.1 },
    { p0: [-0.04, -0.18], c: [-0.58, 0.06], tip: [-1.02, 0.48], w: 0.086, col: '#416246', d: 0.10, phase: 2.0 },
    { p0: [0.04, -0.18], c: [0.58, 0.06], tip: [1.02, 0.48], w: 0.086, col: '#4a6c4d', d: 0.14, phase: 2.8 },
    { p0: [-0.02, -0.10], c: [-0.38, 0.24], tip: [-0.88, 0.72], w: 0.075, col: '#4f7250', d: 0.18, phase: 3.5 },
    { p0: [0.02, -0.10], c: [0.38, 0.24], tip: [0.88, 0.72], w: 0.075, col: '#456746', d: 0.22, phase: 4.3 },
    { p0: [-0.02, 0.00], c: [-0.19, 0.34], tip: [-0.50, 0.84], w: 0.064, col: '#587b57', d: 0.26, phase: 5.0 },
    { p0: [0.02, 0.00], c: [0.19, 0.34], tip: [0.50, 0.84], w: 0.064, col: '#527453', d: 0.30, phase: 5.8 },
    { p0: [0.00, -0.02], c: [0.05, 0.30], tip: [0.07, 0.72], w: 0.058, col: '#638666', d: 0.34, phase: 6.4 },
  ];

  /* Ramitas de flores silvestres (baby's breath), en tonos lilas */
  const SPRIGS = [
    { x: -0.84, y: 1.04, n: 4, r: 0.09, dot: 0.022, d: 0.12, cols: ['#e6d6ff', '#c9b0ff', '#f4ecff'] },
    { x: 0.86, y: 1.06, n: 4, r: 0.09, dot: 0.022, d: 0.16, cols: ['#e6d6ff', '#c9b0ff', '#f4ecff'] },
    { x: -1.02, y: 0.58, n: 3, r: 0.08, dot: 0.021, d: 0.20, cols: ['#e6d6ff', '#c9b0ff'] },
    { x: 1.02, y: 0.60, n: 3, r: 0.08, dot: 0.021, d: 0.24, cols: ['#e6d6ff', '#f4ecff'] },
    { x: -0.96, y: 0.08, n: 3, r: 0.075, dot: 0.020, d: 0.28, cols: ['#e6d6ff', '#c9b0ff'] },
    { x: 0.96, y: 0.10, n: 3, r: 0.075, dot: 0.020, d: 0.32, cols: ['#e6d6ff', '#f4ecff'] },
  ];

  /* ============================================================
     Dibujo de piezas del ramo (coordenadas del mundo, y hacia arriba)
     ============================================================ */

  function drawBackWrap(g) {
    const grad = g.createLinearGradient(-0.9, 0.2, 0.9, -0.9);
    grad.addColorStop(0, '#5a3a70');
    grad.addColorStop(0.45, '#3d2452');
    grad.addColorStop(1, '#22122f');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, -1.07);
    g.lineTo(-0.93, 0.20);
    g.quadraticCurveTo(-0.62, 0.08, -0.30, 0.24);
    g.lineTo(0.30, 0.24);
    g.quadraticCurveTo(0.62, 0.08, 0.93, 0.20);
    g.closePath();
    g.fill();

    // Sombra interior
    g.fillStyle = 'rgba(12, 5, 22, 0.38)';
    g.beginPath();
    g.moveTo(0, -1.07);
    g.lineTo(-0.64, 0.02);
    g.quadraticCurveTo(0, 0.20, 0.64, 0.02);
    g.closePath();
    g.fill();

    // Brillo del borde superior
    g.strokeStyle = 'rgba(226, 208, 255, 0.46)';
    g.lineWidth = 0.028;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-0.93, 0.20);
    g.quadraticCurveTo(-0.62, 0.08, -0.30, 0.24);
    g.stroke();
    g.beginPath();
    g.moveTo(0.30, 0.24);
    g.quadraticCurveTo(0.62, 0.08, 0.93, 0.20);
    g.stroke();
  }

  function drawFrontWrap(g) {
    // Cono principal
    const grad = g.createLinearGradient(0, -1.08, 0, 0.08);
    grad.addColorStop(0, '#261334');
    grad.addColorStop(0.32, '#45265c');
    grad.addColorStop(0.70, '#694482');
    grad.addColorStop(1, '#8b63a2');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, -1.08);
    g.lineTo(-0.85, 0.06);
    g.quadraticCurveTo(-0.45, -0.12, 0.0, -0.02);
    g.quadraticCurveTo(0.45, -0.12, 0.85, 0.06);
    g.closePath();
    g.fill();

    // Sombreado lateral y pliegues
    g.save();
    g.clip();
    const shade = g.createLinearGradient(-0.86, 0, 0.86, 0);
    shade.addColorStop(0.00, 'rgba(14, 5, 26, 0.62)');
    shade.addColorStop(0.22, 'rgba(38, 20, 58, 0.18)');
    shade.addColorStop(0.46, 'rgba(236, 218, 255, 0.20)');
    shade.addColorStop(0.66, 'rgba(228, 208, 255, 0.10)');
    shade.addColorStop(0.84, 'rgba(64, 36, 86, 0.12)');
    shade.addColorStop(1.00, 'rgba(12, 4, 22, 0.58)');
    g.fillStyle = shade;
    g.fillRect(-1.1, -1.2, 2.2, 1.45);

    // Pliegues verticales que salen de la punta
    g.lineCap = 'round';
    const folds = [-0.48, -0.20, 0.12, 0.44];
    folds.forEach((xt, i) => {
      g.strokeStyle = i % 2 === 0 ? 'rgba(30, 12, 48, 0.28)' : 'rgba(236, 220, 255, 0.20)';
      g.lineWidth = 0.022;
      g.beginPath();
      g.moveTo(0.02, -1.02);
      g.quadraticCurveTo(xt * 0.35, -0.52, xt, 0.02);
      g.stroke();
    });

    // Luz cálida en el centro
    const glow = g.createRadialGradient(0.08, -0.45, 0.02, 0.08, -0.45, 0.55);
    glow.addColorStop(0, 'rgba(232, 210, 255, 0.16)');
    glow.addColorStop(1, 'rgba(232, 210, 255, 0)');
    g.fillStyle = glow;
    g.fillRect(-0.7, -1.05, 1.4, 1.1);
    g.restore();

    // Alas laterales dobladas
    const leftWing = g.createLinearGradient(-0.92, 0.12, -0.1, -1.0);
    leftWing.addColorStop(0, '#7b568f');
    leftWing.addColorStop(0.55, '#593b6f');
    leftWing.addColorStop(1, '#3e2852');
    g.fillStyle = leftWing;
    g.beginPath();
    g.moveTo(-0.03, -1.06);
    g.lineTo(-0.93, 0.14);
    g.quadraticCurveTo(-0.86, 0.03, -0.79, 0.02);
    g.lineTo(-0.65, -0.08);
    g.closePath();
    g.fill();

    const rightWing = g.createLinearGradient(0.92, 0.12, 0.1, -1.0);
    rightWing.addColorStop(0, '#906ba6');
    rightWing.addColorStop(0.55, '#69507f');
    rightWing.addColorStop(1, '#4a325f');
    g.fillStyle = rightWing;
    g.beginPath();
    g.moveTo(0.03, -1.06);
    g.lineTo(0.93, 0.14);
    g.quadraticCurveTo(0.86, 0.03, 0.79, 0.02);
    g.lineTo(0.65, -0.08);
    g.closePath();
    g.fill();

    // Líneas de doblez
    g.strokeStyle = 'rgba(26, 10, 42, 0.45)';
    g.lineWidth = 0.024;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(-0.64, -0.08); g.lineTo(-0.03, -1.04); g.stroke();
    g.beginPath(); g.moveTo(0.64, -0.08); g.lineTo(0.03, -1.04); g.stroke();
    g.strokeStyle = 'rgba(236, 220, 255, 0.35)';
    g.lineWidth = 0.018;
    g.beginPath(); g.moveTo(-0.70, -0.06); g.lineTo(-0.08, -1.01); g.stroke();
    g.beginPath(); g.moveTo(0.70, -0.06); g.lineTo(0.08, -1.01); g.stroke();

    // Borde superior del papel
    g.strokeStyle = 'rgba(238, 224, 255, 0.55)';
    g.lineWidth = 0.03;
    g.beginPath();
    g.moveTo(-0.85, 0.06);
    g.quadraticCurveTo(-0.45, -0.12, 0.0, -0.02);
    g.quadraticCurveTo(0.45, -0.12, 0.85, 0.06);
    g.stroke();
  }

  function drawRibbon(g, p) {
    if (p <= 0) return;
    const kx = 0.01;
    const ky = -0.62;
    g.save();
    g.globalAlpha = clamp(p * 1.6, 0, 1);
    g.translate(kx, ky);
    const sc = (0.64 + 0.36 * easeOutBack(clamp(p, 0, 1), 1.25)) * 1.28;
    g.scale(sc, sc);
    g.translate(-kx, -ky);

    // Banda que rodea el cono
    const band = g.createLinearGradient(-0.29, 0, 0.29, 0);
    band.addColorStop(0, '#3f1b63');
    band.addColorStop(0.28, '#7a3ab8');
    band.addColorStop(0.55, '#c39bf0');
    band.addColorStop(0.82, '#8a48c9');
    band.addColorStop(1, '#3b185e');
    g.fillStyle = band;
    g.beginPath();
    g.moveTo(-0.292, -0.652);
    g.quadraticCurveTo(0, -0.628, 0.292, -0.652);
    g.lineTo(0.276, -0.590);
    g.quadraticCurveTo(0, -0.566, -0.276, -0.590);
    g.closePath();
    g.fill();

    // Cola izquierda
    const tailL = g.createLinearGradient(-0.25, -0.64, -0.15, -0.98);
    tailL.addColorStop(0, '#6b35a4');
    tailL.addColorStop(1, '#3a175c');
    g.fillStyle = tailL;
    g.beginPath();
    g.moveTo(-0.03, -0.62);
    g.bezierCurveTo(-0.10, -0.74, -0.19, -0.85, -0.31, -0.98);
    g.lineTo(-0.20, -0.95);
    g.lineTo(-0.16, -1.03);
    g.bezierCurveTo(-0.08, -0.89, 0.00, -0.76, 0.03, -0.63);
    g.closePath();
    g.fill();

    // Cola derecha
    const tailR = g.createLinearGradient(0.10, -0.64, 0.25, -0.96);
    tailR.addColorStop(0, '#a56fe0');
    tailR.addColorStop(1, '#5a2a8a');
    g.fillStyle = tailR;
    g.beginPath();
    g.moveTo(0.03, -0.62);
    g.bezierCurveTo(0.11, -0.72, 0.22, -0.81, 0.35, -0.91);
    g.lineTo(0.26, -0.96);
    g.lineTo(0.20, -0.90);
    g.bezierCurveTo(0.11, -0.80, 0.04, -0.72, -0.01, -0.63);
    g.closePath();
    g.fill();

    // Lazo izquierdo
    const loopL = g.createLinearGradient(-0.40, -0.80, -0.02, -0.56);
    loopL.addColorStop(0, '#5e2b92');
    loopL.addColorStop(0.55, '#9a63d8');
    loopL.addColorStop(1, '#d4b8f8');
    g.fillStyle = loopL;
    g.beginPath();
    g.moveTo(0.0, -0.62);
    g.bezierCurveTo(-0.12, -0.81, -0.42, -0.83, -0.41, -0.66);
    g.bezierCurveTo(-0.40, -0.49, -0.12, -0.53, 0.0, -0.62);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(42, 16, 70, 0.55)';
    g.lineWidth = 0.024;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-0.06, -0.626);
    g.quadraticCurveTo(-0.21, -0.70, -0.32, -0.662);
    g.stroke();
    g.strokeStyle = 'rgba(240, 228, 255, 0.45)';
    g.lineWidth = 0.022;
    g.beginPath();
    g.moveTo(-0.08, -0.585);
    g.quadraticCurveTo(-0.22, -0.60, -0.34, -0.625);
    g.stroke();

    // Lazo derecho
    const loopR = g.createLinearGradient(0.02, -0.80, 0.42, -0.56);
    loopR.addColorStop(0, '#e0ccff');
    loopR.addColorStop(0.5, '#a875e3');
    loopR.addColorStop(1, '#63309a');
    g.fillStyle = loopR;
    g.beginPath();
    g.moveTo(0.01, -0.62);
    g.bezierCurveTo(0.13, -0.83, 0.44, -0.83, 0.42, -0.65);
    g.bezierCurveTo(0.40, -0.47, 0.12, -0.52, 0.01, -0.62);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(42, 16, 70, 0.5)';
    g.lineWidth = 0.024;
    g.beginPath();
    g.moveTo(0.07, -0.628);
    g.quadraticCurveTo(0.22, -0.71, 0.34, -0.66);
    g.stroke();
    g.strokeStyle = 'rgba(244, 234, 255, 0.5)';
    g.lineWidth = 0.022;
    g.beginPath();
    g.moveTo(0.09, -0.585);
    g.quadraticCurveTo(0.24, -0.60, 0.36, -0.63);
    g.stroke();

    // Nudo
    const knot = g.createLinearGradient(-0.07, -0.58, 0.09, -0.66);
    knot.addColorStop(0, '#efe2ff');
    knot.addColorStop(0.55, '#b88cf0');
    knot.addColorStop(1, '#6d3aa6');
    g.fillStyle = knot;
    g.beginPath();
    g.ellipse(0.01, -0.62, 0.088, 0.066, 0.12, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255, 246, 255, 0.6)';
    g.beginPath();
    g.ellipse(-0.016, -0.600, 0.030, 0.017, -0.3, 0, TAU);
    g.fill();

    g.restore();
  }

  function drawLeaf(g, leaf, p, time) {
    if (p <= 0) return;
    const N = 16;
    const left = [];
    const right = [];
    const spine = [];
    const cx = leaf.c[0] + Math.sin(time * 0.8 + leaf.phase) * 0.018;
    const cy = leaf.c[1];
    const x0 = leaf.p0[0], y0 = leaf.p0[1], x2 = leaf.tip[0], y2 = leaf.tip[1];

    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const tt = u * p;
      const mt = 1 - tt;
      const x = mt * mt * x0 + 2 * mt * tt * cx + tt * tt * x2;
      const y = mt * mt * y0 + 2 * mt * tt * cy + tt * tt * y2;
      const dx = 2 * mt * (cx - x0) + 2 * tt * (x2 - cx);
      const dy = 2 * mt * (cy - y0) + 2 * tt * (y2 - cy);
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const w = leaf.w * Math.pow(Math.sin(Math.PI * Math.pow(tt, 0.72)), 0.9) * (1 - 0.18 * tt);
      left.push([x + nx * w, y + ny * w]);
      right.push([x - nx * w, y - ny * w]);
      spine.push([x, y]);
    }

    g.fillStyle = leaf.col;
    g.beginPath();
    g.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i++) g.lineTo(left[i][0], left[i][1]);
    for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
    g.closePath();
    g.fill();

    // Nervadura
    g.strokeStyle = 'rgba(204, 226, 180, 0.36)';
    g.lineWidth = 0.018;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(spine[0][0], spine[0][1]);
    for (let i = 1; i < spine.length; i++) g.lineTo(spine[i][0], spine[i][1]);
    g.stroke();
  }

  function drawStem(g, t, index) {
    const ex = t.x;
    const ey = t.y + 0.04;
    g.strokeStyle = STEM_COLORS[index % STEM_COLORS.length];
    g.lineWidth = t.layer === 0 ? 0.027 : 0.032;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, -0.86);
    g.bezierCurveTo(ex * 0.06, -0.48, ex * 0.56, t.y * 0.5 - 0.16, ex, ey);
    g.stroke();
  }

  function drawTulip(g, t, open, sway) {
    const pal = PALETTES[t.pal];
    g.save();
    g.translate(t.x, t.y);
    g.rotate(t.rot + sway + (1 - open) * 0.10 * (t.x < 0 ? -1 : 1));
    const sc = t.s * (0.60 + 0.40 * open);
    g.scale(sc, sc);
    g.lineJoin = 'round';

    // Halo oscuro para separar cada flor de las que quedan detrás
    g.fillStyle = 'rgba(18, 5, 34, 0.50)';
    g.beginPath();
    g.ellipse(0, 0.48, 0.54, 0.56, 0, 0, TAU);
    g.fill();

    /* La flor se dibuja como una copa de tulipán:
       3 pétalos traseros (más oscuros) + 3 delanteros.
       El frontal es alargado y con punta; los laterales envuelven la copa
       y sus puntas se abren ligeramente hacia fuera. */

    // 1. Pétalo trasero central
    const backCenter = g.createLinearGradient(0, 0.05, 0, 1.0);
    backCenter.addColorStop(0, shade(pal[0], -0.16));
    backCenter.addColorStop(0.6, pal[0]);
    backCenter.addColorStop(1, shade(pal[0], 0.20));
    g.fillStyle = backCenter;
    g.beginPath();
    g.moveTo(0, 0.03);
    g.bezierCurveTo(-0.20, 0.16, -0.25, 0.54, -0.13, 0.83);
    g.quadraticCurveTo(0, 0.99, 0.13, 0.83);
    g.bezierCurveTo(0.25, 0.54, 0.20, 0.16, 0, 0.03);
    g.fill();

    // 2. Pétalos traseros laterales (asoman entre el central y los laterales)
    const drawBackSide = (dir) => {
      const grad = g.createLinearGradient(dir * 0.04, 0.08, dir * 0.36, 0.9);
      grad.addColorStop(0, shade(pal[1], -0.18));
      grad.addColorStop(0.58, pal[1]);
      grad.addColorStop(1, shade(pal[1], 0.18));
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(dir * 0.02, 0.03);
      g.bezierCurveTo(dir * 0.18, 0.10, dir * 0.36, 0.32, dir * 0.36, 0.56);
      g.bezierCurveTo(dir * 0.36, 0.72, dir * 0.29, 0.83, dir * 0.20, 0.90);
      g.bezierCurveTo(dir * 0.16, 0.78, dir * 0.11, 0.55, dir * 0.07, 0.34);
      g.bezierCurveTo(dir * 0.04, 0.20, dir * 0.02, 0.09, dir * 0.02, 0.03);
      g.closePath();
      g.fill();
    };
    drawBackSide(-1);
    drawBackSide(1);

    // 3. Pétalos laterales delanteros, envolviendo la copa
    const drawSide = (dir, color) => {
      const grad = g.createLinearGradient(dir * 0.44, 0.45, dir * 0.06, 0.5);
      grad.addColorStop(0, shade(color, 0.16));
      grad.addColorStop(0.48, color);
      grad.addColorStop(1, pal[5]);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(dir * 0.05, 0.0);
      g.bezierCurveTo(dir * 0.27, 0.05, dir * 0.46, 0.27, dir * 0.46, 0.54);
      g.bezierCurveTo(dir * 0.46, 0.72, dir * 0.44, 0.86, dir * 0.40, 0.94);
      g.quadraticCurveTo(dir * 0.385, 0.985, dir * 0.36, 0.95);
      g.bezierCurveTo(dir * 0.32, 0.85, dir * 0.26, 0.65, dir * 0.19, 0.47);
      g.bezierCurveTo(dir * 0.13, 0.30, dir * 0.07, 0.12, dir * 0.05, 0.0);
      g.closePath();
      g.fill();

      // Borde exterior iluminado
      g.strokeStyle = pal[6];
      g.globalAlpha = 0.38;
      g.lineWidth = 0.026;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(dir * 0.33, 0.14);
      g.bezierCurveTo(dir * 0.43, 0.31, dir * 0.45, 0.57, dir * 0.39, 0.90);
      g.stroke();
      g.globalAlpha = 1;
    };
    drawSide(-1, pal[2]);
    drawSide(1, pal[3]);

    // 4. Pétalo frontal central, alargado y con punta
    const centerGrad = g.createLinearGradient(0, 0.02, 0, 1.0);
    centerGrad.addColorStop(0, shade(pal[4], -0.26));
    centerGrad.addColorStop(0.40, pal[4]);
    centerGrad.addColorStop(0.78, shade(pal[4], 0.12));
    centerGrad.addColorStop(1, pal[6]);
    g.fillStyle = centerGrad;
    g.beginPath();
    g.moveTo(0, 0.01);
    g.bezierCurveTo(-0.22, 0.14, -0.29, 0.50, -0.17, 0.78);
    g.bezierCurveTo(-0.11, 0.90, -0.04, 0.97, 0, 1.03);
    g.bezierCurveTo(0.04, 0.97, 0.11, 0.90, 0.17, 0.78);
    g.bezierCurveTo(0.29, 0.50, 0.22, 0.14, 0, 0.01);
    g.closePath();
    g.fill();

    // Costura central y brillo del pétalo frontal
    g.strokeStyle = pal[5];
    g.globalAlpha = 0.34;
    g.lineWidth = 0.020;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0.14);
    g.quadraticCurveTo(-0.035, 0.48, 0, 0.84);
    g.stroke();
    g.globalAlpha = 0.5;
    g.strokeStyle = pal[6];
    g.lineWidth = 0.022;
    g.beginPath();
    g.moveTo(0.045, 0.22);
    g.quadraticCurveTo(0.085, 0.44, 0.06, 0.64);
    g.stroke();
    g.globalAlpha = 1;

    // 5. Cáliz verde en la base (une la flor con el tallo)
    const calyx = g.createLinearGradient(-0.12, 0, 0.12, 0);
    calyx.addColorStop(0, '#2b422f');
    calyx.addColorStop(0.55, '#476643');
    calyx.addColorStop(1, '#324c35');
    g.fillStyle = calyx;
    g.beginPath();
    g.moveTo(-0.13, 0.14);
    g.quadraticCurveTo(-0.08, -0.02, 0, -0.02);
    g.quadraticCurveTo(0.08, -0.02, 0.13, 0.14);
    g.quadraticCurveTo(0.06, 0.075, 0, 0.075);
    g.quadraticCurveTo(-0.06, 0.075, -0.13, 0.14);
    g.closePath();
    g.fill();

    g.restore();
  }

  function drawSprigs(g, T) {
    SPRIGS.forEach((s, idx) => {
      const p = seg(T, 1.25 + s.d, 1.95 + s.d);
      if (p <= 0) return;
      g.save();
      g.globalAlpha = clamp(p * 1.4, 0, 1);
      g.lineCap = 'round';
      for (let i = 0; i < s.n; i++) {
        const a = (i / s.n) * TAU + idx * 1.37;
        const rad = s.r * (0.55 + (((i * 37 + idx * 11) % 10) / 10) * 0.6);
        const x = s.x + Math.cos(a) * rad;
        const y = s.y + Math.sin(a) * rad * 0.8;
        g.strokeStyle = 'rgba(124, 150, 112, 0.8)';
        g.lineWidth = 0.018;
        g.beginPath();
        g.moveTo(s.x, s.y);
        g.lineTo(x, y);
        g.stroke();
        g.fillStyle = s.cols[i % s.cols.length];
        g.beginPath();
        g.arc(x, y, s.dot * (0.75 + ((i * 7 + idx) % 4) / 8), 0, TAU);
        g.fill();
      }
      g.restore();
    });
  }

  /* ---------- Pétalos ---------- */
  function drawParticle(g, p, alpha) {
    const sz = p.size;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.globalAlpha = alpha;
    g.fillStyle = p.color;
    g.beginPath();
    g.moveTo(0, -sz);
    g.bezierCurveTo(sz * 0.95, -sz * 0.35, sz * 0.72, sz * 0.68, 0, sz);
    g.bezierCurveTo(-sz * 0.72, sz * 0.68, -sz * 0.95, -sz * 0.35, 0, -sz);
    g.fill();
    g.restore();
  }

  /* ============================================================
     Clase principal
     ============================================================ */
  class BouquetScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.bgCanvas = document.createElement('canvas');
      this.sceneCanvas = document.createElement('canvas');
      this.mosaicCanvas = document.createElement('canvas');
      this.sceneCtx = this.sceneCanvas.getContext('2d');
      this.mosaicCtx = this.mosaicCanvas.getContext('2d');

      this.W = 0;
      this.H = 0;
      this.dpr = 1;
      this.cols = 96;
      this.rows = 96;

      this.time = 0;
      this.started = false;
      this.assemblyStart = 0;
      this.assemblyT = 0;
      this.assembled = false;
      this.assembledNotified = false;
      this.running = false;
      this.lastFrame = 0;
      this.lastRender = 0;

      this.layouts = {};
      this.layoutName = 'hero';
      this.layoutCurrent = { x: 0, y: 0, size: 400 };
      this.layoutTarget = { x: 0, y: 0, size: 400 };

      this.pointer = { x: 0, y: 0 };
      this.pointerTarget = { x: 0, y: 0 };
      this.pointerTilt = 0;

      this.releaseAt = -100;
      this.glow = 0;

      this.ambient = [];
      this.burst = [];
      this.dust = [];
      this.createAmbientPetals();
      this.createDust();

      this.loop = this.loop.bind(this);
      this.resize = this.resize.bind(this);
      this.onPointerMove = this.onPointerMove.bind(this);

      window.addEventListener('resize', this.resize, { passive: true });
      window.addEventListener('orientationchange', this.resize, { passive: true });
      window.addEventListener('pointermove', this.onPointerMove, { passive: true });
      document.addEventListener('pointerleave', () => { this.pointerTarget.x = 0; this.pointerTarget.y = 0; });

      this.resize();
    }

    /* ---------- Partículas ---------- */
    newAmbientPetal(randomY) {
      return {
        kind: 'petal',
        x: rand(-1.18, 1.18),
        y: randomY ? rand(-1.05, 1.28) : rand(1.24, 1.48),
        size: rand(0.042, 0.074),
        speed: rand(0.10, 0.22),
        sway: rand(0.06, 0.20),
        swaySpeed: rand(0.45, 1.05),
        phase: rand(0, TAU),
        rot: rand(0, TAU),
        rotSpeed: rand(-0.8, 0.8),
        color: pick(['#a77bff', '#c9a6ff', '#8b55d6', '#e0ccff', '#7a3fb8', '#b58cff']),
        layer: Math.random() < 0.42 ? 0 : 1,
        alpha: rand(0.55, 0.95),
      };
    }

    createAmbientPetals() {
      this.ambient = [];
      for (let i = 0; i < 24; i++) this.ambient.push(this.newAmbientPetal(true));
    }

    createDust() {
      this.dust = [];
      for (let i = 0; i < 58; i++) {
        this.dust.push({
          x: Math.random(),
          y: Math.random(),
          r: rand(0.5, 1.6),
          a: rand(0.12, 0.5),
          phase: rand(0, TAU),
          speed: rand(0.25, 0.8),
          drift: rand(-0.006, 0.006),
        });
      }
    }

    spawnClosingPetals() {
      const colors = ['#d8c6ff', '#a77bff', '#e9dcff', '#8b55d6', '#c4a2ff', '#7a3fb8'];
      for (let i = 0; i < 30; i++) {
        const ang = rand(-Math.PI * 0.90, -Math.PI * 0.10);
        const sp = rand(0.25, 0.85);
        this.burst.push({
          kind: 'petal',
          x: rand(-0.55, 0.55),
          y: rand(0.25, 0.85),
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp + rand(0.14, 0.50),
          gravity: rand(-0.34, -0.24),
          size: rand(0.040, 0.070),
          rot: rand(0, TAU),
          rotSpeed: rand(-1.4, 1.4),
          color: pick(colors),
          life: rand(0, 0.20),
          maxLife: rand(4.2, 6.0),
          drag: rand(0.985, 0.995),
        });
      }
    }

    /* ---------- Fondo ---------- */
    paintBackground() {
      const bg = this.bgCanvas;
      const b = bg.getContext('2d');
      const W = this.W;
      const H = this.H;
      const dpr = this.dpr;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.clearRect(0, 0, bg.width, bg.height);
      b.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Base negra violácea
      let base = b.createLinearGradient(0, 0, 0, H);
      base.addColorStop(0, '#14091f');
      base.addColorStop(0.45, '#0c0514');
      base.addColorStop(1, '#050209');
      b.fillStyle = base;
      b.fillRect(0, 0, W, H);

      // Resplandor principal detrás del ramo
      const cx = W * 0.5;
      const cy = H * 0.44;
      const rad = Math.max(W, H) * 0.62;
      let glow = b.createRadialGradient(cx, cy, 10, cx, cy, rad);
      glow.addColorStop(0, 'rgba(124, 66, 214, 0.56)');
      glow.addColorStop(0.34, 'rgba(86, 40, 160, 0.36)');
      glow.addColorStop(0.68, 'rgba(38, 18, 76, 0.16)');
      glow.addColorStop(1, 'rgba(7, 4, 12, 0)');
      b.fillStyle = glow;
      b.fillRect(0, 0, W, H);

      // Resplandor violeta superior derecho
      let topGlow = b.createRadialGradient(W * 0.86, H * 0.04, 10, W * 0.86, H * 0.04, Math.max(W, H) * 0.46);
      topGlow.addColorStop(0, 'rgba(178, 122, 255, 0.20)');
      topGlow.addColorStop(0.5, 'rgba(120, 70, 200, 0.07)');
      topGlow.addColorStop(1, 'rgba(7, 4, 12, 0)');
      b.fillStyle = topGlow;
      b.fillRect(0, 0, W, H);

      // Haces de luz suaves
      b.save();
      b.globalCompositeOperation = 'screen';
      const beams = [
        { x: 0.86, y: -0.14, rot: -0.44, w: 0.055, len: 1.5, a: 0.13 },
        { x: 0.80, y: -0.10, rot: -0.34, w: 0.035, len: 1.4, a: 0.08 },
        { x: 0.90, y: -0.10, rot: -0.58, w: 0.045, len: 1.6, a: 0.07 },
        { x: 0.72, y: -0.16, rot: -0.24, w: 0.030, len: 1.3, a: 0.055 },
      ];
      beams.forEach((beam) => {
        b.save();
        b.translate(W * beam.x, H * beam.y);
        b.rotate(beam.rot);
        const L = H * beam.len;
        const g = b.createLinearGradient(0, 0, 0, L);
        g.addColorStop(0, `rgba(198, 168, 255, ${beam.a})`);
        g.addColorStop(0.45, `rgba(162, 126, 255, ${beam.a * 0.42})`);
        g.addColorStop(1, 'rgba(162, 126, 255, 0)');
        b.fillStyle = g;
        b.beginPath();
        b.moveTo(-W * beam.w * 0.25, 0);
        b.lineTo(W * beam.w * 0.25, 0);
        b.lineTo(W * beam.w * 1.4, L);
        b.lineTo(-W * beam.w * 1.0, L);
        b.closePath();
        b.fill();
        b.restore();
      });
      b.restore();

      // Bokeh muy suave
      const bokeh = [
        [0.16, 0.24, 0.075, 'rgba(206, 176, 255, 0.07)'],
        [0.82, 0.18, 0.055, 'rgba(190, 150, 255, 0.06)'],
        [0.10, 0.72, 0.06, 'rgba(170, 130, 255, 0.05)'],
        [0.90, 0.68, 0.085, 'rgba(190, 130, 255, 0.055)'],
        [0.30, 0.08, 0.035, 'rgba(224, 200, 255, 0.07)'],
      ];
      bokeh.forEach(([px, py, pr, col]) => {
        const rr = Math.min(W, H) * pr;
        const g = b.createRadialGradient(W * px, H * py, 0, W * px, H * py, rr);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        b.fillStyle = g;
        b.fillRect(W * px - rr, H * py - rr, rr * 2, rr * 2);
      });

      // Viñeta
      const vig = b.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.24, W * 0.5, H * 0.5, Math.max(W, H) * 0.80);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(0.65, 'rgba(0, 0, 0, 0.26)');
      vig.addColorStop(1, 'rgba(0, 0, 0, 0.82)');
      b.fillStyle = vig;
      b.fillRect(0, 0, W, H);
    }

    /* ---------- Redimensionar ---------- */
    resize() {
      const W = Math.max(320, window.innerWidth);
      const H = Math.max(480, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.W = W;
      this.H = H;
      this.dpr = dpr;

      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
      this.canvas.style.width = W + 'px';
      this.canvas.style.height = H + 'px';

      this.bgCanvas.width = Math.round(W * dpr);
      this.bgCanvas.height = Math.round(H * dpr);
      this.mosaicCanvas.width = Math.round(W * dpr);
      this.mosaicCanvas.height = Math.round(H * dpr);

      // Rejilla del mosaico: unos 5.2 px CSS por celda
      const compact = W < 900;
      const baseSize = compact
        ? Math.min(W * 0.96, H * 0.68, 560)
        : Math.min(W * 0.50, H * 0.72, 680);
      this.rows = Math.round(clamp(baseSize / 5.2, 68, 118));
      this.cols = this.rows;
      this.sceneCanvas.width = this.cols;
      this.sceneCanvas.height = this.rows;

      this.paintBackground();

      // Layouts según el momento de la historia
      const tablet = compact && W >= 600;
      const storySize = compact
        ? (tablet ? Math.min(W * 0.72, H * 0.42, 520) : Math.min(W * 0.88, H * 0.42, 380))
        : Math.min(W * 0.46, H * 0.82, 680);
      const shortDesktop = !compact && H <= 820;
      const finalSize = compact
        ? (tablet ? Math.min(W * 0.60, H * 0.40, 460) : Math.min(W * 0.82, 340))
        : shortDesktop
          ? Math.min(W * 0.44, H * 0.44, 420)
          : Math.min(W * 0.46, H * 0.50, 450);

      this.layouts = {
        hero: {
          x: W * 0.5,
          y: compact ? H * 0.43 : H * 0.45,
          size: baseSize,
        },
        story: compact
          ? { x: W * 0.5, y: H * 0.275, size: storySize }
          : { x: W * 0.29, y: H * 0.51, size: storySize },
        final: compact
          // En móvil/tablet se deja sitio arriba para la píldora de música
          ? { x: W * 0.5, y: Math.max(H * 0.235, finalSize * 0.5 + 64), size: finalSize }
          : { x: W * 0.5, y: H * (shortDesktop ? 0.215 : 0.245), size: finalSize },
      };

      const target = this.layouts[this.layoutName] || this.layouts.hero;
      this.layoutTarget = target;
      if (!this.started || this.reducedMotion) {
        this.layoutCurrent = { ...target };
      }
      this.render();
    }

    setLayout(name) {
      if (!this.layouts[name]) return;
      this.layoutName = name;
      this.layoutTarget = this.layouts[name];
    }

    onPointerMove(e) {
      const nx = (e.clientX / this.W) * 2 - 1;
      const ny = (e.clientY / this.H) * 2 - 1;
      this.pointerTarget.x = clamp(nx, -1, 1);
      this.pointerTarget.y = clamp(ny, -1, 1);
    }

    /* ---------- Ciclo de vida ---------- */
    startAssembly(onAssembled) {
      if (this.started) return;
      this.started = true;
      this.assemblyStart = this.reducedMotion ? -100 : performance.now() / 1000;
      this.assemblyT = this.reducedMotion ? 10 : 0;
      this.onAssembled = onAssembled;
      this.lastFrame = performance.now() / 1000;
      this.running = true;
      if (this.reducedMotion) {
        this.assembled = true;
        this.assembledNotified = true;
        this.assemblyT = 10;
        if (typeof this.onAssembled === 'function') this.onAssembled();
      }
      requestAnimationFrame(this.loop);
    }

    releasePetals() {
      if (this.reducedMotion) return;
      this.releaseAt = this.time;
      this.spawnClosingPetals();
      this.glow = Math.max(this.glow, 0.30);
    }

    loop(nowMs) {
      if (!this.running) return;
      const now = nowMs / 1000;
      const rawDt = now - this.lastFrame;
      this.lastFrame = now;

      if (this.reducedMotion) {
        if (now - this.lastRender < 0.2) {
          requestAnimationFrame(this.loop);
          return;
        }
        this.lastRender = now;
      }

      const dt = clamp(rawDt, 0, 0.05);
      if (!this.reducedMotion) {
        this.time += dt;
        if (this.started && !this.reducedMotion) {
          this.assemblyT = clamp(now - this.assemblyStart, 0, 100);
        }
      }

      this.update(dt);
      this.render();

      if (this.started && !this.assembled && this.assemblyT >= ASSEMBLY_DURATION) {
        this.assembled = true;
        if (!this.assembledNotified) {
          this.assembledNotified = true;
          if (typeof this.onAssembled === 'function') this.onAssembled();
        }
      }

      requestAnimationFrame(this.loop);
    }

    update(dt) {
      // Layout suave
      const k = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
      const cur = this.layoutCurrent;
      const tar = this.layoutTarget;
      cur.x = lerp(cur.x, tar.x, k);
      cur.y = lerp(cur.y, tar.y, k);
      cur.size = lerp(cur.size, tar.size, k);

      // Puntero
      const pk = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
      this.pointer.x = lerp(this.pointer.x, this.pointerTarget.x, pk);
      this.pointer.y = lerp(this.pointer.y, this.pointerTarget.y, pk);
      this.pointerTilt = lerp(this.pointerTilt, this.pointer.x * 0.022, pk);

      // Con movimiento reducido no animamos pétalos ni brillos
      if (this.reducedMotion) return;

      // Pétalos ambientales
      if (!this.reducedMotion) {
        for (const p of this.ambient) {
          p.y -= p.speed * dt;
          p.x += Math.sin(this.time * p.swaySpeed + p.phase) * p.sway * dt;
          p.rot += p.rotSpeed * dt;
          if (p.y < -1.26) {
            const fresh = this.newAmbientPetal(false);
            Object.assign(p, fresh);
          }
        }
      }

      // Pétalos de celebración
      for (let i = this.burst.length - 1; i >= 0; i--) {
        const p = this.burst[i];
        if (!this.reducedMotion) {
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += p.gravity * dt;
          p.vx *= p.drag;
          p.vy *= p.drag;
          p.rot += p.rotSpeed * dt;
        }
        if (p.life >= p.maxLife || p.y < -1.35) this.burst.splice(i, 1);
      }

      // Brillo del cierre
      const sinceRelease = this.time - this.releaseAt;
      const targetGlow = sinceRelease >= 0 && sinceRelease < 9 ? 1 : 0;
      this.glow = lerp(this.glow, targetGlow, this.reducedMotion ? 1 : 1 - Math.exp(-dt * 2.2));
    }

    /* ---------- Escena del ramo (baja resolución) ---------- */
    drawScene() {
      const g = this.sceneCtx;
      const cols = this.cols;
      const rows = this.rows;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cols, rows);

      const sx = cols / (WORLD.xMax - WORLD.xMin);
      const sy = rows / (WORLD.yMax - WORLD.yMin);
      g.setTransform(sx, 0, 0, -sy, -WORLD.xMin * sx, WORLD.yMax * sy);

      const T = this.started ? (this.reducedMotion ? 10 : this.assemblyT) : 0;
      const time = this.reducedMotion ? 1.2 : this.time;
      const pulse = this.reducedMotion ? 0 : 0.07 * Math.exp(-Math.max(0, time - this.releaseAt) * 2.6) * Math.sin(Math.max(0, time - this.releaseAt) * 11);

      g.save();
      // Balanceo general muy suave
      const sway = (this.reducedMotion ? 0 : Math.sin(time * 0.62) * 0.011) + this.pointerTilt;
      g.translate(0, -0.08);
      g.rotate(sway);
      g.scale(1 + pulse, 1 + pulse);
      g.translate(0, 0.08 + (this.reducedMotion ? 0 : Math.sin(time * 0.78) * 0.011));

      // Pétalos del fondo
      const petalAlpha = this.reducedMotion ? 1 : seg(T, 0.2, 1.8);
      for (const p of this.ambient) {
        if (p.layer === 0) drawParticle(g, p, p.alpha * petalAlpha);
      }

      // Papel trasero
      const pBack = seg(T, 0.05, 0.85);
      if (pBack > 0) {
        g.save();
        g.beginPath();
        g.rect(-2.5, -2.5, 5, (-1.08 + pBack * 1.40) + 2.5);
        g.clip();
        drawBackWrap(g);
        g.restore();
      }

      // Tallos
      const pStems = seg(T, 0.18, 1.45);
      if (pStems > 0) {
        g.save();
        g.beginPath();
        g.rect(-2.5, -2.5, 5, (-0.86 + pStems * 2.22) + 2.5);
        g.clip();
        TULIPS.forEach((t, i) => drawStem(g, t, i));
        g.restore();
      }

      // Hojas
      LEAVES.forEach((leaf) => {
        const p = seg(T, 0.55 + leaf.d, 1.35 + leaf.d);
        drawLeaf(g, leaf, p, time);
      });

      // Ramitas de flores silvestres
      drawSprigs(g, T);

      // Tulipanes (de atrás hacia adelante)
      TULIPS.forEach((t, i) => {
        const open = seg(T, 0.95 + t.d, 1.72 + t.d);
        if (open <= 0) return;
        const swayT = this.reducedMotion ? 0 : Math.sin(time * 1.05 + i * 1.7) * 0.014;
        drawTulip(g, t, open, swayT);
      });

      // Papel frontal
      const pFront = seg(T, 1.50, 2.48);
      if (pFront > 0) {
        g.save();
        g.beginPath();
        g.rect(-2.5, -2.5, 5, (-1.08 + pFront * 1.19) + 2.5);
        g.clip();
        drawFrontWrap(g);
        g.restore();
      }

      // Listón
      drawRibbon(g, seg(T, 2.42, 3.20));

      // Pétalos delanteros
      for (const p of this.ambient) {
        if (p.layer === 1) drawParticle(g, p, p.alpha * petalAlpha);
      }
      for (const p of this.burst) {
        const a = clamp(1 - smooth(clamp(p.life / p.maxLife, 0, 1))) * clamp(p.life * 5, 0, 1);
        if (a > 0.01) drawParticle(g, p, a);
      }

      g.restore();
    }

    /* ---------- Composición final ---------- */
    render() {
      if (!this.W || !this.H) return;
      const ctx = this.ctx;
      const W = this.W;
      const H = this.H;
      const dpr = this.dpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);

      // Fondo pre-renderizado
      ctx.drawImage(this.bgCanvas, 0, 0, W, H);

      // Polvo lila y destellos
      const time = this.time;
      for (const d of this.dust) {
        const twinkle = 0.55 + 0.45 * Math.sin(time * d.speed + d.phase);
        const x = (d.x + time * d.drift + 1) % 1 * W;
        const y = ((d.y - time * 0.004 * d.speed + 1) % 1) * H;
        ctx.globalAlpha = d.a * twinkle;
        ctx.fillStyle = d.phase > 3.5 ? '#efe2ff' : '#c5a6ff';
        ctx.beginPath();
        ctx.arc(x, y, d.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Brillo suave del cierre
      if (this.glow > 0.01) {
        const lay = this.layoutCurrent;
        const gr = lay.size * 0.95;
        const gg = ctx.createRadialGradient(lay.x, lay.y - lay.size * 0.02, 0, lay.x, lay.y, gr);
        gg.addColorStop(0, `rgba(172, 126, 255, ${0.26 * this.glow})`);
        gg.addColorStop(0.45, `rgba(132, 84, 230, ${0.10 * this.glow})`);
        gg.addColorStop(1, 'rgba(132, 84, 230, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = gg;
        ctx.fillRect(lay.x - gr, lay.y - gr, gr * 2, gr * 2);
        ctx.restore();
      }

      // Escena del ramo -> mosaico pixelado
      this.drawScene();
      const m = this.mosaicCtx;
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.globalCompositeOperation = 'source-over';
      m.globalAlpha = 1;
      m.clearRect(0, 0, this.mosaicCanvas.width, this.mosaicCanvas.height);

      const lay = this.layoutCurrent;
      const size = lay.size;
      const px = this.pointer.x * 6;
      const py = this.pointer.y * 4;
      const dx = lay.x - size / 2 + px;
      const dy = lay.y - size / 2 + py;
      m.imageSmoothingEnabled = false;
      m.drawImage(this.sceneCanvas, dx * dpr, dy * dpr, size * dpr, size * dpr);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.mosaicCanvas, 0, 0, W, H);
      ctx.imageSmoothingEnabled = true;
    }
  }

  window.BouquetScene = BouquetScene;
})();
