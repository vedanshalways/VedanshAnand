import * as THREE from 'three';
import { INK, RED, add, alu, box, canvasTexture, cyl, group, mat, word } from './kit';
import { activities, honors, projects } from './content';

export type Tick = (t: number, near: number, dt: number) => void;
export type Station = {
  name: string;
  hash: string;
  href?: string;
  pos: [number, number]; // x, z on the field
  yaw: number;
  robot: [number, number]; // where the robot parks, in station space
  turn: number;   // extra heading while parked
  ext: number;    // how far the slides go up while parked
  cam: [number, number, number];
  look: [number, number, number];
  width: number;  // width of the subject, so the camera can back off on narrow screens
  shift: number;  // 1 = subject sits beside the copy, 0 = centred
  dark: number;
  solids: [number, number, number][]; // x, z, r
  group: THREE.Group;
  tick?: Tick;
};
export type Clickable = { mesh: THREE.Object3D; href?: string; award?: number };

const loader = new THREE.TextureLoader();
export function photo(src: string) {
  const t = loader.load(src);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const out = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

/* ── props that say what each project is ── */

function ctScanner(g: THREE.Group): Tick {
  const white = mat(0xeceae4, { rough: 0.35 });
  const ring = new THREE.Shape().absarc(0, 0, 1.0, 0, Math.PI * 2, false);
  ring.holes.push(new THREE.Path().absarc(0, 0, 0.56, 0, Math.PI * 2, true));
  const geo = new THREE.ExtrudeGeometry(ring, { depth: 0.42, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 5, curveSegments: 48 });
  const gantry = add(g, geo, white, 0, 1.1, -0.2);
  const glow = add(g, new THREE.TorusGeometry(0.6, 0.018, 8, 64), new THREE.MeshBasicMaterial({ color: RED }), 0, 1.1, 0.3);
  glow.castShadow = false;
  box(g, 1.7, 0.2, 0.8, white, 0, 0.1, 0, 0.06);
  gantry.rotation.y = 0;
  const bed = group(g, 0, 0.78, 0.9);
  box(bed, 0.6, 0.07, 1.9, mat(INK), 0, 0, 0, 0.03);
  box(g, 0.34, 0.6, 0.5, white, 0, 0.45, 1.3, 0.05);
  const slices: THREE.Mesh[] = [];
  const m = mat(RED, { opacity: 0.78, rough: 0.4 });
  for (let i = 0; i < 15; i++) {
    const u = (i / 14) * 2 - 1;
    const r = 0.27 * Math.sqrt(1.04 - u * u) * (1 + 0.12 * Math.sin(i * 1.3));
    const s = cyl(bed, r, 0.032, m, 0, 0.3, u * 0.62, r, 24);
    s.rotation.x = Math.PI / 2;
    slices.push(s);
  }
  return t => {
    bed.position.z = 0.75 + Math.sin(t * 0.5) * 0.35;
    glow.rotation.z = t;
    slices.forEach((s, i) => { s.scale.setScalar(1 + 0.06 * Math.sin(t * 2 - i * 0.5)); });
  };
}

function candles(g: THREE.Group): Tick {
  const up = mat(INK, { rough: 0.5 }), down = mat(RED, { rough: 0.5 });
  const v = [0.5, 0.75, 0.6, 0.95, 1.25, 1.05, 1.4, 1.3, 1.75, 2.0];
  const bars = v.slice(1).map((b, i) => {
    const a = v[i], c = group(g, -1.08 + i * 0.27, 0, 0);
    const m = b >= a ? up : down;
    box(c, 0.19, Math.max(0.12, Math.abs(b - a)), 0.19, m, 0, (a + b) / 2, 0, 0.02);
    cyl(c, 0.018, Math.abs(b - a) + 0.42, m, 0, (a + b) / 2, 0, 0.018, 8);
    return c;
  });
  box(g, 2.7, 0.08, 0.7, mat(0xe2dfd8), 0, 0.04, 0, 0.02);
  return (t, near) => bars.forEach((c, i) => {
    const k = out(near * 2.2 - i * 0.13);
    c.scale.y = 0.02 + 0.98 * k + (i === 8 ? 0.05 * Math.sin(t * 2.4) * k : 0);
  });
}

function classifier(g: THREE.Group): Tick {
  const holder = group(g, 0, 1.15, 0);
  const ink = mat(INK);
  for (const [a, b] of [[[2, 0.02, 0.02], [0, -1, -1]], [[0.02, 2, 0.02], [-1, 0, -1]], [[0.02, 0.02, 2], [-1, -1, 0]]] as const) {
    box(holder, a[0], a[1], a[2], ink, b[0], b[1], b[2]);
  }
  let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  const ball = new THREE.SphereGeometry(0.075, 18, 12);
  for (let i = 0; i < 44; i++) {
    const k = i % 2 ? 1 : -1;
    add(holder, ball, mat(k > 0 ? RED : INK, { rough: 0.35 }), k * 0.48 + r() * 0.75, k * 0.3 + r() * 0.95, r() * 1.6);
  }
  const plane = add(holder, new THREE.PlaneGeometry(1.95, 1.95), new THREE.MeshStandardMaterial({ color: 0x8f8b82, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  plane.castShadow = false;
  return (t, near) => {
    holder.rotation.y = 0.5 + Math.sin(t * 0.3) * 0.45;
    // the boundary swings into place as the model "trains"
    plane.rotation.set(0, Math.PI / 2, 0);
    plane.rotation.z = 0;
    plane.rotateX(0.55 + (1 - out(near * 1.3)) * 1.3);
  };
}

function snapBlocks(g: THREE.Group): Tick {
  const make = (w: number, h: number, color: number) => {
    const s = new THREE.Shape(), n = 0.3, t = 0.1;
    s.moveTo(0, 0); s.lineTo(n, 0); s.lineTo(n + 0.06, -t); s.lineTo(n + 0.36, -t); s.lineTo(n + 0.42, 0);
    s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(n + 0.42, h); s.lineTo(n + 0.36, h - t); s.lineTo(n + 0.06, h - t); s.lineTo(n, h); s.lineTo(0, h);
    return add(g, new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), mat(color, { rough: 0.45 }));
  };
  const colors: [number, number, number][] = [[1.7, 0.5, 0x2aa58a], [1.45, 0.5, 0x2aa58a], [1.9, 0.5, 0xef9f3b]];
  const parts = colors.map(([w, h, c]) => { const m = make(w, h, c); m.position.x = -0.95; return m; });
  return (_t, near) => parts.forEach((m, i) => {
    const k = out(near * 1.9 - i * 0.35);
    m.position.y = 0.13 + i * 0.52 + (1 - k) * (1.2 + i * 0.6);
    m.rotation.z = (1 - k) * 0.25 * (i % 2 ? 1 : -1);
  });
}

function lessons(g: THREE.Group): Tick {
  // 77 sheets, one for every lesson, coloured by the six tracks
  const tracks = [RED, INK, 0xf2b51d, 0x2f7f79, 0xf3f1eb, 0x7c8791].map(c => new THREE.Color(c));
  const sizes = [13, 13, 13, 13, 13, 12];
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 0.026, 0.86), mat(0xffffff, { rough: 0.7 }), 77);
  im.castShadow = im.receiveShadow = true;
  let i = 0;
  sizes.forEach((n, k) => { for (let j = 0; j < n; j++) im.setColorAt(i++, tracks[k]); });
  g.add(im);
  const o = new THREE.Object3D();
  return (t, near) => {
    for (let n = 0; n < 77; n++) {
      const k = out(near * 2.4 - n * 0.018);
      o.position.set(0, 0.02 + n * 0.029 + (1 - k) * 2.4, 0);
      o.rotation.y = n * 0.024 * (1 + 0.25 * Math.sin(t * 0.6)) - 0.7 + (1 - k) * 1.5;
      o.scale.setScalar(Math.max(0.001, k));
      o.updateMatrix();
      im.setMatrixAt(n, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
}

function season(g: THREE.Group): Tick {
  const board = group(g, 0, 1.15, 0);
  board.rotation.x = -0.22;
  box(board, 2.3, 1.9, 0.08, mat(0xf6f4ef), 0, 0, -0.08, 0.04);
  box(board, 2.3, 0.26, 0.1, mat(RED), 0, 0.82, -0.06, 0.03);
  box(g, 0.08, 1.3, 0.08, alu(), -0.8, 0.6, -0.42).rotation.x = 0.25;
  box(g, 0.08, 1.3, 0.08, alu(), 0.8, 0.6, -0.42).rotation.x = 0.25;
  const done = new Set([1, 2, 5, 8, 9, 12, 15, 16, 17, 19]);
  const cells: THREE.Mesh[] = [];
  for (let i = 0; i < 28; i++) {
    const c = box(board, 0.25, 0.25, 0.09, mat(done.has(i) ? RED : i % 7 > 4 ? 0xd8d4cb : INK, { rough: 0.5 }), -0.9 + (i % 7) * 0.3, 0.45 - Math.floor(i / 7) * 0.34, 0.02, 0.03);
    cells.push(c);
  }
  return (_t, near) => cells.forEach((c, i) => { c.scale.setScalar(Math.max(0.01, out(near * 2.4 - i * 0.05))); });
}

/* ── activities ── */

function basket(g: THREE.Group): Tick {
  box(g, 1.1, 0.12, 1.1, mat(INK), 0.9, 0.06, 0, 0.03);
  box(g, 0.1, 2.4, 0.1, alu(), 1.25, 1.3, 0);
  const b = group(g, 0.95, 2.35, 0);
  const red = mat(RED, { rough: 0.5 });
  for (const [w, d, x, z] of [[0.9, 0.05, 0, 0.45], [0.9, 0.05, 0, -0.45], [0.05, 0.9, 0.45, 0], [0.05, 0.9, -0.45, 0]]) {
    box(b, w, 0.06, d, red, x, 0.25, z);
    box(b, w, 0.06, d, red, x, -0.2, z);
    for (let i = -3; i <= 3; i++) box(b, 0.025, 0.42, 0.025, red, w > d ? i * 0.14 : x, 0.02, w > d ? z : i * 0.14);
  }
  box(b, 0.9, 0.03, 0.9, red, 0, -0.22, 0);
  const cols = [0xf2b51d, RED, 0x2c5fb3];
  ([[2.3, 0.7, 0.3], [2.7, 0.9, 1.1], [2.45, 0.45, 0.8], [2.1, 1.3, 2.2], [-3.1, -0.7, 0.5], [-2.8, -1.1, 1.4]] as const).forEach(([x, z, r], i) => {
    box(g, 0.34, 0.34, 0.34, mat(cols[i % 3], { rough: 0.55 }), x, 0.17, z, 0.04).rotation.y = r;
  });
  return () => {};
}

function briefcase(g: THREE.Group): Tick {
  const leather = mat(0x6e4128, { rough: 0.5 }), brass = mat(0xc9a24a, { rough: 0.3, metal: 0.8 });
  const c = group(g, 0, 0, 0, -0.25);
  box(c, 3.0, 2.0, 0.42, leather, 0, 1.02, 0.225, 0.12);
  const lid = group(c, 0, 0.02, 0);
  box(lid, 3.0, 2.0, 0.42, leather, 0, 1.0, -0.225, 0.12);
  box(c, 3.03, 0.05, 0.05, brass, 0, 2.0, 0.02);
  const handle = add(c, new THREE.TorusGeometry(0.36, 0.06, 12, 30, Math.PI), mat(INK), 0, 2.02, 0.2);
  handle.scale.y = 0.8;
  for (const s of [-1, 1]) {
    box(c, 0.3, 0.26, 0.06, brass, s * 0.95, 1.8, 0.45, 0.02);
    box(c, 0.1, 0.12, 0.05, mat(INK), s * 0.95, 1.76, 0.49);
    for (const y of [0.13, 1.9]) box(c, 0.26, 0.26, 0.5, brass, s * 1.38, y, 0.21, 0.05);
  }
  // case-study papers standing in the open top
  const sheets = [0, 1, 2].map(i => box(c, 1.9 - i * 0.2, 1.7, 0.02, mat(i === 1 ? 0xf0c9c5 : 0xf8f6f1), -0.2 + i * 0.2, 1.1, -0.02 - i * 0.05));
  return (_t, near) => {
    const k = out(near * 1.6 - 0.3);
    lid.rotation.x = -0.28 * k;
    sheets.forEach((s, i) => { s.position.y = 1.0 + k * (0.62 + i * 0.2); s.rotation.z = (i - 1) * -0.09 * k; });
  };
}

function portfolioRing(g: THREE.Group): Tick {
  const parts = [[0.32, INK, 1.25], [0.24, RED, 1.75], [0.18, 0x8d9197, 0.95], [0.15, 0xd8d3c8, 0.7], [0.11, 0xf2b51d, 0.5]];
  const holder = group(g, 0, 0.02, 0);
  let a = 0.35;
  const segs = parts.map(([f, color, h]) => {
    const span = f * Math.PI * 2, s = new THREE.Shape();
    s.absarc(0, 0, 1.75, a + 0.02, a + span - 0.02, false);
    s.absarc(0, 0, 0.8, a + span - 0.045, a + 0.045, true);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 40 });
    geo.rotateX(-Math.PI / 2);
    const m = add(holder, geo, mat(color, { rough: 0.5 }));
    const mid = a + span / 2;
    a += span;
    return { m, h, mid };
  });
  return (t, near) => {
    holder.rotation.y = t * 0.12;
    segs.forEach(({ m, h, mid }, i) => {
      m.scale.y = Math.max(0.03, h * out(near * 2 - i * 0.18));
      const pull = i === 1 ? 0.28 * out(near * 2 - 1) : 0;
      m.position.set(Math.cos(mid) * pull, 0, -Math.sin(mid) * pull);
    });
  };
}

function torchAndBooks(g: THREE.Group): Tick {
  const covers: [number, number, number, number][] = [[2.5, 0.42, INK, 0.1], [2.3, 0.34, 0x2b4a78, -0.14], [2.05, 0.38, RED, 0.2]];
  let y = 0;
  for (const [w, h, c, r] of covers) {
    const b = group(g, 0, y, 0, r);
    box(b, w, 0.05, 1.6, mat(c), 0, 0.025, 0, 0.02);
    box(b, w, 0.05, 1.6, mat(c), 0, h - 0.025, 0, 0.02);
    box(b, 0.06, h, 1.6, mat(c), -w / 2 + 0.03, h / 2, 0, 0.02);
    box(b, w - 0.12, h - 0.1, 1.48, mat(0xf4f0e6, { rough: 0.9 }), 0.02, h / 2, 0);
    y += h;
  }
  const brass = mat(0xc9a24a, { rough: 0.3, metal: 0.8 });
  cyl(g, 0.26, 0.08, brass, 0, y + 0.04, 0);
  cyl(g, 0.07, 1.0, brass, 0, y + 0.55, 0, 0.16);
  cyl(g, 0.14, 0.24, brass, 0, y + 1.14, 0, 0.34);
  const flame = (r: number, h: number, c: number) => {
    const pts = Array.from({ length: 16 }, (_, i) => { const u = i / 15; return new THREE.Vector2(r * Math.sin(Math.PI * Math.pow(u, 0.62)) * (1 - u * 0.35) + 0.001, u * h); });
    const m = add(g, new THREE.LatheGeometry(pts, 24), new THREE.MeshBasicMaterial({ color: c }), 0, y + 1.22, 0);
    m.castShadow = m.receiveShadow = false;
    return m;
  };
  const f1 = flame(0.34, 1.05, 0xe5532a), f2 = flame(0.2, 0.62, 0xf6c445);
  f2.renderOrder = 2; (f2.material as THREE.MeshBasicMaterial).depthTest = false;
  return t => {
    f1.scale.set(1 + 0.05 * Math.sin(t * 9), 1 + 0.1 * Math.sin(t * 7), 1); f1.rotation.z = 0.05 * Math.sin(t * 5);
    f2.scale.y = 1 + 0.14 * Math.sin(t * 8 + 1); f2.rotation.z = 0.08 * Math.sin(t * 6);
  };
}

function tennis(g: THREE.Group): Tick {
  const court = canvasTexture(1024, 768, c => {
    c.fillStyle = '#2f6b57'; c.fillRect(0, 0, 1024, 768);
    c.fillStyle = '#2c5a8c'; c.fillRect(70, 90, 884, 588);
    c.strokeStyle = '#f7f7f2'; c.lineWidth = 9;
    c.strokeRect(70, 90, 884, 588); c.strokeRect(70, 165, 884, 438); c.strokeRect(290, 165, 444, 438);
    c.beginPath(); c.moveTo(290, 384); c.lineTo(734, 384); c.stroke();
  });
  const floor = add(g, new THREE.PlaneGeometry(7.2, 5.4), new THREE.MeshStandardMaterial({ map: court, roughness: 0.9 }), 0, 0.012, 0);
  floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const net = canvasTexture(1024, 200, c => {
    c.clearRect(0, 0, 1024, 200); c.strokeStyle = 'rgba(25,25,24,.8)'; c.lineWidth = 2.5; c.beginPath();
    for (let x = 0; x <= 1024; x += 16) { c.moveTo(x, 0); c.lineTo(x, 200); }
    for (let y = 0; y <= 200; y += 16) { c.moveTo(0, y); c.lineTo(1024, y); }
    c.stroke(); c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, 24); c.fillRect(500, 0, 24, 200);
  });
  const nm = add(g, new THREE.PlaneGeometry(4.6, 0.86), new THREE.MeshStandardMaterial({ map: net, transparent: true, side: THREE.DoubleSide, alphaTest: 0.05 }), 0, 0.45, 0);
  nm.rotation.y = Math.PI / 2; nm.castShadow = false;
  for (const s of [-1, 1]) cyl(g, 0.05, 0.98, mat(INK), 0, 0.49, s * 2.32);

  // racket, leaning on the net post
  const rk = group(g, 2.0, 0.02, -1.1, -0.35);
  rk.rotation.z = 0.0; rk.rotation.x = -0.2;
  const hoop = add(rk, new THREE.TorusGeometry(0.72, 0.055, 12, 60), mat(RED, { rough: 0.35 }), 0, 2.55, 0); hoop.scale.y = 1.25;
  const strings = canvasTexture(256, 256, c => {
    c.clearRect(0, 0, 256, 256); c.beginPath(); c.arc(128, 128, 125, 0, 7); c.clip();
    c.strokeStyle = '#f4f2ea'; c.lineWidth = 2.4; c.beginPath();
    for (let i = 8; i < 256; i += 15) { c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); }
    c.stroke();
  });
  const sm = add(rk, new THREE.PlaneGeometry(1.42, 1.78), new THREE.MeshBasicMaterial({ map: strings, transparent: true, side: THREE.DoubleSide }), 0, 2.55, 0); sm.castShadow = false;
  for (const s of [-1, 1]) { const y = box(rk, 0.07, 0.66, 0.07, mat(RED, { rough: 0.35 }), s * 0.17, 1.44, 0, 0.02); y.rotation.z = -s * 0.46; }
  cyl(rk, 0.075, 1.2, mat(INK, { rough: 0.9 }), 0, 0.6, 0);

  const felt = mat(0xd4e23a, { rough: 0.95 });
  const ball = add(g, new THREE.SphereGeometry(0.15, 24, 16), felt);
  return t => {
    // a rally: over the net, one bounce, and back
    const T = 1.7, n = Math.floor(t / T), u = t / T - n, dir = n % 2 ? -1 : 1;
    const x = dir * (-1.6 + 3.2 * u);
    const y = u < 0.72 ? 0.85 + 1.35 * Math.sin((u / 0.72) * Math.PI) * 0.85 - 0.7 * (u / 0.72) : 0.15 + 0.7 * Math.sin(((u - 0.72) / 0.28) * Math.PI * 0.5);
    ball.position.set(x, Math.max(0.15, y), 0.7 + Math.sin(n * 2.1) * 0.4 * (dir > 0 ? u : 1 - u));
    ball.rotation.z -= 0.2;
  };
}

/* ── portrait: the site's dot drawing, stood up on the field with real depth ── */

export function portrait(g: THREE.Group, small: boolean) {
  const uniforms = {
    uIn: { value: 0 }, uTime: { value: 0 }, uScale: { value: 600 }, uSize: { value: small ? 0.021 : 0.019 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true,
    vertexShader: `
      attribute vec3 aFrom; attribute vec4 aInfo; varying vec3 vC; varying float vA;
      uniform float uIn, uTime, uScale, uSize;
      void main(){
        float k = clamp((uIn*1.5 - aInfo.x*.5), 0., 1.); k = 1. - pow(1.-k, 3.);
        vec3 p = mix(aFrom, position, k);
        p.xz += vec2(-(position.y-aFrom.y), position.x-aFrom.x) * sin(k*3.1416) * (aInfo.x-.5) * .5;
        p.xy += .008*vec2(sin(uTime*1.3+aInfo.x*40.), cos(uTime*1.1+aInfo.x*40.));
        vec4 mv = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(1., uSize*aInfo.y*uScale/-mv.z);
        vC = mix(vec3(.106,.106,.098), vec3(.8,.102,.102), aInfo.z); vA = aInfo.w*smoothstep(0.,.15,uIn);
      }`,
    // colours are already display values, so no output conversion
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(vC, vA); }',
  });
  fetch('/me-dots.bin').then(r => r.arrayBuffer()).then(buf => {
    const v = new DataView(buf), W = v.getUint16(0, true), H = v.getUint16(2, true);
    const nMain = v.getUint32(4, true), nDust = v.getUint32(8, true);
    const step = small ? 1.6 : 1, extra = 900, red = 150;
    const pos: number[] = [], from: number[] = [], info: number[] = [];
    let s = 26336;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const S = 5.9 / H;
    const put = (x: number, y: number, z: number, size: number, isRed: number, a: number) => {
      pos.push(x, y, z);
      const an = r() * 6.283, d = 5 + r() * 9;
      from.push(Math.cos(an) * d, r() * 0.3, Math.sin(an) * d);
      info.push(r(), size, isRed, a);
    };
    for (let i = 0; i < nMain + nDust; i += step) {
      const k = Math.floor(i), x = v.getUint16(12 + k * 4, true) / 16, y = v.getUint16(14 + k * 4, true) / 16;
      const u = x / W, w = y / H;
      const head = 1 - ((u - 0.47) / 0.2) ** 2 - ((w - 0.27) / 0.22) ** 2;
      const body = w > 0.4 ? 1 - ((u - 0.5) / 0.42) ** 2 : 0;
      const z = Math.max(Math.sqrt(Math.max(0, head)) * 1.05 + 0.15, Math.sqrt(Math.max(0, body)) * 0.8);
      const dust = k >= nMain;
      put((x - W / 2) * S, (H - y) * S + 0.03, dust ? (r() - 0.5) * 2 : z + (r() - 0.5) * 0.03, 0.85 + r() * 0.45, 0, dust ? 0.4 : 0.92);
    }
    for (let i = 0; i < extra; i++) put((r() - 0.5) * 7.4, r() * 6, (r() - 0.5) * 2.4, 0.6 + r() * 0.5, 0, 0.35);
    for (let i = 0; i < red; i++) { const a = r() * 6.283, d = 2.2 + r() * 1.7; put(Math.cos(a) * d, 0.3 + r() * 5.6, Math.sin(a) * d * 0.6 - 0.4, 1.2 + r() * 1.2, 1, 0.9); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aFrom', new THREE.Float32BufferAttribute(from, 3));
    geo.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
    const pts = new THREE.Points(geo, material);
    pts.frustumCulled = false;
    g.add(pts);
  }).catch(() => {});
  return uniforms;
}

/* ── the field layout ── */

export function buildStations(scene: THREE.Scene, small: boolean) {
  const stations: Station[] = [];
  const clickables: Clickable[] = [];
  const videos: { el: HTMLVideoElement; at: number }[] = [];
  const at = (s: Omit<Station, 'group'>) => {
    const g = group(scene, s.pos[0], 0, s.pos[1], s.yaw);
    const full = { ...s, group: g };
    stations.push(full);
    return full;
  };

  // start: the name, in blocks
  const hero = at({ name: 'Start', hash: 'top', pos: [0, 0], yaw: 0, robot: [4.75, 1.7], turn: -0.75, ext: 0.12, cam: [1.4, 2.3, 13], look: [0.45, 1.4, 0], width: 11, shift: 0, dark: 0, solids: [[-3.2, 0, 1], [-1.6, 0, 1], [0, 0, 1], [1.6, 0, 1], [3.2, 0, 1]] });
  const ink = mat(INK, { rough: 0.85 });
  const letters = [
    ...word(hero.group, 'ANAND', 1.75, ink, 0).letters,
    ...word(hero.group, 'VEDANSH', 1.75, ink, 1.82).letters,
  ];

  const props = [ctScanner, candles, classifier, snapBlocks, lessons, season];
  projects.forEach((p, i) => {
    const s = at({
      name: p.name, hash: `project-${i}`, href: p.href, pos: [17 + i * 15.5, i % 2 ? -3.2 : 1.2], yaw: i % 2 ? 0.16 : -0.16,
      robot: [-1.75, 1.9], turn: -0.5, ext: 0, cam: [i % 2 ? 1.3 : -0.9, 2.5, 11.4], look: [0.45, 1.75, 0], width: 7.7, shift: 1, dark: 0,
      solids: [[-1.8, -0.4, 0.8], [-0.4, -0.4, 0.8], [1.0, -0.4, 0.8], [2.5, 1.3, 1]],
    });
    const g = s.group;
    const W = 5, H = W * 9 / 16, y = 2.42;
    const face = group(g, -0.25, 0, -0.35);
    box(face, W + 0.16, H + 0.16, 0.13, mat(0x141413, { rough: 0.4 }), 0, y, 0, 0.05);
    for (const x of [-1.8, 1.8]) {
      box(face, 0.12, y + 1.1, 0.12, alu(), x, (y + 1.1) / 2, -0.14);
      box(face, 0.12, 0.1, 1.5, alu(), x, 0.05, -0.1);
    }
    let map: THREE.Texture = photo(p.image);
    const material = new THREE.MeshBasicMaterial({ map });
    const screen = add(face, new THREE.PlaneGeometry(W, H), material, 0, y, 0.072);
    screen.castShadow = screen.receiveShadow = false;
    clickables.push({ mesh: screen, href: p.href });
    if (p.video) {
      const el = document.createElement('video');
      Object.assign(el, { src: p.video, muted: true, loop: true, playsInline: true, preload: 'none' });
      el.addEventListener('playing', () => {
        if (map instanceof THREE.VideoTexture) return;
        map = new THREE.VideoTexture(el); map.colorSpace = THREE.SRGBColorSpace;
        material.map = map; material.needsUpdate = true;
      });
      videos.push({ el, at: stations.length - 1 });
    }
    const propAt = group(g, 2.6, 0, 1.0, -0.35);
    propAt.scale.setScalar(0.92);
    s.tick = props[i](propAt);
  });

  // about: the portrait
  const about = at({ name: 'About', hash: 'about', pos: [112, -1], yaw: 0, robot: [-1.7, 2.7], turn: -0.7, ext: 0, cam: [-1.2, 3.1, 13.6], look: [0.5, 2.7, 0], width: 8.2, shift: 1, dark: 0, solids: [[-1, 0.3, 1.2], [1, 0.3, 1.2]] });
  const dotGroup = group(about.group);
  const dots = portrait(dotGroup, small);
  // the photo the dots were drawn from, on a stand
  const stand = group(about.group, 3.4, 0, 0.9, -0.4);
  box(stand, 1.38, 1.8, 0.08, mat(0xfdfcf9, { rough: 0.7 }), 0, 1.75, 0, 0.02);
  const pic = add(stand, new THREE.PlaneGeometry(1.24, 1.65), new THREE.MeshBasicMaterial({ map: photo('/scene/me.jpg') }), 0, 1.75, 0.045);
  pic.castShadow = false;
  box(stand, 0.08, 1.7, 0.08, alu(), 0, 0.85, -0.09);
  box(stand, 0.7, 0.07, 0.5, alu(), 0, 0.035, -0.06);
  about.tick = (t, near) => { dots.uIn.value = near; dots.uTime.value = t; dotGroup.rotation.y = Math.sin(t * 0.35) * 0.22; };

  const acts = [
    { build: basket, robot: [-0.62, 0], turn: 0, ext: 0.93, cam: [-2.2, 2.6, 11], look: [0, 1.75, 0], solids: [[1.1, 0, 0.7]] },
    { build: briefcase, robot: [2.7, 1.5], turn: -0.7, ext: 0, cam: [1.8, 2.6, 10.8], look: [1.15, 1.4, 0.2], solids: [[-0.9, 0, 0.8], [0.9, 0, 0.8]] },
    { build: portfolioRing, robot: [3.1, 1.3], turn: -0.6, ext: 0, cam: [0.9, 5.2, 9.8], look: [1.2, 0.55, 0], solids: [[0, 0, 2]] },
    { build: torchAndBooks, robot: [2.7, 1.2], turn: -0.7, ext: 0, cam: [0, 2.4, 10.6], look: [1.15, 1.45, 0], solids: [[0, 0, 1.5]] },
    { build: tennis, robot: [-1.9, 3.3], turn: -0.3, ext: 0, cam: [-1.8, 4.6, 11.6], look: [0.2, 1.0, 0], solids: [[2, -1.1, 0.4]] },
  ] as const;
  acts.forEach((a, i) => {
    const s = at({
      name: activities[i].name, hash: `activity-${i}`, href: activities[i].href, pos: [128 + i * 14.5, i % 2 ? 2 : -2], yaw: 0,
      robot: [...a.robot], turn: a.turn, ext: a.ext, cam: [...a.cam], look: [...a.look], width: 7, shift: 1, dark: 0, solids: a.solids.map(q => [...q] as [number, number, number]),
    });
    s.tick = a.build(s.group);
  });

  // awards: three framed photos per wall. One large, two small, mirrored on the middle wall.
  for (let w = 0; w < 3; w++) {
    const s = at({
      name: 'Awards', hash: `awards-${w}`, pos: [203 + w * 15, w % 2 ? -1.6 : 1], yaw: w % 2 ? 0.14 : -0.14, robot: [3.95, 1.0], turn: -0.75, ext: 0.6,
      cam: [w % 2 ? -1 : 1, 2.5, 11.2], look: [1.05, 1.9, 0], width: 8.8, shift: 1, dark: 1, solids: [[-2, 0, 0.8], [0, 0, 0.8], [2, 0, 0.8]],
    });
    const side = w % 2 ? -1 : 1;
    const slots = [[-1.12 * side, 2.2, 3.1, 2.75], [1.72 * side, 3.2, 1.95, 1.75], [1.72 * side, 1.25, 1.95, 1.75]];
    for (const x of [-2.85, 0.6 * side, 2.85]) { box(s.group, 0.1, 4.3, 0.1, alu(), x, 2.15, -0.14); box(s.group, 0.1, 0.1, 1.3, alu(), x, 0.05, -0.1); }
    for (const y of [0.2, 4.25]) box(s.group, 5.8, 0.1, 0.1, alu(), 0, y, -0.14);
    slots.forEach(([x, y, mw, mh], k) => {
      const i = w * 3 + k, h = honors[i];
      let fw = mw, fh = mw / h.ratio;
      if (fh > mh) { fh = mh; fw = mh * h.ratio; }
      box(s.group, fw + 0.14, fh + 0.14, 0.09, mat(0xf1eee6, { rough: 0.7 }), x, y, 0, 0.02);
      const pic = add(s.group, new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ map: photo(h.image), color: 0xf2f2f2 }), x, y, 0.05);
      pic.castShadow = false;
      clickables.push({ mesh: pic, award: i });
    });
  }

  const end = at({ name: 'Contact', hash: 'contact', pos: [250, 0], yaw: 0, robot: [3.6, 1.1], turn: -0.9, ext: 0.3, cam: [-1.6, 2.2, 12.4], look: [1.15, 1.75, 0], width: 8.2, shift: 1, dark: 1, solids: [[-1.8, 0, 1], [0, 0, 1], [1.8, 0, 1]] });
  const red = mat(RED, { rough: 0.85 });
  letters.push(...word(end.group, 'talk.', 1.95, red, 0).letters, ...word(end.group, 'Let’s', 1.95, red, 2.1).letters);

  return { stations, clickables, videos, letters, dots };
}
