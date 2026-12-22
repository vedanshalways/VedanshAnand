import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import glyphs from './glyphs.json';

export const RED = 0xc41414;
export const INK = 0x121211;
export const ALU = 0xb9bdc1;

type MatOpts = { rough?: number; metal?: number; opacity?: number; emissive?: number };
const cache = new Map<string, THREE.MeshStandardMaterial>();

export function mat(color: number, o: MatOpts = {}) {
  const key = `${color}|${o.rough}|${o.metal}|${o.opacity}|${o.emissive}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0,
      transparent: o.opacity !== undefined, opacity: o.opacity ?? 1,
    });
    if (o.emissive !== undefined) { m.emissive.setHex(o.emissive); m.emissiveIntensity = 1; }
    cache.set(key, m);
  }
  return m;
}
export const alu = () => mat(ALU, { rough: 0.38, metal: 0.75 });

export function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export function box(parent: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  return add(parent, geo, m, x, y, z);
}
export function cyl(parent: THREE.Object3D, r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, r2 = r, seg = 28) {
  return add(parent, new THREE.CylinderGeometry(r2, r, h, seg), m, x, y, z);
}
export function group(parent: THREE.Object3D, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}

type Glyph = { w: number; d: string };
const G = glyphs as Record<string, Glyph>;

export function shapesOf(key: string) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${G[key].d}"/></svg>`);
  return paths.flatMap(p => p.toShapes());
}

// A word as separate extruded letters, cap height `cap`, centred on x and standing on y = 0.
export function word(parent: THREE.Object3D, text: string, cap: number, m: THREE.Material, y = 0, z = 0) {
  const track = -0.035;
  const total = [...text].reduce((a, c) => a + G[c].w + track, -track) * cap;
  let x = -total / 2;
  const out: THREE.Mesh[] = [];
  for (const c of text) {
    const geo = new THREE.ExtrudeGeometry(shapesOf(c), { depth: 0.36, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
    geo.scale(cap, cap, cap);
    const mesh = add(parent, geo, m, x, y, z);
    mesh.userData.baseY = y;
    out.push(mesh);
    x += (G[c].w + track) * cap;
  }
  return { letters: out, width: total };
}

export function canvasTexture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  paint(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const logoPath = () => new Path2D(G.logo.d);
