// Caesar and the pirates · THE ACTING: poses as pure functions of the frame, in D, in the deck group's space.
import { local, DIM, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { PRISONER, CAPTAIN, CREW } from "./cast";
import { PRISONER_AT, CAPTAIN_AT, CREW_AT, NOTE, shipCam, m2D, D_SCALE } from "./layout";

export const HAND_R = DIM.hand * D_SCALE;
const D2 = (p: [number, number]): [number, number] => [m2D(p[0]), m2D(p[1])];
const D3 = (p: V3): V3 => [m2D(p[0]), m2D(p[1]), m2D(p[2])];
const CAM = shipCam(0).pos.map(m2D) as V3;
const toCam = (p: [number, number]) => Math.atan2(CAM[0] - p[0], CAM[2] - p[1]);
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);

type Stance = { at: [number, number]; turn: number; weight?: 1 | -1; lean?: [number, number]; head?: Pose3["head"]; handR: V3; handL: V3; handRAt?: V3; handLAt?: V3; face: Face };
const FREE_TOE = 0.45, FREE_TOE_LIFT = DIM.foot * Math.sin(FREE_TOE);
function stance(o: Stance): Pose3 {
  const g = o.turn, w = o.weight ?? 1, c = local([o.at[0], 1.21, o.at[1]], g, 0.1 * w, 0, 0), floor: V3 = [o.at[0], 0.034, o.at[1]];
  const support = { p: local(floor, g, 0.3 * w, 0, 0), heading: g - 0.6 * w }, free = { p: local(floor, g, -0.42 * w, FREE_TOE_LIFT, 0.22), heading: g + 0.55 * w, toe: FREE_TOE };
  const kneeA = dl(g, 0.9 * w, 0, 0.45), kneeB = dl(g, -0.25 * w, 0, 1);
  return { hips: c, turn: g, lean: o.lean, head: { ...o.head, turn: g + (o.head?.turn ?? 0) },   // the kit reads head.turn as an absolute heading; stances give it relative to the body
    footR: w > 0 ? support : free, footL: w > 0 ? free : support, kneePoleR: w > 0 ? kneeA : kneeB, kneePoleL: w > 0 ? kneeB : kneeA,
    handR: o.handRAt ?? local(c, g, ...o.handR), handL: o.handLAt ?? local(c, g, ...o.handL), elbowPoleR: dl(g, 1, -0.5, -0.2), elbowPoleL: dl(g, -1, -0.5, -0.2), face: o.face };
}

const [nx, ny, nz] = NOTE.at;
/** the prisoner's tied hands pinch the note's near edge; the captain holds the other edge. Hand balls sit in front of the paper. */
const PAPER = 0.008, FRONT = nx + PAPER + HAND_R;
export const PRISONER_HAND_L: V3 = [FRONT, ny - 0.25, nz + NOTE.w / 2 - 0.03], PRISONER_HAND_R: V3 = [FRONT, ny - 0.21, nz + NOTE.w / 2 + 0.06];
export const CAPTAIN_HAND: V3 = [FRONT, ny - 0.1, nz - NOTE.w / 2 + 0.02];
/** where the wrist rope sits: around both hands */
export const TIE_AT: V3 = [(PRISONER_HAND_L[0] + PRISONER_HAND_R[0]) / 2, (PRISONER_HAND_L[1] + PRISONER_HAND_R[1]) / 2, (PRISONER_HAND_L[2] + PRISONER_HAND_R[2]) / 2];

const P = D2(PRISONER_AT), C = D2(CAPTAIN_AT);
export const prisonerPose = (f: number): Pose3 => stance({ at: P, turn: toCam(P) - 0.12, weight: 1, lean: [-0.1, 0.03],
  head: { turn: 0.12, tilt: 0.1, dy: 0.02 * Math.sin(f * 0.6) }, handR: [0.3, 0.6, 0.6], handL: [-0.3, 0.6, 0.6], handRAt: D3(PRISONER_HAND_R), handLAt: D3(PRISONER_HAND_L), face: PRISONER.face });
export const captainPose = (_f: number): Pose3 => stance({ at: C, turn: toCam(C) + 0.18, weight: -1, lean: [-0.08, -0.06],
  head: { turn: -0.25, tilt: -0.08 }, handR: [0.3, 0.6, 0.6], handL: [-0.6, 0.42, 0.05], handRAt: D3(CAPTAIN_HAND), face: CAPTAIN.face });
const crewPose = (i: number) => (f: number): Pose3 => { const at = D2(CREW_AT[i]), g = toCam(at) + [0.2, -0.1, -0.25][i];
  return stance({ at, turn: g, weight: i % 2 ? -1 : 1, lean: [0.04, 0], head: { turn: [0.3, 0, -0.3][i], tilt: [0.06, -0.05, 0.05][i], dy: 0.01 * Math.sin(f * 0.1 + i) },
    handR: [[0.5, 0.95, 0.3], [0.52, 0.35, 0.12], [0.55, 0.3, 0.1]][i] as V3, handL: [[-0.55, 0.3, 0.1], [-0.52, 0.35, 0.12], [-0.45, 1.0, 0.3]][i] as V3, face: CREW[i].face }); };

export const POSES = [{ id: "prisoner", pose: prisonerPose, style: PRISONER.style }, { id: "captain", pose: captainPose, style: CAPTAIN.style },
  ...CREW.map((c, i) => ({ id: c.id, pose: crewPose(i), style: c.style }))];
