// Caesar and the pirates · THE SET: the galley deck with the opening framing. No captions yet: they come with the voice.
// Order inside every frame: the ship floats → the camera rides on it → light, sea and sails with that camera → the characters.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { mountWorld } from "./world";
import { POSES } from "./acting";
import { shipCam, wideCam, WIDTH, HEIGHT } from "./layout";
import type { Hour } from "./lights";

export type CaesarPiratesProps = { hour?: Hour; skeleton?: boolean; wide?: boolean };

const Inner: React.FC<{ hour: Hour; skeleton: boolean; wide: boolean }> = ({ hour, skeleton, wide }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountWorld(scene, gl), [scene, gl]);
  // hold the render until the skies (HDRI) and the textures are loaded
  const [handle] = useState(() => delayRender("skies and textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  // 1) the ship rides the waves; 2) the camera is placed in deck space, so it bobs with the ship (the horizon stays level: world up + a small roll)
  W.float(F);
  const s = wide ? wideCam() : shipCam(F), M = W.ship.deck.matrixWorld;
  const cp = new THREE.Vector3(...s.pos).applyMatrix4(M), tp = new THREE.Vector3(...s.target).applyMatrix4(M);
  const fwd = tp.clone().sub(cp).normalize(), up = new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll));
  cam.position.copy(cp); cam.up.copy(up); cam.lookAt(tp); cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // 3) light, sea, sails and lanterns with this camera
  const e = W.update(F, cam, { a: hour });

  // 4) the characters: camera and key light expressed in the group's space (D), then one build per frame (pure function of the frame)
  const camD = W.chars.worldToLocal(cam.position.clone()), qInv = W.chars.getWorldQuaternion(new THREE.Quaternion()).invert();
  const keyD = new THREE.Vector3(...e.character.key.dir).applyQuaternion(qInv);
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z], shadow: e.character.shadow, shadowStrength: e.character.shadowStrength, shadowLength: e.character.shadowLength };
  useLayoutEffect(() => {
    const gs = POSES.map((c) => { const g = buildCharacter(c.pose(F), c.style, env); if (skeleton) addSkeletonOverlay(g); return g; });
    gs.forEach((g) => W.chars.add(g));
    W.siteLight(W.chars, e);   // the site light tints the characters: lit side the colour of the sun, shaded side blue, lanterns at night
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const CaesarPirates: React.FC<CaesarPiratesProps> = ({ hour = "afternoon", skeleton, wide = false }) => (
  <AbsoluteFill style={{ backgroundColor: "#cfe3f2" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 50, near: 0.05, far: 2500 }}>
      <Inner hour={hour} skeleton={skeleton ?? skeletonDebugDefault()} wide={wide} />
    </ThreeCanvas>
    {/* a soft dark vignette pulls the eye to the centre */}
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(40,20,10,0.28) 100%)", pointerEvents: "none" }} />
  </AbsoluteFill>
);
