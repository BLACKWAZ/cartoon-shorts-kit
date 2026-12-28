// Caesar and the pirates · THE WORLD: sea + lights + the galley with its deck props + an island + ink lines. Metres.
//   const W = mountWorld(scene, gl);   await W.load();            (inside delayRender: skies and textures)
//   every frame:  W.float(F);  …place the camera on the ship…;  const e = W.update(F, cam, { a: "afternoon" });  W.siteLight(W.chars, e);
// W.chars is a group at the deck, scaled to D_SCALE: the characters (in D) go there and pitch and roll with the ship.
import * as THREE from "three";
import { staticFile } from "remotion";
import { Sea } from "../../kit/sea";
import { inkOutline, INK } from "../../kit/ink";
import { texBase, texturesReady } from "../../kit/materials";
import { Ropes, ropeMat, ropeTime } from "../../kit/rope";
import { applySiteLight } from "../../kit/character/paint";
import { mountLights, skyUrls, type Hour, type Lights } from "./lights";
import { buildShip, GALLEY } from "./galley";
import { amphora, silverChest, captainChair, ransomNote, island } from "./props";
import { AMPHORAE, CHEST_AT, CHAIR_AT, NOTE, MAST_AT, D_SCALE } from "./layout";
import { TIE_AT } from "./acting";

export type HourMix = { a: Hour; b?: Hour; k?: number };
export type World = ReturnType<typeof mountWorld>;

export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  texBase(staticFile("tex/"));
  gl.toneMapping = THREE.NeutralToneMapping;   // Neutral: painted colours come out as painted (ACES dulls and greys them)
  gl.toneMappingExposure = 1.0; gl.localClippingEnabled = true;
  const root = new THREE.Group(), L: Lights = mountLights(scene, gl), sea = new Sea(root);
  const ship = buildShip(GALLEY); root.add(ship.g); ship.sides.forEach((m) => { m.castShadow = false; });   // a grazing sun would cover the whole deck in the hull's shadow

  // deck props (local to the deck: y = 0 is the planking). 3-5 props with character in the foreground of every frame.
  const C = ship.deck;
  const put = (o: THREE.Object3D, x: number, z: number, ry = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; C.add(o); return o; };
  AMPHORAE.forEach(([x, z], i) => put(amphora(["#d0713f", "#b85a34", "#dd8a4c"][i], [1, 0.9, 0.82][i]), x, z, i * 1.1));
  const chest = put(silverChest(), CHEST_AT[0], CHEST_AT[1], -0.5); put(captainChair(), CHAIR_AT[0], CHAIR_AT[1], 0.12);
  const note = ransomNote(); note.position.set(...NOTE.at); C.add(note);
  const R = new Ropes(); R.coil([2.5, 0, 0.95], 0.34, 6, 0.02); R.coil([-0.9, 0, 1.2], 0.36, 6, 0.018);
  R.rope([TIE_AT[0], TIE_AT[1] - 0.05, TIE_AT[2]], [2.4, 0.03, 0.7], { sag: 0.12, r: 0.013 });   // the loose end of the wrist rope
  R.rope([MAST_AT[0] + 0.2, 1.3, 0], [MAST_AT[0] + 0.2, 0.05, 0.25], { sag: 0.05, r: 0.018 });
  const ropeM = ropeMat("#c9a46a"); C.add(R.mesh(ropeM));
  for (const k of [-0.7, 0.7]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 28), new THREE.MeshStandardMaterial({ color: "#d8b274", roughness: 0.9 })); t.scale.set(1.25, 0.75, 1); t.rotation.x = Math.PI / 2; t.rotation.z = Math.PI / 2; t.position.set(TIE_AT[0], TIE_AT[1] - 0.025 + k * 0.02, TIE_AT[2]); t.castShadow = true; C.add(t); }
  const isle = island(); isle.position.set(-125, 0, -33); root.add(isle);
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });
  // ink line on the set: thick up close, thin far away (kit/ink.ts)
  inkOutline(ship.g, { width: 0.02, min: 3.2, max: 7 });
  inkOutline(isle, { width: 0.12, min: 0.8, max: 1.6 });
  scene.add(root);
  // the characters' group: hangs from the deck, 1 unit = 1 D
  const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); C.add(chars);

  /** foam capsule along the hull, in world x/z (the sea draws churned water there) */
  const hullFoam = () => { const a = new THREE.Vector3(-GALLEY.length / 2, 0, 0).applyMatrix4(ship.g.matrixWorld), b = new THREE.Vector3((GALLEY.length / 2) * 0.92, 0, 0).applyMatrix4(ship.g.matrixWorld);
    return { a: [a.x, a.z] as [number, number], b: [b.x, b.z] as [number, number], r: GALLEY.beam * 0.42 }; };
  const nightOf = (h: HourMix) => (h.a === "night" ? 1 - (h.k ?? 0) : 0) + (h.b === "night" ? (h.k ?? 0) : 0);

  return { root, L, sea, ship, chars, chest,
    load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); },
    /** 1) the ship rides the waves at frame F (call it BEFORE placing a camera that is mounted on the ship) */
    float: (F: number) => {
      const t = 3 + F / 30, f = sea.floatHull(0, 0, 0, GALLEY.length, GALLEY.beam, t);
      ship.g.position.set(0, f.y - 0.05, 0); ship.g.rotation.set(f.rx, 0, f.rz, "YXZ"); root.updateMatrixWorld(true);
    },
    /** 2) everything that depends on the camera and the light: shadow frame, sea, sails, ink colour. Returns the light mix (e.character for the characters) */
    update: (F: number, cam: THREE.PerspectiveCamera, h: HourMix) => {
      const t = 3 + F / 30, e = L.blend(h.a, h.b ?? h.a, h.k ?? 0), kN = nightOf(h);
      L.light.fit(cam, 26, 14); scene.userData.camera = cam;
      sea.foam = [hullFoam()];
      sea.update(t, cam, { ...e.sea, sun: e.sun, sunCol: e.sunCol });
      ship.update(t, e.sun, e.sunCol, cam); ropeTime.value = t;
      INK.color.set("#24120a").lerp(new THREE.Color("#070b1e"), kN);
      return { ...e, night: kN };
    },
    /** site light on a group of characters (scaled by D_SCALE): colour of the lit and shaded sides */
    siteLight: (group: THREE.Object3D, e: { character: { color: string; ambient: string } }) => { applySiteLight(group, { color: e.character.color, ambient: e.character.ambient, lamps: [] }); },
  };
};
