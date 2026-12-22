import * as THREE from 'three';
import { INK, RED, add, alu, box, canvasTexture, cyl, group, logoPath, mat } from './kit';

// An FTC-style robot: mecanum drive, linear slides with a claw, number plates. Forward is +x.
export function buildRobot(font: string) {
  const root = new THREE.Group();
  const body = group(root);
  const ink = mat(INK, { rough: 0.5 });
  const red = mat(RED, { rough: 0.45 });
  const yellow = mat(0xf2b51d, { rough: 0.5 });

  // drivetrain plates and cross members
  for (const s of [-1, 1]) {
    box(body, 1.9, 0.34, 0.05, ink, 0, 0.36, s * 0.58, 0.02);
    box(body, 1.9, 0.09, 0.09, alu(), 0, 0.5, s * 0.5);
    for (const x of [-0.55, 0, 0.55]) cyl(body, 0.035, 0.03, yellow, x, 0.4, s * 0.615).rotation.x = Math.PI / 2;
  }
  for (const x of [-0.88, -0.1, 0.88]) box(body, 0.09, 0.09, 1.1, alu(), x, 0.36, 0);
  box(body, 1.66, 0.035, 0.96, ink, 0, 0.27, 0);

  // mecanum wheels
  const wheels: THREE.Group[] = [];
  const roller = new THREE.CapsuleGeometry(0.052, 0.2, 4, 10);
  for (const x of [-0.62, 0.62]) for (const s of [-1, 1]) {
    const w = group(body, x, 0.3, s * 0.78);
    const hub = cyl(w, 0.19, 0.2, red);
    hub.rotation.x = Math.PI / 2;
    const cap = cyl(w, 0.06, 0.3, alu());
    cap.rotation.x = Math.PI / 2;
    for (const e of [-1, 1]) { const p = cyl(w, 0.235, 0.018, ink, 0, 0, e * 0.105); p.rotation.x = Math.PI / 2; }
    const rm = new THREE.InstancedMesh(roller, mat(0x3a3a38, { rough: 0.9 }), 10);
    rm.castShadow = true;
    const o = new THREE.Object3D();
    const lean = (x > 0 ? 1 : -1) * s * 0.78;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const n = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      o.position.copy(n).multiplyScalar(0.245);
      const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(n, lean);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      o.updateMatrix();
      rm.setMatrixAt(i, o.matrix);
    }
    w.add(rm);
    wheels.push(w);
  }

  // electronics
  box(body, 0.44, 0.13, 0.5, mat(0x2b2b2b, { rough: 0.4 }), -0.6, 0.62, 0, 0.03);
  box(body, 0.36, 0.02, 0.1, mat(0xe8742a), -0.6, 0.695, 0.12);
  box(body, 0.3, 0.16, 0.62, mat(0x25364f, { rough: 0.5 }), 0.42, 0.37, 0, 0.03);
  for (const [c, z] of [[RED, 0.1], [0x222222, 0], [0xf2b51d, -0.1]] as const) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.42, 0.64, z), new THREE.Vector3(-0.2, 0.8, z * 1.6),
      new THREE.Vector3(0.12, 0.62, z * 2), new THREE.Vector3(0.36, 0.46, z),
    ]);
    add(body, new THREE.TubeGeometry(curve, 18, 0.016, 6), mat(c, { rough: 0.7 }));
  }

  // number plates
  const plate = canvasTexture(768, 224, c => {
    c.fillStyle = '#cc1a1a'; c.fillRect(0, 0, 768, 224);
    c.fillStyle = '#fff';
    c.save(); c.translate(130, 170); c.scale(116, -116); c.fill(logoPath()); c.restore();
    c.font = `800 158px ${font}, sans-serif`;
    c.textBaseline = 'middle'; c.textAlign = 'center';
    c.fillText('26336', 498, 120, 470);
  });
  const plateMat = new THREE.MeshStandardMaterial({ map: plate, roughness: 0.5 });
  for (const s of [-1, 1]) {
    box(body, 1.5, 0.45, 0.03, red, 0, 0.78, s * 0.64, 0.01);
    const p = add(body, new THREE.PlaneGeometry(1.48, 0.432), plateMat, 0, 0.78, s * 0.657);
    p.castShadow = false;
    if (s < 0) p.rotation.y = Math.PI;
    for (const x of [-0.6, 0.6]) box(body, 0.06, 0.2, 0.06, alu(), x, 0.6, s * 0.6);
  }

  // slides: fixed stage plus two that telescope
  const rail = (parent: THREE.Object3D, h: number, x: number, z: number) => {
    const r = box(parent, 0.085, h, 0.085, alu(), x, h / 2, z);
    const groove = box(r, 0.09, h * 0.98, 0.022, mat(0x55585b, { rough: 0.6 }));
    groove.castShadow = false;
    return r;
  };
  const lift = group(body, -0.12, 0.4, 0);
  for (const s of [-1, 1]) rail(lift, 1.25, 0, s * 0.34);
  box(lift, 0.09, 0.07, 0.78, ink, 0, 1.25, 0);
  const s2 = group(lift, 0.1, 0.06, 0);
  for (const s of [-1, 1]) rail(s2, 1.2, 0, s * 0.34);
  box(s2, 0.08, 0.06, 0.74, ink, 0, 1.2, 0);
  const s3 = group(s2, 0.1, 0.04, 0);
  for (const s of [-1, 1]) rail(s3, 1.12, 0, s * 0.34);
  box(s3, 0.08, 0.06, 0.74, ink, 0, 0.62, 0);
  for (const s of [-1, 1]) { const p = cyl(lift, 0.055, 0.05, yellow, 0.05, 1.28, s * 0.34); p.rotation.x = Math.PI / 2; }

  // arm and claw
  const arm = group(s3, 0.04, 0.62, 0);
  box(arm, 0.72, 0.09, 0.16, red, 0.36, 0, 0, 0.02);
  const servo = cyl(arm, 0.09, 0.26, ink, 0, 0, 0); servo.rotation.x = Math.PI / 2;
  const jaws: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const j = group(arm, 0.72, 0, s * 0.07);
    box(j, 0.26, 0.08, 0.05, ink, 0.11, 0, s * 0.09);
    box(j, 0.22, 0.12, 0.045, yellow, 0.3, 0, s * 0.115, 0.01);
    jaws.push(j);
  }
  const cube = box(arm, 0.24, 0.24, 0.2, mat(0xf2b51d, { rough: 0.55 }), 1.02, 0, 0, 0.03);

  return {
    root, body, wheels, cube,
    pose(ext: number, roll: number, tilt: number) {
      s2.position.y = 0.06 + ext * 0.98;
      s3.position.y = 0.04 + ext * 0.92;
      arm.rotation.z = 0.12 - ext * 0.12;
      for (const w of wheels) w.rotation.z = -roll;
      body.rotation.z = tilt;
    },
  };
}
export type Robot = ReturnType<typeof buildRobot>;
