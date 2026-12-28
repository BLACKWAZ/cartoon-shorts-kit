// Caesar and the pirates · deck props, built from simple shapes with flat colours.
import * as THREE from "three";
import { worldMat } from "../../kit/light";
import { paintedWood } from "../../kit/painted_wood";
import { NOTE } from "./layout";

const MATS = new Map<string, THREE.MeshStandardMaterial>();
/** cached flat world material (double-sided); shine 0 = matte, 1 = polished */
export const mt = (c: string, shine = 0, o: { trans?: number; map?: THREE.Texture } = {}) => {
  const k = `${c}|${shine}|${o.trans ?? 1}|${o.map?.uuid ?? ""}`; let m = MATS.get(k);
  if (!m) { m = worldMat(c, { shine, map: o.map ?? null }); m.side = THREE.DoubleSide; if (o.trans !== undefined && o.trans < 1) { m.transparent = true; m.opacity = o.trans; m.depthWrite = false; } MATS.set(k, m); }
  return m; };
export const COL = { wood: "#9a6a3e", woodDark: "#6e4526", woodLight: "#c49a62", iron: "#5c6068", ironLight: "#9aa0a8", brass: "#d9a93e", gold: "#e8b63a", lead: "#4a4c54" };

const msh = (geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); return m; };
const group = (...children: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...children); return g; };
const shadowed = <T extends THREE.Object3D>(g: T) => { g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const cyl = (r0: number, r1: number, h: number, n = 16, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const torus = (R: number, r: number, n = 24) => new THREE.TorusGeometry(R, r, 8, n);

/** AMPHORA standing in a rope ring (origin = deck): pointed belly, neck, two handles */
export const amphora = (tint = "#d0713f", H = 0.95) => {
  const prof = [[0, 0.02], [0.05, 0.03], [0.09, 0.14], [0.17, 0.36], [0.2, 0.55], [0.17, 0.68], [0.075, 0.76], [0.065, 0.9], [0.095, 0.93], [0.095, 0.96], [0.05, 0.96]].map(([r, y]) => new THREE.Vector2(r * H, y * H)), m = mt(tint, 0.15);
  const g = group(msh(new THREE.LatheGeometry(prof, 32), m), msh(torus(0.13 * H, 0.035), mt("#c9a46a"), [0, 0.035, 0], [Math.PI / 2, 0, 0]));
  for (const s of [1, -1]) { const c = new THREE.CatmullRomCurve3([[0.07, 0.88], [0.16, 0.88], [0.19, 0.78], [0.14, 0.68]].map(([r, y]) => new THREE.Vector3(s * r * H, y * H, 0))); g.add(msh(new THREE.TubeGeometry(c, 16, 0.017 * H, 8, false), m)); }
  return shadowed(g); };

/** OPEN CHEST of silver bars (origin = deck, front towards +x) */
export const silverChest = () => {
  const W = 0.62, D = 0.4, H = 0.3, w = paintedWood({ base: "#9a5f33", metres: 0.7, width: 0.1, len: 0, nails: false }), gold = mt(COL.gold, 0.7), silver = mt("#d5dde8", 0.9);
  const box = (x: number, y: number, z: number, m: THREE.Material, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) => msh(new THREE.BoxGeometry(x, y, z), m, p, r);
  const g = group(box(D, 0.03, W, w, [0, 0.015, 0]), box(0.03, H, W, w, [D / 2, H / 2, 0]), box(0.03, H, W, w, [-D / 2, H / 2, 0]), box(D, H, 0.03, w, [0, H / 2, W / 2]), box(D, H, 0.03, w, [0, H / 2, -W / 2]),
    box(0.03, D, W, w, [-D / 2 - 0.07, H + D / 2 - 0.01, 0], [0, 0, 0.3]));
  for (const z of [-0.2, 0.2]) g.add(box(0.045, H + 0.01, 0.05, gold, [D / 2, H / 2, z])); g.add(box(0.05, 0.09, 0.09, gold, [D / 2 + 0.005, H * 0.72, 0]));
  for (let i = 0; i < 12; i++) g.add(box(0.21, 0.055, 0.08, silver, [(i % 2 ? 0.075 : -0.08), H - 0.01 + 0.058 * Math.floor(i / 8), -0.22 + 0.145 * (i % 8 >> 1) + (i >= 8 ? 0.07 : 0)], [0, 0.25 * Math.sin(i * 7), 0]));
  return shadowed(g); };

/** the CAPTAIN'S CHAIR (origin = deck, faces +x): high back, red cushion, gold knobs */
export const captainChair = () => {
  const w = paintedWood({ base: "#a8632f", metres: 0.8, width: 0.12, len: 0, nails: false }), gold = mt(COL.gold, 0.7), red = mt("#c63a2e"), g = new THREE.Group();
  const box = (x: number, y: number, z: number, m: THREE.Material, p: [number, number, number]) => g.add(msh(new THREE.BoxGeometry(x, y, z), m, p));
  box(0.55, 0.08, 0.62, w, [0, 0.46, 0]); box(0.48, 0.08, 0.54, red, [0.01, 0.54, 0]); box(0.07, 0.95, 0.62, w, [-0.27, 0.93, 0]); box(0.03, 0.6, 0.42, red, [-0.222, 0.98, 0]);
  for (const z of [-0.29, 0.29]) { box(0.07, 0.46, 0.07, w, [0.24, 0.23, z]); box(0.07, 0.46, 0.07, w, [-0.24, 0.23, z]); box(0.5, 0.06, 0.08, w, [0, 0.76, z]); box(0.06, 0.26, 0.06, w, [0.22, 0.63, z]); g.add(msh(new THREE.SphereGeometry(0.06, 16, 12), gold, [-0.27, 1.45, z])); }
  return shadowed(g); };

/** the RANSOM NOTE: parchment facing +x, centred on the origin */
export const ransomNote = () => {
  const c = document.createElement("canvas"); c.width = 840; c.height = 1000; const g = c.getContext("2d")!; g.textAlign = "center";
  g.fillStyle = "#f6dfae"; g.fillRect(0, 0, 840, 1000); g.strokeStyle = "#c79a58"; g.lineWidth = 26; g.strokeRect(13, 13, 814, 974);
  g.fillStyle = "#3a1c14"; g.font = "900 150px Arial Black, Arial"; g.fillText("RANSOM", 420, 190, 740); g.fillStyle = "#c22a20"; g.font = "900 420px Arial Black, Arial"; g.fillText("20", 420, 545); g.fillStyle = "#3a1c14"; g.font = "900 130px Arial Black, Arial"; g.fillText("TALENTS", 420, 710, 740);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.12 }), roll = mt("#e2c088");
  return shadowed(group(msh(new THREE.PlaneGeometry(NOTE.w, NOTE.h), m, [0.004, 0, 0], [0, Math.PI / 2, 0]), msh(new THREE.PlaneGeometry(NOTE.w, NOTE.h), roll, [-0.004, 0, 0], [0, -Math.PI / 2, 0]),
    ...[1, -1].map((s) => msh(cyl(0.026, 0.026, NOTE.w + 0.05, 14), roll, [-0.01, s * NOTE.h / 2, 0], [Math.PI / 2, 0, 0])))); };

/** a distant rocky island with white houses and dark trees (origin = waterline, about 60 m wide) */
export const island = () => { const g = new THREE.Group(), rock = mt("#c9a77c"), green = mt("#6f9a4e"), dark = mt("#3f6f45"), white = mt("#fff3dc"), roof = mt("#cf6238");
  const blob = (x: number, y: number, z: number, r: number, sy: number, m: THREE.Material, seed: number) => { const q = new THREE.IcosahedronGeometry(r, 3), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + 0.09 * Math.sin(v.x * 0.5 + seed) * Math.cos(v.z * 0.6 + seed * 2) + 0.05 * Math.sin(v.y * 1.3 + seed); p.setXYZ(i, v.x * k, v.y * k * sy, v.z * k); } q.computeVertexNormals(); g.add(msh(q, m, [x, y, z])); };
  blob(0, -2, 0, 20, 0.62, rock, 1); blob(0, 0.2, 0, 17.5, 0.68, green, 2); blob(-3, -2, 20, 13, 0.6, rock, 3); blob(-3, 0, 20, 11, 0.65, green, 4); blob(2, -2, -21, 11, 0.45, rock, 5);
  for (let i = 0; i < 6; i++) { const z = -7 + i * 5.2, y = 6.2 - Math.abs(i - 2) * 0.9; g.add(msh(new THREE.BoxGeometry(3, 2.6, 3), white, [13 - Math.abs(i - 2), y, z]), msh(new THREE.ConeGeometry(2.6, 1.2, 4), roof, [13 - Math.abs(i - 2), y + 1.9, z], [0, Math.PI / 4, 0])); }
  for (let i = 0; i < 9; i++) g.add(msh(new THREE.ConeGeometry(0.9, 5, 10), dark, [9 - (i % 3) * 2, 11 - Math.abs(i - 4) * 0.7, -9 + i * 3.1]));
  return g; };
