// Caesar and the pirates · LAYOUT: where things are, as plain numbers and pure functions (no three.js, no browser).
// The scene and checks.ts read the SAME numbers. Metres on the deck: x = towards the bow, y = up from the planks, z = to starboard.
// Looking aft (towards -x), the right of the picture is -z.
export const FPS = 30, FRAMES = 90, WIDTH = 1080, HEIGHT = 1920;
export const D_SCALE = 0.5;
export const m2D = (m: number) => m / D_SCALE;

export const MAST_AT: [number, number] = [-1.6, 0], MAST_R = 0.17;
/** the prisoner in the middle of the picture, the captain on his left hand, the crew behind them; the green one minds the stern (out of this framing) */
export const PRISONER_AT: [number, number] = [1.7, 0.28], CAPTAIN_AT: [number, number] = [1.68, -0.7];
export const CREW_AT: [number, number][] = [[0.15, 0.98], [-6.3, 0.35], [0.3, -1.5]];
/** the ransom note, facing the bow: centre and size */
export const NOTE = { at: [2.06, 1.2, -0.21] as [number, number, number], w: 0.46, h: 0.56 };
export const CHAIR_AT: [number, number] = [-3.4, -0.95];
export const CHEST_AT: [number, number] = [2.3, -0.98];
export const AMPHORAE: [number, number][] = [[0.95, 1.5], [0.6, 1.62], [1.3, 1.42]];

export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
/** opening framing: looking aft from the bow, with a slow push towards the prisoner */
export const shipCam = (F: number): Shot => {
  const k = Math.min(1, Math.max(0, F / (FRAMES - 1)));
  return { pos: [5.25 - 0.4 * k, 1.5, 0.35], target: [0.9, 1.3, -0.17], fov: 59, roll: 0 };
};
/** the whole galley from outside, off the starboard bow: only to judge the set */
export const wideCam = (): Shot => ({ pos: [21, 4.6, 15], target: [1.2, 3.0, 0], fov: 56, roll: 0 });
