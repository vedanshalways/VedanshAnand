'use client';

import { useEffect, useRef } from 'react';

// Vedansh's portrait redrawn as a cloud of ink dots. The dot positions are
// precomputed from /me.jpg (subject cut out, error-diffusion stippled) and
// stored in /me-dots.bin: uint16 W, uint16 H, uint32 nMain, uint32 nDust,
// then (x, y) pairs as uint16 in 1/16ths of a grid unit.
//
// On load the dots blow in from every side of the screen like a gust of wind,
// curling as they go, and settle into the portrait.
// After that the figure sways a little in 3D (follows the pointer on desktop),
// each dot shimmers slightly, and the pointer pushes dots aside.
// As the page scrolls through the first screen, the dots scatter outward and fade.

type Dots = {
  w: number;
  h: number;
  n: number;      // dots drawn (main + dust + red)
  nMain: number;
  nFig: number;   // main + dust; after these come the red spots, placed on the screen itself
  hx: Float32Array; // home position (grid units)
  hy: Float32Array;
  sx: Float32Array; // start position off screen, as a share of the canvas size
  sy: Float32Array;
  wa: Float32Array; // how far the dot curls on the way in, as a share of the canvas height
  z: Float32Array;  // depth, -1..1, for the parallax sway
  delay: Float32Array;
  phase: Float32Array;
  size: Float32Array;
  ex: Float32Array; // scatter offset at full scroll (grid units)
  ey: Float32Array;
};

const INK = '28, 31, 27';
const RED = '204, 26, 26';

function rand(seed: number) {
  // small deterministic PRNG so every visit draws the same cloud
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r: () => number) {
  return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
}

function build(buf: ArrayBuffer, small: boolean): Dots {
  const view = new DataView(buf);
  const w = view.getUint16(0, true);
  const h = view.getUint16(2, true);
  const nMainAll = view.getUint32(4, true);
  const nDustAll = view.getUint32(8, true);
  const nMain = small ? Math.round(nMainAll * 0.62) : nMainAll;
  const extraDust = small ? 700 : 1400;
  const r = rand(26336);
  // a few loose spots of red flecks scattered across the screen, away from the figure
  const spots: [number, number, number][] = [];
  const clear = small ? 0.36 : 0.24; // keep the red off the figure
  while (spots.length < (small ? 6 : 9)) {
    const cx = 0.04 + r() * 0.92, cy = 0.05 + r() * 0.9;
    if (Math.abs(cx - 0.5) < clear && cy < 0.88) continue;
    if (spots.some(([ax, ay]) => Math.hypot(ax - cx, ay - cy) < 0.2)) continue;
    spots.push([cx, cy, 12 + Math.floor(r() * 20)]);
  }
  const lone = small ? 18 : 30;
  const nRed = spots.reduce((a, sp) => a + sp[2], 0) + lone;
  const nFig = nMain + nDustAll + extraDust;
  const n = nFig + nRed;

  const d: Dots = {
    w, h, n, nMain, nFig,
    hx: new Float32Array(n), hy: new Float32Array(n),
    sx: new Float32Array(n), sy: new Float32Array(n), wa: new Float32Array(n),
    z: new Float32Array(n), delay: new Float32Array(n),
    phase: new Float32Array(n), size: new Float32Array(n),
    ex: new Float32Array(n), ey: new Float32Array(n),
  };

  const coord = (i: number) => [view.getUint16(12 + i * 4, true) / 16, view.getUint16(14 + i * 4, true) / 16];

  // depth: head as a sphere, body as a cylinder
  const depth = (x: number, y: number) => {
    const u = x / w, v = y / h;
    const head = 1 - ((u - 0.47) / 0.2) ** 2 - ((v - 0.27) / 0.22) ** 2;
    const body = v > 0.38 ? 1 - ((u - 0.5) / 0.42) ** 2 : -1;
    const m = Math.max(head, body);
    return m > 0 ? Math.sqrt(m) : 0;
  };

  let k = 0;
  const place = (x: number, y: number, isDust: boolean) => {
    d.hx[k] = x;
    d.hy[k] = y;
    d.z[k] = isDust ? r() * 2 - 1 : depth(x, y);
    // start off screen on the side the dot faces from the figure's centre,
    // with some spread, so the gust comes in from every edge at once
    const a0 = Math.atan2(y - h * 0.45, x - w / 2) + gauss(r) * 0.7;
    const out = 0.8 + r() * 0.45;
    d.sx[k] = 0.5 + Math.cos(a0) * out;
    d.sy[k] = 0.5 + Math.sin(a0) * out;
    // how far each dot swings sideways on the way in (the swirl)
    d.wa[k] = (0.12 + r() * 0.22) * (r() < 0.5 ? -1 : 1);
    d.delay[k] = r() * 0.9 + r() * r() * 0.5;
    d.phase[k] = r() * Math.PI * 2;
    d.size[k] = isDust ? 0.55 + r() * 0.5 : 0.8 + r() * 0.45;
    // scatter: blow outward from the figure's centre, with some spin
    const a = Math.atan2(y - h * 0.45, x - w / 2) + (r() - 0.5) * 1.4;
    const far = (0.35 + r() * r() * 1.4) * w;
    d.ex[k] = Math.cos(a) * far;
    d.ey[k] = Math.sin(a) * far - r() * h * 0.35;
    k++;
  };

  for (let i = 0; i < nMain; i++) {
    const [x, y] = coord(i);
    place(x, y, false);
  }
  for (let i = 0; i < nDustAll; i++) {
    const [x, y] = coord(nMainAll + i);
    place(x, y, true);
  }
  // extra dust: thrown off the figure's own dots, thinning with distance
  for (let i = 0; i < extraDust; i++) {
    const [bx, by] = coord(Math.floor(r() * nMainAll));
    const s = 10 + r() * 34;
    place(bx + gauss(r) * s, by + gauss(r) * s * 0.8, true);
  }
  // red flecks: home is a share of the screen, not a spot on the photo
  const placeRed = (x: number, y: number) => {
    d.hx[k] = x;
    d.hy[k] = y;
    d.z[k] = r() * 2 - 1;
    const a0 = Math.atan2(y - 0.45, x - 0.5) + gauss(r) * 0.7;
    const out = 0.8 + r() * 0.45;
    d.sx[k] = 0.5 + Math.cos(a0) * out;
    d.sy[k] = 0.5 + Math.sin(a0) * out;
    d.wa[k] = (0.12 + r() * 0.22) * (r() < 0.5 ? -1 : 1);
    d.delay[k] = 0.3 + r() * 1.0;
    d.phase[k] = r() * Math.PI * 2;
    d.size[k] = 1.1 + r() * 1.1;
    const a = Math.atan2(y - 0.45, x - 0.5) + (r() - 0.5) * 1.2;
    const far = 0.3 + r() * 0.8;
    d.ex[k] = Math.cos(a) * far;
    d.ey[k] = Math.sin(a) * far - r() * 0.3;
    k++;
  };
  for (const [cx, cy, m] of spots) {
    for (let j = 0; j < m; j++) placeRed(cx + gauss(r) * 0.013, cy + gauss(r) * 0.02);
  }
  for (let j = 0; j < lone; j++) {
    let x = r(), y = r();
    while (Math.abs(x - 0.5) < clear && y < 0.88) { x = r(); y = r(); }
    placeRed(x, y);
  }
  return d;
}

export default function DotPortrait({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.matchMedia('(max-width: 640px)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    let dots: Dots | null = null;
    let raf = 0;
    let visible = true;
    let start = 0;
    let cssW = 0, cssH = 0, fw = 0, scale = 1, ox = 0, oy = 0, dpr = 1;
    // pointer, in canvas css px; tilt is a smoothed -1..1 value
    let px = -9999, py = -9999, pStrength = 0, pTarget = 0;
    let tiltX = 0, tiltY = 0, tiltTX = 0, tiltTY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = rect.width;
      cssH = rect.height;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      if (dots) {
        // Fit the figure into the frame element beside the canvas if there is
        // one, so the canvas itself can cover the screen and dots can fly free.
        const frame = canvas.parentElement?.querySelector<HTMLElement>('[data-dot-frame]');
        const f = frame?.getBoundingClientRect();
        const fx = f ? f.left - rect.left : 0;
        const fy = f ? f.top - rect.top : 0;
        fw = f ? f.width : cssW;
        const fh = f ? f.height : cssH;
        scale = Math.min(fw / dots.w, fh / dots.h);
        ox = fx + (fw - dots.w * scale) / 2;
        oy = fy + (fh - dots.h * scale) / 2;
      }
    };

    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    const draw = (now: number) => {
      if (!dots) return;
      const t = (now - start) / 1000;
      const d = dots;
      // how far the first screen has been scrolled away, 0..1
      const sc = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.8)));
      const blow = sc * sc * (3 - 2 * sc);
      const fade = 1 - Math.min(1, sc * 1.25);

      // idle sway when nobody is steering it
      if (!finePointer || pTarget === 0) {
        tiltTX = Math.sin(t * 0.35) * 0.55;
        tiltTY = Math.sin(t * 0.23 + 1) * 0.2;
      }
      tiltX += (tiltTX - tiltX) * 0.05;
      tiltY += (tiltTY - tiltY) * 0.05;
      pStrength += (pTarget - pStrength) * 0.08;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      if (fade <= 0) return;

      const sway = 9; // px of parallax at full tilt
      const R = Math.max(60, fw * 0.12);
      const R2 = R * R;
      const shimmer = reduce ? 0 : 0.35;

      const pass = (from: number, to: number, alpha: number, color = INK) => {
        const onScreen = from >= d.nFig;
        ctx.fillStyle = `rgba(${color}, ${alpha})`;
        ctx.beginPath();
        for (let i = from; i < to; i++) {
          let p = reduce ? 1 : (t - d.delay[i]) / 2.2;
          p = p <= 0 ? 0 : p >= 1 ? 1 : ease(p);
          const homeX = onScreen ? (d.hx[i] + d.ex[i] * blow) * cssW : ox + (d.hx[i] + d.ex[i] * blow) * scale;
          const homeY = onScreen ? (d.hy[i] + d.ey[i] * blow) * cssH : oy + (d.hy[i] + d.ey[i] * blow) * scale;
          // on the way in: carried from off screen, swinging sideways on the wind
          const sx = d.sx[i] * cssW, sy = d.sy[i] * cssH;
          let x = sx + (homeX - sx) * p;
          let y = sy + (homeY - sy) * p;
          if (p < 1) {
            const vx = homeX - sx, vy = homeY - sy;
            const swing = Math.sin(p * Math.PI) * d.wa[i];
            x += -vy * swing;
            y += vx * swing;
          }
          x += d.z[i] * tiltX * sway + Math.sin(t * 1.3 + d.phase[i]) * shimmer;
          y += d.z[i] * tiltY * sway + Math.cos(t * 1.1 + d.phase[i]) * shimmer;
          if (pStrength > 0.01) {
            const dx = x - px, dy = y - py, q = dx * dx + dy * dy;
            if (q < R2) {
              const dist = Math.sqrt(q) || 1;
              const f = ((R - dist) / R) ** 2 * 22 * pStrength;
              x += (dx / dist) * f;
              y += (dy / dist) * f;
            }
          }
          const s = d.size[i] * (0.7 + 0.3 * p) * Math.max(1, scale * 0.85);
          ctx.rect(x, y, s, s);
        }
        ctx.fill();
      };
      pass(0, d.nMain, 0.9 * fade);
      pass(d.nMain, d.nFig, 0.42 * fade);
      pass(d.nFig, d.n, 0.85 * fade, RED);
    };

    const loop = (now: number) => {
      draw(now);
      if (!reduce && visible) raf = requestAnimationFrame(loop);
    };

    const startLoop = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      px = e.clientX - rect.left;
      py = e.clientY - rect.top;
      pTarget = 1;
      if (finePointer) {
        // steer the sway with the pointer's position across the whole window
        tiltTX = (e.clientX / window.innerWidth - 0.5) * 2;
        tiltTY = (e.clientY / window.innerHeight - 0.5) * 1.2;
      }
    };
    const onLeave = () => { pTarget = 0; };
    // with reduced motion there is no loop, so redraw on scroll
    const onScroll = () => { if (reduce && dots) draw(performance.now()); };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduce) startLoop();
    });

    let cancelled = false;
    fetch('/me-dots.bin')
      .then(res => res.arrayBuffer())
      .then(buf => {
        if (cancelled) return;
        dots = build(buf, small);
        resize();
        start = performance.now();
        canvas.dataset.ready = 'true';
        if (reduce) draw(start + 10000);
        else startLoop();
        io.observe(canvas);
      })
      .catch(() => {});

    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(performance.now());
    });
    ro.observe(canvas);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointerleave', onLeave);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} role="img" aria-label="Portrait of Vedansh Anand drawn in dots" />;
}
