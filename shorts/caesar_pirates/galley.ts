// Caesar and the pirates · THE GALLEY: a low oared ship with one square sail, adapted from examples/pirate_ship/ship.ts (same parametric hull).
// Metres; x = length (bow +x), y = 0 waterline, z = beam. `deck` is a node at deck height: characters and props hang from it.
import * as THREE from "three";
import { paintedWood, paintedMetal } from "../../kit/painted_wood";
import { Builder } from "../../kit/builder";
import { Ropes, ropeMat } from "../../kit/rope";
import { cloth, sailDrawing, type Cloth, type Drawing } from "../../kit/cloth";
import { mt } from "./props";

export type ShipOpts = {
  length: number; beam: number; depth: number; draft: number; bulwark: number; sheer: number;
  hull: { tint: string }; stripes: { y0: number; y1: number; color: string }[];
  bulwarkIn: string; rail: string; railR: number; sail: string;
  mast: { s: number; height: number }; /** rigging rope radius */ rigging: number; oars: number;
};

export const GALLEY: ShipOpts = {
  length: 17, beam: 4.4, depth: 1.25, draft: 1.4, bulwark: 0.6, sheer: 0.85,
  hull: { tint: "#8f5a30" }, stripes: [{ y0: 1.42, y1: 1.62, color: "#c23a2c" }, { y0: -0.05, y1: 0.3, color: "#2f5f7a" }],
  bulwarkIn: "#c8643c", rail: "#d9a55e", railR: 0.07, sail: "#f3e6c8",
  mast: { s: 0.406, height: 8.6 }, rigging: 0.014, oars: 9,
};
/** cream sail with two broad red bands and a painted trident: this crew's own mark */
const paintSail: Drawing = (g, W, H) => { g.fillStyle = "#c63a2e"; for (const y of [0.1, 0.78]) g.fillRect(0, H * y, W, H * 0.13);
  g.strokeStyle = g.fillStyle = "#1f6f86"; g.lineWidth = W * 0.036; g.lineCap = "round"; g.lineJoin = "round"; const cx = W / 2, r = W * 0.115, y0 = H * 0.36, y1 = H * 0.5;
  g.beginPath(); g.moveTo(cx, y0 - H * 0.03); g.lineTo(cx, H * 0.7); g.moveTo(cx - r, y0); g.quadraticCurveTo(cx - r, y1, cx, y1); g.quadraticCurveTo(cx + r, y1, cx + r, y0); g.stroke();
  for (const [x, y] of [[cx, y0 - H * 0.03], [cx - r, y0], [cx + r, y0]]) { g.beginPath(); g.moveTo(x, y - H * 0.055); g.lineTo(x + W * 0.042, y + H * 0.01); g.lineTo(x - W * 0.042, y + H * 0.01); g.closePath(); g.fill(); } };

const msh = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => { const me = new THREE.Mesh(g, m); me.castShadow = shadow; me.receiveShadow = true; return me; };

export type Ship = { g: THREE.Group; deck: THREE.Group; o: ShipOpts; sails: Cloth[]; 
  /** hull, bulwark and rail: a shot may switch their shadow off if a grazing sun would cover the deck (`sides.forEach(m => m.castShadow = false)`) */ sides: THREE.Mesh[];
  /** edge of the deck: half beam (m) at length x */ halfBeam: (x: number) => number; anchors: Record<string, THREE.Vector3>;
  update: (t: number, sun: THREE.Vector3, sunCol: THREE.Color, cam: THREE.Camera) => void };

export const buildShip = (o: ShipOpts): Ship => {
  const L = o.length, B = o.beam, g = new THREE.Group(), deckNode = new THREE.Group(); deckNode.position.y = o.depth; g.add(deckNode);
  // ---------- hull shape ----------
  const widthS = (s: number) => (s < 0.62 ? 0.84 + 0.16 * Math.sin((s / 0.62) * Math.PI / 2) : Math.pow(Math.max(0, Math.cos(((s - 0.62) / 0.38) * Math.PI / 2)), 0.72));
  const half = (s: number) => (B / 2) * widthS(s);
  const yTop = (s: number) => o.depth + o.bulwark + o.sheer * Math.pow(2 * s - 1, 2) * (s > 0.5 ? 1.2 : 0.75);
  const yKeel = (s: number) => -o.draft * (1 - 0.8 * Math.pow(Math.max(0, (s - 0.75) / 0.25), 1.5));
  const tumble = 0.07, fz = (t: number) => (t < 0.72 ? 1 - Math.pow(1 - t / 0.72, 2.3) : 1 - tumble * Math.pow((t - 0.72) / 0.28, 2));   // tumblehome of the topsides
  const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const xS = (s: number, t: number) => -L / 2 + s * L + sm(0.86, 1, s) * t * 0.07 * L - sm(0.05, 0, s) * t * 0.02 * L;
  const P = (s: number, t: number, side: number, inset = 0) => { const y = yKeel(s) + t * (yTop(s) - yKeel(s)); return new THREE.Vector3(xS(s, t), y, side * Math.max(0, half(s) * fz(t) - inset)); };
  const tOf = (s: number, y: number) => (y - yKeel(s)) / (yTop(s) - yKeel(s));
  const sOfX = (x: number) => Math.min(1, Math.max(0, (x + L / 2) / L));
  const halfBeam = (x: number) => { const s = sOfX(x); return half(s) * fz(tOf(s, o.depth)); };

  /** skin: grid (s, t) → point; uv in metres (u along, v up; `vertical` = the texture has its planks vertical) */
  const skin = (s0: number, s1: number, t0: (s: number) => number, t1: (s: number) => number, side: number, nx: number, ny: number, inset = 0, metres = 2, vertical = false, flip = false) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nx; i++) { const s = s0 + ((s1 - s0) * i) / nx; for (let j = 0; j <= ny; j++) { const t = t0(s) + ((t1(s) - t0(s)) * j) / ny, p = P(s, t, side, inset);
      pos.push(p.x, p.y, p.z); const u = p.x / metres, v = p.y / metres; uv.push(vertical ? v : u, vertical ? u : v); } }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + 1, c = a + ny + 1, d = c + 1; const fl = (side > 0) !== flip; if (fl) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  };
  const NX = 64, PLANK = { width: 0.25, len: 3.2, grain: 0.6, edge: 0.16, seamWidth: 0.012, relief: 1.6 };
  const mHull = paintedWood({ base: o.hull.tint, metres: 2, box: false, vertical: true, ...PLANK });
  const sides: THREE.Mesh[] = [];
  for (const side of [1, -1]) { const m = msh(skin(0, 1, () => 0, () => 1, side, NX, 22, 0, 2, true), mHull); sides.push(m); g.add(m); }
  // painted stripes: strips stuck to the hull (1.5 cm outside)
  for (const f of o.stripes) { const mF = paintedWood({ base: f.color, metres: 2, box: false, vertical: true, ...PLANK, grain: 0.2, seed: 3 });
    for (const side of [1, -1]) g.add(msh(skin(0.004, 0.996, (s) => Math.max(0, tOf(s, f.y0)), (s) => Math.min(1, tOf(s, f.y1)), side, NX, 2, -0.015, 2, true), mF, false)); }
  // transom: closes the hull at s = 0
  { const pts: THREE.Vector2[] = []; for (let j = 0; j <= 16; j++) { const p = P(0, j / 16, 1); pts.push(new THREE.Vector2(p.z, p.y)); } for (let j = 16; j >= 0; j--) { const p = P(0, j / 16, -1); pts.push(new THREE.Vector2(p.z, p.y)); }
    const ge = new THREE.ShapeGeometry(new THREE.Shape(pts)); ge.rotateY(-Math.PI / 2); ge.translate(-L / 2 - 0.01, 0, 0); g.add(msh(ge, paintedWood({ base: o.hull.tint, metres: 2, vertical: true, width: 0.3 }))); }
  // inner face of the bulwark, and the deck
  const mBI = paintedWood({ base: o.bulwarkIn, metres: 1.5, box: false, vertical: true, width: 0.19, len: 0, nails: false }), thick = 0.12;
  for (const side of [1, -1]) { const m = msh(skin(0.004, 0.99, (s) => tOf(s, o.depth), () => 1, side, NX, 4, thick, 1.5, true, true), mBI); sides.push(m); g.add(m); }
  { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 60; i++) { const s = i / 60, p = P(s, tOf(s, o.depth), 1, thick * 0.5); pts.push(new THREE.Vector2(p.x, p.z)); }
    for (let i = 60; i >= 0; i--) { const s = i / 60, p = P(s, tOf(s, o.depth), -1, thick * 0.5); pts.push(new THREE.Vector2(p.x, p.z)); }
    const gd = new THREE.ShapeGeometry(new THREE.Shape(pts)); gd.rotateX(-Math.PI / 2); gd.translate(0, o.depth, 0);
    g.add(msh(gd, paintedWood({ base: "#dcb27a", metres: 1.8, width: 0.24, len: 2.6, grain: 1, variation: 0.08, edge: 0.18, knots: 3 }), false)); }
  // inside of the transom, seen from the deck
  { const y0 = o.depth, y1 = yTop(0), z0 = halfBeam(-L / 2), z1 = half(0) * fz(1), sh = new THREE.Shape([[-z0, y0], [z0, y0], [z1, y1], [-z1, y1]].map(([z, y]) => new THREE.Vector2(-z, y)));
    const ge = new THREE.ShapeGeometry(sh); ge.rotateY(Math.PI / 2); ge.translate(-L / 2 + 0.16, 0, 0); g.add(msh(ge, paintedWood({ base: o.bulwarkIn, metres: 1.5, width: 0.19, len: 0, nails: false }))); }
  // rail: a rounded handrail on top of the bulwark
  { const mR = paintedWood({ base: o.rail, metres: 1.2, width: 0.15, len: 0, nails: false });
    for (const side of [1, -1]) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const s = 0.005 + (i / 40) * 0.985; const p = P(s, 1, side, thick * 0.5); p.y += o.railR * 0.4; pts.push(p); }
      const m = msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, o.railR, 8, false), mR); sides.push(m); g.add(m); } }
  const A = new Builder(), mWood = paintedWood({ base: "#a8703c", metres: 1.4, vertical: true, width: 0.35, len: 0, nails: false, grain: 0.7 }), mIron = paintedMetal("#6c727c");
  // stanchions inside the bulwark
  const step = 1.1;
  for (const side of [1, -1]) for (let x = -L / 2 + step; x < L / 2 - step * 1.5; x += step) { const s = sOfX(x), y0 = o.depth, y1 = yTop(s), p = P(s, tOf(s, (y0 + y1) / 2), side, thick + 0.04);
    A.box(0.09, y1 - y0, 0.08, mBI, p.x, (y0 + y1) / 2, p.z, 0.01); }
  // wales: ribbons along each high stripe, they give a line of light above and of shadow below (the hull stops reading as a flat box)
  { const rC = 0.035, mWale = paintedWood({ base: "#7a4a28", metres: 1.5, width: 0.5, len: 0, nails: false, grain: 0.3 });
    for (const f of o.stripes.filter((f) => f.y0 > 0.5)) for (const y of [f.y0, f.y1]) for (const side of [1, -1]) { const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) { const s = 0.006 + (i / 48) * 0.985; if (yTop(s) < y + 0.1) continue; pts.push(P(s, tOf(s, y), side, -rC * 0.6)); }
      if (pts.length > 3) g.add(msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, rC, 8, false), mWale)); } }
  // ---------- mast, gaff, sails and rigging ----------
  const sails: Cloth[] = [], R = new Ropes(), r = o.rigging, mSpar = paintedWood({ base: "#b07a45", metres: 1.4, vertical: true, width: 0.35, len: 0, nails: false, grain: 0.8, seamWidth: 0.003 });
  const pl = o.mast, x = -L / 2 + pl.s * L, R0 = 0.17, H = pl.height, top = o.depth + H;
  A.cyl(R0 * 0.62, H, mSpar, x, o.depth + H / 2, 0, [0, 0, 0], 14, R0); for (let k = 1; k <= 4; k++) A.cyl(R0 * 1.08 - (k * R0 * 0.08), R0 * 0.25, mIron, x, o.depth + (H * k) / 6, 0, [0, 0, 0], 14);
  A.cyl(R0 * 2.4, R0 * 0.35, mWood, x, o.depth + H * 0.72, 0, [0, 0, 0], 14);   // masthead top
  { // square sail across the ship, hung from a yard; its foot stays above the crew's heads
    const yardY = o.depth + H * 0.86, footY = o.depth + 3.0, half = 2.9, sx = x + 0.28;
    A.cyl(0.075, half * 2 + 0.6, mSpar, sx, yardY, 0, [Math.PI / 2, 0, 0], 10);
    const v = cloth({ corners: [[-half, 0], [half, 0], [half * 0.97, yardY - footY], [-half * 0.97, yardY - footY]], drawing: sailDrawing({ color: o.sail, cloths: 8, reefs: [], over: paintSail, overAlpha: 0.92 }), belly: 0.7, wind: 0.4, seg: [28, 24], boltRope: 0.025 });
    v.position.set(sx + 0.06, footY, 0); v.rotation.y = Math.PI / 2; g.add(v); sails.push(v);
    for (const e of [1, -1]) { R.rope([sx, yardY, e * half], [x, top - 0.15, 0], { sag: 0.03, r });
      R.rope([sx + 0.06, footY, e * half], [x - 1.6, o.depth + o.bulwark, e * (halfBeam(x - 1.6) - 0.05)], { sag: 0.05, r }); }
    R.rope([L / 2 - 0.4, yTop(1), 0], [x, top - 0.2, 0], { sag: 0.03, r }); R.rope([-L / 2 + 0.6, yTop(0), 0], [x, top - 0.2, 0], { sag: 0.03, r });
  }
  // shrouds: 3 per side, from the rail to the masthead, with ratlines
  const nS = 3;
  for (const side of [1, -1]) { const tops: THREE.Vector3[] = [], bots: THREE.Vector3[] = [];
    for (let k = 0; k < nS; k++) { const xb = x - 0.35 * (k - 0.5), s = sOfX(xb), pb = P(s, 1, side); pb.z += side * 0.25; pb.y -= 0.15;
      const pt = new THREE.Vector3(x, o.depth + H * 0.8, side * R0 * 1.5); R.rope(pb, pt, { sag: 0.01, r }); tops.push(pt); bots.push(pb);
      A.cyl(r * 4, r * 6, mWood, pb.x, pb.y + 0.12, pb.z, [0, 0, 0], 8);   // deadeye
      R.rope(pb, new THREE.Vector3(pb.x, pb.y - 0.35, pb.z - side * 0.04), { sag: 0, r: r * 0.9 }); }
    R.ratlines(bots[0], tops[0], bots[nS - 1], tops[nS - 1], 0.4, r * 0.6); }
  // masthead streamer
  { const f = cloth({ corners: [[0, 0], [2.2, 0.2], [2.2, 0.3], [0, 0.5]], drawing: (c, W, H2) => { c.fillStyle = "#c63a2e"; c.fillRect(0, 0, W, H2); }, belly: 0.12, wind: 1, seg: [16, 4], px: [256, 64] });
    f.position.set(x, top - 0.55, 0); f.rotation.y = 0.5; f.castShadow = false; g.add(f); sails.push(f); }
  // oars: through the topsides, blades in the water, all at the same angle (raised a little: the ship is at rest)
  const mOar = paintedWood({ base: "#d3a262", metres: 1.4, vertical: true, width: 0.35, len: 0, nails: false, grain: 0.4 }), mBronze = paintedMetal("#c08a3e");
  for (const side of [1, -1]) for (let k = 0; k < o.oars; k++) { const ox = -L * 0.3 + (k * L * 0.56) / (o.oars - 1), a = new THREE.Vector3(ox, 1.05, side * (halfBeam(ox) - 0.12)), b = new THREE.Vector3(ox - 0.8, -0.5, side * (halfBeam(ox) + 2.9));
    const d = b.clone().sub(a), len = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize())), m = a.clone().add(b).multiplyScalar(0.5);
    A.at([m.x, m.y, m.z], [e.x, e.y, e.z], 1, () => { A.cyl(0.04, len, mOar, 0, 0, 0, [0, 0, 0], 8); A.box(0.2, 0.75, 0.035, mOar, 0, -len / 2 + 0.3, 0, 0.01); }); }
  // round shields hung along the rail
  const cols = ["#c63a2e", "#e6a52c", "#2f7f96", "#4b8a48"];
  for (const side of [1, -1]) for (let k = 0; k < 8; k++) { const sx = -L * 0.33 + k * 1.25, y = yTop(sOfX(sx)) - 0.12, z = side * (halfBeam(sx) - thick - 0.1);
    A.cyl(0.29, 0.045, mt(cols[(k + (side > 0 ? 0 : 2)) % 4]), sx, y, z, [Math.PI / 2, 0, 0], 28); A.cyl(0.21, 0.06, mt("#f3e6c8"), sx, y, z, [Math.PI / 2, 0, 0], 28); A.ball(0.075, mBronze, sx, y, z - side * 0.03); }
  // sternpost: a tall timber that curls forward over the deck and ends in a carved fan
  { const y0 = yTop(0), pts = [[-L / 2 + 0.1, y0 - 0.9], [-L / 2 - 0.45, y0 + 0.5], [-L / 2 - 0.2, y0 + 1.7], [-L / 2 + 0.75, y0 + 2.35], [-L / 2 + 1.55, y0 + 2.0]].map(([a, b]) => new THREE.Vector3(a, b, 0));
    g.add(msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.16, 10, false), mt("#c63a2e")));
    for (let k = 0; k < 4; k++) A.at([-L / 2 + 0.6 + k * 0.28, y0 + 2.3 - k * 0.05, 0], [0, 0, -0.1 - k * 0.32], 1, () => A.box(0.16, 0.85 - k * 0.1, 0.07, mt("#e6a52c"), 0, 0.4, 0, 0.03)); }
  // painted eye on each bow, lying on the hull, and a bronze ram at the waterline
  for (const side of [1, -1]) { const s0 = sOfX(L / 2 - 2.0), t0 = tOf(s0, 0.95), p = P(s0, t0, side, -0.02), n = P(s0 + 0.01, t0, side).sub(P(s0 - 0.01, t0, side)).cross(P(s0, t0 + 0.02, side).sub(P(s0, t0 - 0.02, side))).normalize(); if (n.z * side < 0) n.negate();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n));
    A.at([p.x, p.y, p.z], [e.x, e.y, e.z], 1, () => { for (const [r0, c, d] of [[0.36, "#2a1a16", 0], [0.32, "#fff6e4", 0.02], [0.19, "#2f7f96", 0.04], [0.09, "#1c1210", 0.06]] as const) A.cyl(r0, 0.05, mt(c), 0, 0, d, [Math.PI / 2, 0, 0], 32); }); }
  A.cyl(0.3, 1.9, mBronze, L / 2 + 0.75, 0.12, 0, [0, 0, -Math.PI / 2], 12, 0.07);
  g.add(R.mesh(ropeMat("#a8845a", { pitch: 0.03, sway: 0.05 })));
  g.add(A.done());
  const anchors: Record<string, THREE.Vector3> = { bow: new THREE.Vector3(L / 2, yTop(1), 0), stern: new THREE.Vector3(-L / 2, yTop(0), 0) };
  const update = (t: number, sun: THREE.Vector3, sunCol: THREE.Color, cam: THREE.Camera) => { sails.forEach((v) => v.update(t, sun, sunCol, cam, 0.35)); };
  return { g, deck: deckNode, o, sails, halfBeam, anchors, update, sides };
};
