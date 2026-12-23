import './test/openworldwasm';
import * as THREE from 'three/webgpu';
import { afterEach, describe, expect, it } from 'vitest';
import { axialTo3D, type Axial } from './board';
import { setNeonWorldOn } from './neonlook';
import { cellAtPoint, CHUNK, OFF_WORLD, World } from './openworld';
import { GLIDE_MS } from './openworldglide';
import { GROUND, MARBLE, OpenWorldView, topOf } from './openworldview';

// Sand everywhere (code 1), each cell at level 2 but those of `levels`; off the world past 100 chunks.
const world = (levels: Record<string, number> = {}, terrain = 1): World =>
  new World((cx, cy) => {
    const out = new Uint8Array(CHUNK * CHUNK * 3);
    for (let i = 0; i < CHUNK * CHUNK; i++) out.set([levels[`${cx * CHUNK + (i % CHUNK)},${cy * CHUNK + Math.floor(i / CHUNK)}`] ?? 2, Math.abs(cx) > 100 ? OFF_WORLD : terrain, 0], i * 3);
    return out;
  });
const top = (w: World, [q, r]: Axial): number => topOf(GROUND[w.tile(q, r)!.terrain], w.tile(q, r)!.height, q, r);
const make = (w = world(), eyed = true): OpenWorldView => {
  const view = new OpenWorldView(w, undefined, undefined, eyed);
  view.resize(1280, 720);
  view.show([0, 0]);
  return view;
};
const mesh = (view: OpenWorldView, name: string) => view.scene.getObjectByName(name) as THREE.InstancedMesh;
const scaleOf = (view: OpenWorldView, i: number): number => {
  const m = new THREE.Matrix4();
  mesh(view, 'troop').getMatrixAt(i, m);
  return new THREE.Vector3().setFromMatrixScale(m).x;
};
const eye = (view: OpenWorldView) => new THREE.Vector3().fromArray(view.probe().eye);

afterEach(() => setNeonWorldOn(false));

describe('the Open world from the eye (docs/specs/openworld-fps.md)', () => {
  it('draws from the hero place, the hero hidden, with a reach of 3 chunks and the fog inside it', () => {
    const w = world();
    const view = make(w);
    expect(eye(view).toArray()).toEqual([0, expect.closeTo(top(w, [0, 0]) + MARBLE + 0.45), 0]);
    expect(view.scene.getObjectByName('hero')!.visible).toBe(false);
    expect(view.reach).toBe(3);
    const fog = view.scene.fog as THREE.Fog;
    expect(fog.far).toBeCloseTo(27.712);
    expect(fog.near).toBeCloseTo(0.45 * 27.712);
    expect(view.camera.far).toBeGreaterThan(fog.far);
  });

  it('leaves the top view as it was without the flag', () => {
    const view = make(world(), false);
    expect(view.scene.getObjectByName('hero')!.visible).toBe(true);
    expect(eye(view).y).toBeGreaterThan(10);
  });

  it('does not zoom, punch nor shake', () => {
    const view = make();
    const before = view.probe();
    view.zoomBy(3);
    view.follow(0, true);
    view.punch(1000);
    view.shake(1000);
    expect(view.offsets(1010)).toBe(false);
    expect(view.probe()).toEqual(before);
  });

  it('draws the hop of no step and never goes under the ground of a climb', () => {
    const w = world({ '1,0': 5 });
    const view = make(w);
    const low = eye(view).y;
    view.show([1, 0], [], { now: 0, span: GLIDE_MS });
    for (let t = 16; t <= 1000; t += 16) {
      view.tick(t);
      view.follow(0.016, false);
      const at = eye(view);
      const under = Math.abs(at.x - axialTo3D(1, 0).x) < Math.abs(at.x) ? ([1, 0] as Axial) : ([0, 0] as Axial);
      expect(at.y).toBeGreaterThanOrEqual(top(w, under) + 0.3 - 1e-9);
      expect(at.y).toBeGreaterThanOrEqual(low - 1e-9);
      expect(at.y).toBeLessThanOrEqual(top(w, [1, 0]) + MARBLE + 0.45 + 1e-9); // no hop above the landing
    }
    expect(eye(view).y).toBeCloseTo(top(w, [1, 0]) + MARBLE + 0.45);
  });

  it('stands on its marble alone where no cell lies under the eye, past the edge of the world', () => {
    const w = world();
    const view = make(w);
    const low = eye(view).y;
    view.focusPoint.set(1e4, view.focusPoint.y, 0);
    view.resize(1280, 720);
    expect(eye(view).y).toBeCloseTo(low);
    // nor does the height the eye climbs to: the springs cannot be put there from outside
    expect((view as unknown as { eyeHeight: (x: number, z: number) => number }).eyeHeight(1e4, 0)).toBeCloseTo(top(w, [0, 0]) + MARBLE);
  });

  it('keeps the focus on the hero on a narrow screen, no lean toward the goal', () => {
    const view = make();
    view.resize(390, 844);
    view.setGoal([6, 0]);
    view.follow(0, true);
    expect(view.focusPoint.x).toBeCloseTo(0);
    expect(view.focusPoint.z).toBeCloseTo(0);
  });

  it('hides a troop marble closer than 1.5 to the eye, and shows it again once the camera alone moved away', () => {
    const view = new OpenWorldView(world(), undefined, undefined, true);
    view.resize(1280, 720);
    const troop: Axial[] = [[-2, 0], [-4, 0]];
    view.show([0, 0], troop);
    expect(scaleOf(view, 0)).toBeGreaterThan(0.9);
    view.show([-1, 0], troop, { now: 0, span: GLIDE_MS }); // the hero rolls up to the first marble: the marbles stand
    view.tick(1000);
    view.follow(0, true);
    expect(scaleOf(view, 0)).toBe(0); // 1.15 away
    expect(scaleOf(view, 1)).toBeGreaterThan(0.9);
    view.show([1, 0], troop, { now: 1100, span: GLIDE_MS });
    view.tick(2000);
    expect(scaleOf(view, 0)).toBe(0); // the marbles are not written again, the eye has not moved yet
    view.follow(0, true); // only the camera moves now
    expect(scaleOf(view, 0)).toBeGreaterThan(0.9);
  });

  it('draws no boat for the hero, nor for a troop marble hidden by the eye', () => {
    const view = new OpenWorldView(world({}, 0), undefined, undefined, true);
    view.resize(1280, 720);
    const troop: Axial[] = [[-2, 0], [-4, 0]];
    view.show([0, 0], troop);
    expect(mesh(view, 'boats').count).toBe(2);
    view.show([-1, 0], troop, { now: 0, span: GLIDE_MS });
    view.tick(1000);
    view.follow(0, true);
    expect(mesh(view, 'boats').count).toBe(1);
  });

  it('eases down a cliff of 3 levels, never a jump from one frame to the next', () => {
    const w = world({ '0,0': 5 });
    const view = make(w);
    let last = eye(view).y;
    view.show([1, 0], [], { now: 0, span: GLIDE_MS });
    for (let t = 1000 / 60; t <= 2000; t += 1000 / 60) {
      view.tick(t);
      view.follow(1 / 60, false);
      const { x, y, z } = eye(view);
      expect(Math.abs(y - last)).toBeLessThanOrEqual(0.3);
      expect(y).toBeGreaterThanOrEqual(top(w, cellAtPoint(x, z)) + 0.3 - 1e-9);
      last = y;
    }
    expect(last).toBeCloseTo(top(w, [1, 0]) + MARBLE + 0.45);
  });

  it('draws the ambient particles at a third of their size', () => {
    const largest = (view: OpenWorldView): number => {
      view.sparkle(1000, false);
      const m = new THREE.Matrix4();
      return Math.max(...Array.from({ length: view.sparkCount }, (_, i) => (mesh(view, 'particles').getMatrixAt(i, m), m.getMaxScaleOnAxis())));
    };
    const near = largest(make());
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(largest(make(world(), false)) / 2);
  });

  it('leaves the sky glow out: its cylinder would cut the ground in a band', () => {
    setNeonWorldOn(true);
    expect(make(world(), false).scene.getObjectByName('sky-glow')).toBeDefined();
    expect(make().scene.getObjectByName('sky-glow')).toBeUndefined();
  });

  it('draws no particle closer than 3 units', () => {
    const near = make();
    const far = make(world(), false);
    for (const view of [near, far]) view.puff(0);
    far.sparkle(10, false, true);
    near.sparkle(10, false, true);
    expect(far.sparkCount).toBeGreaterThan(0);
    expect(near.sparkCount).toBe(0);
  });

  it('draws the stars only when their colour is not black', () => {
    setNeonWorldOn(true);
    const view = make();
    const stars = () => view.scene.children.find((o) => (o as THREE.Mesh).renderOrder === -1000)!;
    view.setTime(0, false);
    expect(stars().visible).toBe(false);
    view.setTime(345_000, true); // half way from day to dusk: lit, and still darker than the sky
    const colour = ((stars() as THREE.Mesh).material as THREE.MeshBasicMaterial).color;
    expect(colour.r).toBeGreaterThan(0);
    expect(stars().visible).toBe(false);
    view.setTime(8 * 60_000, false);
    expect(stars().visible).toBe(true);
  });
});
