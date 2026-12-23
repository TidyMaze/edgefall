---
id: openworld-fps
type: feature-design
status: draft
title: "Open world, first-person view"
parent: openworld
depends-on: [openworld, rules]
---

# Open world, first-person view (#1773)

The Open world of [openworld.md](openworld.md) seen from the hero's eye. Decision #1772, option A.

## 1. The view

- **Entry**: the URL flag `?view=fps`, off by default, read once at the load. It works with any way into the Open world.
  #1778 removes the flag and opens the view to everyone, after an owner has played it.
- **Delta to Abalone**: none. The moves, the steps, the pushes, the troop and the enemies are those of the top view. No engine change.
- **Without the flag**, the top view is unchanged. **On a software renderer** (`body[data-software="on"]`) the flag is ignored.
- **Not now**: aiming a push from the eye, the board fights and the ship in first person, looking up and down, VR, real-time shooting.

## 2. The camera

- **Eye**: at the hero's drawn place, 0.45 above the marble's centre (0.75 above the ground), field of view 60 degrees. It looks along
  the camera's yaw, 7 degrees down.
- **Motion**: the eye follows the hero with the springs of the top view, so a step up a cliff is eased. The hop of a step is not drawn.
  The eye is never lower than 0.3 above the ground under it, so a climb never shows the inside of a column.
- **No punch, no shake**, whatever the settings: they are uncomfortable at eye height.
- **Hidden**: the hero, a troop marble closer than 1.5 units to the eye, the boat of each of them, the particles closer than 3 units.
- **Particles**: the ambient ones are drawn at a third of their size, or they read as hexagons in the sky.
- **Stars**: drawn only when they are brighter than the sky. The top view never shows the sky, here they would be dots darker than it.
- **Sky glow**: not drawn. Its cylinder of radius 18 would cut the ground in a visible band.
- **Zoom**: the wheel, the pinch and the gamepad's triggers do nothing.

## 3. The ground

The top view loads the ground its camera sees. The horizon has no end, so the first-person view uses a fixed reach of **3 chunks**.

- **Fog**: it ends at `0.866 * 32` = 27.7 units, the shortest way to the edge of the ground that is always loaded, and starts at 45 % of that.
  The background has the colour of the fog, so the edge never shows. A biome's own fog does not lengthen it.
- **Budget**: the frame's 750 000 triangles (openworld.md section 17). The spike measured 713 000 to 743 000 at 1280x720, high tier, seed 3.

## 4. The controls

- **Walk**: unchanged. Steps already follow the yaw, so up walks forward, down walks back, left and right lean forward to that side.
- **Look**: Q and E turn by 60 degrees. A drag of the mouse (any button) or of one finger turns freely, and settles on the nearest resting
  angle on release, as the right-button drag of the top view. A drag to the left looks to the right: the world follows the pointer.
- **Tap**: a press that moves less than 8 px walks as in the top view, on release. Past 8 px it is a drag and never walks.

## 5. The danger

Pillar 2: every threat is shown. The top view shows the enemies all round the hero, the eye does not.

- **Edge arrows**: each enemy within 8 cells that is out of the view has an arrow on the screen's edge that points to it (`edgeSpot` of
  `worldpeersview.ts`), the 4 nearest at most, in the danger colour, with its distance in cells.
- **Words**: the goal line says "straight ahead" and "behind you" instead of "straight up" and "straight down".
