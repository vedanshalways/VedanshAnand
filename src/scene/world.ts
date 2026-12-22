import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RED, add, canvasTexture, mat } from './kit';
import { buildRobot } from './robot';
import { buildStations } from './stations';

const PAPER = new THREE.Color(0xf4f2ee);
const NIGHT = new THREE.Color(0x0d0d0d);
const FOV = 32;
const TILE = 2;

export type WorldOptions = {
  canvas: HTMLCanvasElement;
  reduce: boolean;
  onReady: () => void;
  onNear: (i: number, name: string, href?: string) => void;
  onAward: (i: number) => void;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const turnTo = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export function createWorld({ canvas, reduce, onReady, onNear, onAward }: WorldOptions) {
  const small = window.matchMedia('(max-width: 900px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let ratio = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2);

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(PAPER.clone(), 20, 60);
  scene.fog = fog;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 160);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4ca, 0.75));
  const sun = new THREE.DirectionalLight(0xfff6ea, 2.0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 45 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  // the field: soft shadows on the page colour, plus interlocking foam-tile seams
  const floor = new THREE.Group();
  scene.add(floor);
  const shade = add(floor, new THREE.PlaneGeometry(140, 140), new THREE.ShadowMaterial({ opacity: 0.2 }));
  shade.rotation.x = -Math.PI / 2;
  shade.castShadow = false;
  const seam = canvasTexture(512, 512, c => {
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round';
    const teeth = (swap: boolean) => {
      c.beginPath();
      for (let i = 0; i <= 16; i++) {
        const a = i * 32, o = i % 2 ? 13 : 0;
        for (const [p, q] of [[a - 11, o], [a + 11, o]]) { if (swap) c.lineTo(q + 6, p); else c.lineTo(p, q + 6); }
      }
      c.stroke();
    };
    teeth(false); teeth(true);
  });
  seam.wrapS = seam.wrapT = THREE.RepeatWrapping;
  seam.repeat.setScalar(140 / TILE);
  const seamMat = new THREE.MeshBasicMaterial({ map: seam, transparent: true, color: 0x000000, opacity: 0.13, depthWrite: false });
  const seams = add(floor, new THREE.PlaneGeometry(140, 140), seamMat, 0, 0.004, 0);
  seams.rotation.x = -Math.PI / 2;
  seams.castShadow = seams.receiveShadow = false;

  const { stations, clickables, videos, letters, dots } = buildStations(scene, small);
  const N = stations.length;
  const V = (s: (typeof stations)[number], p: readonly number[]) =>
    new THREE.Vector3(p[0], p[1], p[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.yaw).add(new THREE.Vector3(s.pos[0], 0, s.pos[1]));
  const parks = stations.map(s => V(s, [s.robot[0], 0, s.robot[1]]));
  const cams = stations.map(s => V(s, s.cam));
  const looks = stations.map(s => V(s, s.look));
  const route = new THREE.CatmullRomCurve3(parks, false, 'centripetal');

  // the autonomous route, taped on the field; only the part still ahead is drawn
  const n = N * 28;
  const tape = new THREE.BufferGeometry();
  {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const p = route.getPoint(i / n), t = route.getTangent(i / n), nx = -t.z * 0.035, nz = t.x * 0.035;
      pos.push(p.x + nx, 0.016, p.z + nz, p.x - nx, 0.016, p.z - nz);
      if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    tape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    tape.setIndex(idx);
    scene.add(new THREE.Mesh(tape, new THREE.MeshBasicMaterial({ color: RED, side: THREE.DoubleSide })));
  }

  const font = getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'Arial';
  const robot = buildRobot(font);
  scene.add(robot.root);

  // loose tennis balls to knock around
  const felt = mat(0xd4e23a, { rough: 0.95 });
  const ballGeo = new THREE.SphereGeometry(0.17, 20, 14);
  const balls = [[4.4, 3.4], [5.3, 1.6], [6.4, 3.9], [24, 4.8], [41, 2.5], [57, 4.2], [73, 1.5], [90, 4], [119, 2], [181, 6.4], [184, 7], [187.6, 6.2], [190, 5], [192, 3], [196, 4.5]]
    .map(([x, z]) => ({ m: add(scene, ballGeo, felt, x, 0.17, z), vx: 0, vz: 0 }));
  const solids = stations.flatMap(s => s.solids.map(([x, z, r]) => { const p = V(s, [x, 0, z]); return { x: p.x, z: p.z, r }; }));

  /* ── layout ── */
  let W = 1, H = 1, wide = true;
  let centers: number[] = [];
  const measure = () => {
    const els = document.querySelectorAll<HTMLElement>('[data-stop]');
    centers = [...els].map(e => { const r = e.getBoundingClientRect(); return r.top + window.scrollY + r.height / 2; });
    if (centers.length) centers[0] = Math.min(centers[0], H / 2);
  };
  const resize = () => {
    W = window.innerWidth; H = canvas.clientHeight || window.innerHeight;
    wide = W >= 900;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    dots.uScale.value = (H * ratio) / (2 * Math.tan((FOV * Math.PI) / 360));
    measure();
  };

  /* ── state ── */
  let p = 0, driving = false, blend = 0, last = 0, time = 0, raf = 0, dead = false, near = -1;
  let roll = 0, ext = 0, heading = 0, tilt = 0, prevV = 0, intro = reduce ? 1 : 0;
  const pos = parks[0].clone(), prev = pos.clone();
  const drive = { x: 0, z: 0, h: 0, v: 0, w: 0 };
  const input = { f: 0, t: 0 };
  const keys = new Set<string>();
  const camPos = cams[0].clone(), camLook = looks[0].clone(), fromPos = new THREE.Vector3(), fromLook = new THREE.Vector3(), fromBot = new THREE.Vector3();
  let fromShift = 0, shiftNow = 0, fromHeading = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const show = stations.map(() => 0);
  const hops = letters.map(() => ({ y: 0, v: 0 }));

  const target = () => {
    if (centers.length < 2) return 0;
    const y = window.scrollY + H / 2;
    if (y <= centers[0]) return 0;
    for (let i = 0; i < centers.length - 1; i++) {
      if (y < centers[i + 1]) {
        const f = (y - centers[i]) / (centers[i + 1] - centers[i]);
        return reduce ? i + Math.round(f) : i + smooth((f - 0.2) / 0.6);
      }
    }
    return centers.length - 1;
  };

  // camera distance multiplier so the subject always fits
  const fit = (i: number) => {
    const s = stations[i], d = cams[i].distanceTo(looks[i]);
    const seen = 2 * Math.tan((FOV * Math.PI) / 360) * d * camera.aspect;
    return Math.max(1, s.width / (seen * (wide ? (s.shift ? 0.6 : 0.84) : s.shift ? 0.9 : 0.84)));
  };

  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const frame = (dt: number) => {
    time += dt;
    intro = Math.min(1, intro + dt / 2.2);
    const goal = target();
    p = reduce ? goal : p + (goal - p) * (1 - Math.exp(-dt * 6));
    const i = Math.min(N - 2, Math.floor(p)), f = p - i, s0 = stations[i], s1 = stations[i + 1];
    blend = Math.max(0, blend - dt / 1.1);
    const k = smooth(blend);

    // robot
    prev.copy(pos);
    const parkW = 1 - smooth(Math.min(f, 1 - f) * 5);
    if (driving) {
      const fwd = clamp(input.f + (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0), -1, 1);
      const trn = clamp(input.t + (keys.has('l') ? 1 : 0) - (keys.has('r') ? 1 : 0), -1, 1);
      drive.v += (fwd * 9.5 - drive.v) * (1 - Math.exp(-dt * 3.2));
      drive.w += (trn * 2.5 * (drive.v < -0.4 ? -1 : 1) - drive.w) * (1 - Math.exp(-dt * 8));
      drive.h += drive.w * dt;
      drive.x += Math.cos(drive.h) * drive.v * dt;
      drive.z -= Math.sin(drive.h) * drive.v * dt;
      for (const o of solids) {
        const dx = drive.x - o.x, dz = drive.z - o.z, d = Math.hypot(dx, dz) || 1, m = o.r + 0.85;
        if (d < m) { drive.x = o.x + (dx / d) * m; drive.z = o.z + (dz / d) * m; drive.v *= 0.9; }
      }
      drive.x = clamp(drive.x, -12, 262);
      drive.z = clamp(drive.z, -16, 18);
      pos.set(drive.x, 0, drive.z);
      heading = drive.h;
    } else {
      route.getPoint(p / (N - 1), pos);
      const t = route.getTangent(p / (N - 1));
      let h = Math.atan2(-t.z, t.x) + mix(s0.turn, s1.turn, f < 0.5 ? 0 : 1) * parkW;
      if (intro < 1 && p < 0.05) { pos.x -= (1 - smooth(intro * 1.15 - 0.15)) * 11; h *= smooth(intro * 2 - 1); }
      if (k > 0) { pos.lerp(fromBot, k); h = turnTo(h, fromHeading, k); }
      heading = h;
    }
    const step = a.copy(pos).sub(prev);
    const dist = step.x * Math.cos(heading) - step.z * Math.sin(heading);
    roll += dist / 0.3;
    const v = dt > 0 ? dist / dt : 0;
    tilt += (clamp((v - prevV) * 0.02, -0.06, 0.06) - tilt) * (1 - Math.exp(-dt * 8));
    prevV = v;
    const wantExt = driving ? 0 : mix(s0.ext, s1.ext, f < 0.5 ? 0 : 1) * parkW;
    ext = reduce ? wantExt : ext + (wantExt - ext) * (1 - Math.exp(-dt * 4));
    robot.root.position.copy(pos);
    robot.root.rotation.y = heading;
    robot.pose(ext, roll, tilt);

    tape.setDrawRange(driving ? 0 : Math.floor((p / (N - 1)) * n) * 6, Infinity);

    // camera
    const dolly = (n: number, o: THREE.Vector3) => o.copy(cams[n]).sub(looks[n]).multiplyScalar(fit(n)).add(looks[n]);
    let shift: number;
    if (driving) {
      a.set(pos.x - Math.cos(heading) * 8.5, 4.3, pos.z + Math.sin(heading) * 8.5);
      b.set(pos.x + Math.cos(heading) * 3, 1.3, pos.z - Math.sin(heading) * 3);
      camPos.lerp(a, 1 - Math.exp(-dt * 3.4));
      camLook.lerp(b, 1 - Math.exp(-dt * 6));
      shift = mix(0, fromShift, k);
    } else {
      dolly(i, a); dolly(i + 1, b);
      a.lerp(b, f);
      const arc = Math.sin(f * Math.PI);
      a.y += arc * 1.1; a.z += arc * 2;
      b.copy(looks[i]).lerp(looks[i + 1], f);
      if (intro < 1 && p < 0.05) { const q = 1 - smooth(intro); a.y += q * 1.8; a.z += q * 4; }
      camPos.copy(a); camLook.copy(b);
      shift = mix(s0.shift, s1.shift, f);
      if (k > 0) { camPos.lerp(fromPos, k); camLook.lerp(fromLook, k); shift = mix(shift, fromShift, k); }
    }
    shiftNow = shift;
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 4));
    mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 4));
    const par = driving || reduce ? 0 : 1;
    camera.position.set(camPos.x + mouse.sx * 0.7 * par, camPos.y - mouse.sy * 0.35 * par, camPos.z);
    camera.lookAt(camLook);
    const hero = 1 - clamp(p);
    const lift = driving ? 0 : wide ? 0.07 * hero : 0.2 - 0.08 * hero;
    camera.setViewOffset(W, H, wide ? -0.185 * W * shift : 0, H * lift, W, H);

    // light, page colour
    const gx = Math.round(camLook.x / TILE) * TILE, gz = Math.round(camLook.z / TILE) * TILE;
    floor.position.set(gx, 0, gz);
    sun.target.position.set(camLook.x, 0, camLook.z);
    sun.position.set(camLook.x - 7, 14, camLook.z + 9);
    const at = driving ? camLook.x : 0;
    const dark = driving ? smooth((at - 192) / 6) : smooth((mix(s0.dark, s1.dark, f) - 0.3) / 0.4);
    const d = camPos.distanceTo(camLook);
    fog.near = d * 1.5; fog.far = d * 4.2;
    fog.color.copy(PAPER).lerp(NIGHT, dark);
    seamMat.color.setScalar(dark); seamMat.opacity = mix(0.13, 0.16, dark);
    const root = document.documentElement.style;
    root.setProperty('--bg', `#${fog.color.getHexString()}`);
    const ch = dark > 0.5 ? 244 : 20;
    root.setProperty('--fg', `${ch} ${ch} ${ch}`);
    root.setProperty('--hero', (1 - smooth((goal - 0.02) * 5)).toFixed(3));
    document.documentElement.classList.toggle('past-hero', goal > 0.3);

    // stations
    let best = -1, bd = 7;
    stations.forEach((s, n) => {
      const dx = Math.abs(s.pos[0] - camLook.x);
      s.group.visible = dx < 34 + (driving ? 14 : 0);
      const dr = Math.hypot(pos.x - parks[n].x, pos.z - parks[n].z);
      if (dr < bd) { bd = dr; best = n; }
      const want = dr < 6.5 ? 1 : dr > 13 ? 0 : show[n];
      show[n] = reduce ? 1 : clamp(show[n] + Math.sign(want - show[n]) * dt / 1.5);
      if (s.group.visible) s.tick?.(reduce ? 1.2 : time, show[n], dt);
    });
    if (best !== near) {
      near = best;
      onNear(best, best < 0 ? '' : stations[best].name, best < 0 ? undefined : stations[best].href);
    }
    for (const v of videos) {
      const on = stations[v.at].group.visible && Math.abs(stations[v.at].pos[0] - camLook.x) < 9 && !reduce;
      if (on && v.el.paused) v.el.play().catch(() => {});
      else if (!on && !v.el.paused) v.el.pause();
    }

    // letters drop in, and hop when touched
    letters.forEach((m, n) => {
      const h = hops[n];
      if (h.y > 0 || h.v > 0) {
        h.v -= 14 * dt; h.y += h.v * dt;
        if (h.y <= 0) { h.y = 0; h.v = h.v < -1.4 ? -h.v * 0.32 : 0; }
      }
      const q = n < 12 ? clamp(intro * 2.6 - (n < 5 ? n * 0.09 : 0.45 + (n - 5) * 0.09)) : 1;
      m.visible = q > 0;
      m.position.y = m.userData.baseY + h.y + (1 - q * q) * 5;
    });

    // balls
    for (const o of balls) {
      const bx = o.m.position.x - pos.x, bz = o.m.position.z - pos.z, bdist = Math.hypot(bx, bz) || 1;
      if (bdist < 1.15) {
        const sp = Math.max(2, Math.abs(v) * 1.25);
        o.vx = (bx / bdist) * sp; o.vz = (bz / bdist) * sp;
        o.m.position.x = pos.x + (bx / bdist) * 1.15; o.m.position.z = pos.z + (bz / bdist) * 1.15;
      }
      if (o.vx || o.vz) {
        o.m.position.x += o.vx * dt; o.m.position.z += o.vz * dt;
        o.m.rotation.z -= (o.vx * dt) / 0.17; o.m.rotation.x += (o.vz * dt) / 0.17;
        const drag = Math.exp(-dt * 0.9);
        o.vx *= drag; o.vz *= drag;
        if (Math.hypot(o.vx, o.vz) < 0.04) o.vx = o.vz = 0;
      }
    }
    renderer.render(scene, camera);
  };

  /* ── loop; drops resolution if the device can't keep up ── */
  let slow = 0, frames = 0, covered = false;
  const loop = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    last = now;
    if (document.hidden || covered) return;
    frame(Math.min(raw, 0.05));
    if (++frames === 2) onReady();
    if (frames > 40) {
      slow = raw > 0.03 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio * 0.75); slow = 0; resize(); }
    }
  };
  const still = () => { if (reduce && !driving) requestAnimationFrame(() => { if (!dead) { frame(0.016); if (++frames === 1) onReady(); } }); };

  /* ── input ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (e: PointerEvent | MouseEvent, list: THREE.Object3D[]) => {
    ndc.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(list, false).find(h => h.object.parent?.visible && h.object.parent.parent?.visible)?.object;
  };
  const meshes = clickables.map(c => c.mesh);
  const overCopy = (e: Event) => e.target instanceof Element && !!e.target.closest('a, button, dialog, .copy, nav, footer');
  const onMove = (e: PointerEvent) => {
    mouse.x = (e.clientX / W) * 2 - 1; mouse.y = (e.clientY / H) * 2 - 1;
    if (e.pointerType !== 'mouse' || overCopy(e)) { document.body.style.cursor = ''; return; }
    document.body.style.cursor = pick(e, meshes) ? 'pointer' : '';
    const l = pick(e, letters);
    if (l) hop(letters.indexOf(l as THREE.Mesh));
  };
  const hop = (n: number) => { if (n >= 0 && !reduce && hops[n].y === 0) hops[n].v = 4.2; };
  const onClick = (e: MouseEvent) => {
    if (overCopy(e)) return;
    const m = pick(e, meshes), c = clickables.find(q => q.mesh === m);
    if (c?.href) window.open(c.href, '_blank', 'noopener');
    else if (c?.award !== undefined) onAward(c.award);
    else { const l = pick(e, letters); if (l) hop(letters.indexOf(l as THREE.Mesh)); }
  };
  const map: Record<string, string> = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  const onKey = (e: KeyboardEvent) => {
    const m = map[e.code];
    if (!driving || !m || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (e.type === 'keydown') keys.add(m); else keys.delete(m);
  };
  const onBlur = () => keys.clear();
  const ro = new ResizeObserver(() => { resize(); still(); });
  ro.observe(canvas);
  ro.observe(document.body);
  const foot = document.querySelector('footer');
  const io = new IntersectionObserver(([e]) => { covered = e.intersectionRatio > 0.98 && e.boundingClientRect.top <= 0; }, { threshold: [0, 0.99] });
  if (foot) io.observe(foot);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', onBlur);
  window.addEventListener('scroll', still, { passive: true });
  resize();
  p = target();
  if (p > 0.05) intro = 1;
  const runLoop = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); };
  if (reduce) { frame(0.016); frames = 1; onReady(); setTimeout(still, 600); setTimeout(still, 2500); } else runLoop();

  const api = {
    input,
    setDriving(on: boolean) {
      if (on === driving) return;
      fromPos.copy(camPos); fromLook.copy(camLook); fromBot.copy(pos); fromShift = shiftNow; fromHeading = heading;
      if (on) { Object.assign(drive, { x: pos.x, z: pos.z, h: heading, v: 0, w: 0 }); intro = 1; }
      driving = on;
      keys.clear(); input.f = input.t = 0;
      blend = reduce && !on ? 0 : 1;
      if (reduce) { if (on) runLoop(); else { cancelAnimationFrame(raf); setTimeout(still, 60); } }
    },
    // section to return to when the driver hands control back
    nearest() {
      let n = 0, d = Infinity;
      parks.forEach((q, i) => { const e = q.distanceTo(pos); if (e < d) { d = e; n = i; } });
      return n;
    },
    // used by local screenshot tests
    debug: { frame, stop() { cancelAnimationFrame(raf); dead = true; }, jump(n: number) { p = n; intro = 1; }, renderer, camera, drive },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('scroll', still);
      document.body.style.cursor = '';
      for (const v of videos) { v.el.pause(); v.el.removeAttribute('src'); }
      scene.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose(); });
      pm.dispose();
      renderer.dispose();
      document.documentElement.classList.remove('past-hero');
      for (const q of ['--bg', '--fg', '--hero']) document.documentElement.style.removeProperty(q);
    },
  };
  return api;
}
export type World = ReturnType<typeof createWorld>;
