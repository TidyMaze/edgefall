import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { eyeFog, fpsAsked, poseEye } from './openworldeye';

describe('the eye of the Open world (docs/specs/openworld-fps.md)', () => {
  it('is asked by ?view=fps only', () => {
    expect(fpsAsked('?openworld=3&view=fps')).toBe(true);
    expect(fpsAsked('?view=top')).toBe(false);
    expect(fpsAsked('')).toBe(false);
  });

  it('stands 0.45 above the marble centre and looks along the yaw, 7 degrees down', () => {
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 80);
    poseEye(camera, new THREE.Vector3(2, 1, 3), 0, Math.PI / 2);
    expect(camera.position.toArray()).toEqual([2, 1.45, 3]);
    expect(camera.fov).toBe(60);
    expect(camera.near).toBe(0.05);
    const look = camera.getWorldDirection(new THREE.Vector3());
    const pitch = (7 * Math.PI) / 180;
    expect(look.x).toBeCloseTo(-Math.cos(pitch));
    expect(look.y).toBeCloseTo(-Math.sin(pitch));
    expect(look.z).toBeCloseTo(0);
  });

  it('is never lower than 0.3 above the ground under it', () => {
    const camera = new THREE.PerspectiveCamera();
    poseEye(camera, new THREE.Vector3(0, 1, 0), 3, 0);
    expect(camera.position.y).toBeCloseTo(3.3);
  });

  it('ends the fog at 0.866 * 32 and starts it at 45 %, a biome only shortens it', () => {
    expect(eyeFog(1).far).toBeCloseTo(27.712);
    expect(eyeFog(1).near).toBeCloseTo(0.45 * 27.712);
    expect(eyeFog(0.6).far).toBeCloseTo(0.6 * 27.712);
    expect(eyeFog(2).far).toBeCloseTo(27.712);
  });
});
