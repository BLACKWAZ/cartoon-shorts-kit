// Caesar and the pirates · CHECKS WITHOUT RENDERING: hands on the note, planted feet, and air between bodies and props.
//   npx esbuild shorts/caesar_pirates/checks.ts --bundle --platform=node --outfile=out/caesar_checks.cjs --log-level=error && node out/caesar_checks.cjs
// The opening framing is a test shot, so the camera path is not checked yet.
import * as THREE from "three";
import { checkContacts, capsuleAir, type P3, type Surface } from "../../checkers/contacts";
import { solvePose, DIM, type Pose3, type V3 } from "../../kit/character/skeleton";
import { shipCam, FRAMES, D_SCALE, MAST_AT, MAST_R, NOTE, CHEST_AT, AMPHORAE } from "./layout";
import { POSES, HAND_R } from "./acting";

const m = (p: V3 | THREE.Vector3): P3 => (Array.isArray(p) ? [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE] : [p.x * D_SCALE, p.y * D_SCALE, p.z * D_SCALE]);
const joints = (pose: Pose3, F: number) => { const c = shipCam(F).pos.map((v) => v / D_SCALE); return solvePose(pose, new THREE.Vector3(c[0] - pose.hips[0], c[1] - pose.hips[1] - 1.5, c[2] - pose.hips[2]).normalize()); };
type Cap = { x: number; z: number; y0: number; y1: number; r: number };
const body = (pose: Pose3, w = 1): Cap[] => { const x = pose.hips[0] * D_SCALE, z = pose.hips[2] * D_SCALE, y = pose.hips[1], hr = DIM.headR + DIM.inkHead;
  return [{ x, z, y0: y * D_SCALE, y1: (y + 1.3) * D_SCALE, r: DIM.rmax * w * D_SCALE }, { x, z, y0: (y + 1.5) * D_SCALE, y1: (y + 2.2 - hr) * D_SCALE, r: hr * D_SCALE }]; };
const air = (A: Cap[], B: Cap[]) => { let w = Infinity; for (const a of A) for (const b of B) w = Math.min(w, capsuleAir(a, b)); return w; };
const post = (at: [number, number], r: number, h: number): Cap[] => [{ x: at[0], z: at[1], y0: 0, y1: h, r }];
const by = (id: string) => POSES.find((p) => p.id === id)!;
const things: [string, Cap[]][] = [["mast", post(MAST_AT, MAST_R, 8)], ["chest", post(CHEST_AT, 0.37, 0.35)], ...AMPHORAE.map((a, i) => [`amphora ${i + 1}`, post(a, 0.2, 0.95)] as [string, Cap[]])];
/** the note as a rectangle: distance from a point to the nearest place on its printed face */
const paper: Surface = (p) => Math.hypot(p[0] - (NOTE.at[0] + 0.004), Math.max(0, Math.abs(p[1] - NOTE.at[1]) - NOTE.h / 2), Math.max(0, Math.abs(p[2] - NOTE.at[2]) - NOTE.w / 2));

const ANKLE = 0.034 * D_SCALE, clear: { name: string; air: (F: number) => number; minAir?: number }[] = [];
POSES.forEach((a, i) => { things.forEach(([n, c]) => clear.push({ name: `${a.id} ↔ ${n}`, air: (F) => air(body(a.pose(F), a.style.width), c) }));
  POSES.slice(i + 1).forEach((b) => clear.push({ name: `${a.id} ↔ ${b.id}`, air: (F) => air(body(a.pose(F), a.style.width), body(b.pose(F), b.style.width)), minAir: 0.05 })); });
const con = checkContacts({ frames: FRAMES,
  touches: ([["prisoner", "handL"], ["captain", "handR"]] as const).map(([id, h]) => ({ name: `${id} ${h} on the note`, point: (F: number) => m(joints(by(id).pose(F), F)[h]), radius: HAND_R, surface: paper })),
  feet: POSES.map((p, i) => ({ name: `${p.id} standing foot`, foot: (F: number) => { const q = p.pose(F); return m(q.footR.toe ? q.footL.p : q.footR.p); }, ground: ANKLE })),
  clear });
console.log(con.lines.join("\n") + `\nRESULT: ${con.pass ? "PASS" : "FAIL"}`);
process.exit(con.pass ? 0 : 1);
