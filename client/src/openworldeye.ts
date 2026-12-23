// The first-person view of the Open world (docs/specs/openworld-fps.md), behind ?view=fps: the flag, the eye's pose and the fog.
import * as THREE from 'three/webgpu';
import { CHUNK } from './openworld';

export const fpsAsked = (search: string): boolean => new URLSearchParams(search).get('view') === 'fps';

/** The chunks loaded on each side of the hero: the horizon has no end, so the reach is fixed. */
export const EYE_REACH = 3;
/** A troop marble and a particle closer than these to the eye are not drawn: they would fill the screen. */
export const EYE_HIDES = { troop: 1.5, mote: 3 };

const ABOVE = 0.45; // above the marble's centre
const CLEARANCE = 0.3; // above the ground under the eye, so a climb never shows the inside of a column
const FOV = 60;
const PITCH = (7 * Math.PI) / 180;
const NEAR = 0.05;
/** The shortest way to the edge of the ground that is always loaded. */
const SIGHT = 0.866 * (EYE_REACH - 1) * CHUNK;
const FOG_START = 0.45;

/** The fog from the eye: it ends before the loaded edge, so a biome's `scale` shortens it but never lengthens it. */
export function eyeFog(scale: number): { near: number; far: number } {
  const far = SIGHT * Math.min(1, scale);
  return { near: FOG_START * far, far };
}

/** Puts the camera at the eye: over `focus` (the marble's centre), never under `ground`, looking along `yaw`. */
export function poseEye(camera: THREE.PerspectiveCamera, focus: THREE.Vector3, ground: number, yaw: number): void {
  const { x, z } = focus;
  const y = Math.max(focus.y + ABOVE, ground + CLEARANCE);
  camera.position.set(x, y, z);
  camera.up.set(0, 1, 0);
  camera.lookAt(x - Math.sin(yaw) * Math.cos(PITCH), y - Math.sin(PITCH), z - Math.cos(yaw) * Math.cos(PITCH));
  camera.fov = FOV;
  camera.near = NEAR;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
