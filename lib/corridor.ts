/**
 * Layout of the 3D museum corridor and the walk through it. Shared by the
 * Three.js scene (camera, exhibit placement) and the DOM HUD (depth meter,
 * exhibit counter), so both always agree. Units are metres.
 *
 * The corridor runs down −Z. Exhibits alternate left / right wall; the walk
 * stops in front of each one and turns towards it, then walks on.
 */

/** Most exhibits hung at once. */
export const MAX_EXHIBITS = 12;
export const HALF_WIDTH = 3.6;
export const HEIGHT = 4.4;
export const EYE_HEIGHT = 1.62;
export const HANG_HEIGHT = 1.75;
export const SPACING = 6.6;
const FIRST_Z = -5.5;
const START_Z = 3.2;
/** How far before an exhibit (along the corridor) the walk stops to look at it. */
const VIEW_DISTANCE = 3.3;
/** How far the walk steps away from the wall it is looking at. */
const VIEW_OFFSET = 0.7;

/** 0 → 1, scrubbed by ScrollTrigger and read every frame by the scene. */
export const corridorMotion = { progress: 0 };

/** −1 = left wall, 1 = right wall. */
export const exhibitSide = (i: number) => (i % 2 === 0 ? -1 : 1);
export const exhibitZ = (i: number) => FIRST_Z - i * SPACING;
/** Back wall of the corridor. */
export const endZ = (count: number) => exhibitZ(Math.max(count, 1) - 1) - 9;
export const startZ = START_Z;

type Stop = { x: number; z: number; yaw: number };

/**
 * Portrait screens see a narrow slice of the corridor, so there the walk stops closer to
 * square-on to each picture and looks straight at it, keeping the whole frame in view.
 */
const PORTRAIT_VIEW_DISTANCE = 1.5;

function stop(k: number, count: number, portrait = false): Stop {
  // 0 = entrance, 1..count = in front of each exhibit, count + 1 = end of the hall.
  if (k <= 0) return { x: 0, z: START_Z, yaw: 0 };
  if (k > count) return { x: 0, z: endZ(count) + 5.2, yaw: 0 };
  const i = k - 1;
  const side = exhibitSide(i);
  const x = -side * VIEW_OFFSET;
  const along = portrait ? PORTRAIT_VIEW_DISTANCE : VIEW_DISTANCE;
  // Positive yaw turns the view to the left.
  const yaw = -side * Math.atan2(HALF_WIDTH + VIEW_OFFSET, along) * (portrait ? 1 : 0.86);
  return { x, z: exhibitZ(i) + along, yaw };
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export type WalkPose = Stop & {
  /** Exhibit in view (0-based), or −1 at the entrance. */
  exhibit: number;
  /** Metres walked from the entrance. */
  depth: number;
};

/**
 * Share of the scroll the last stretch (last exhibit → end wall) takes, relative to one
 * exhibit-to-exhibit stretch. Short, and with no linger at the end: the walk arrives at the
 * end wall exactly as the pin releases, so no dead scroll follows the last picture.
 */
export const END_WEIGHT = 0.55;

/** Scroll-length of the whole walk, in "stretches" (see Corridor's timeline). */
export const walkLength = (count: number) => count + END_WEIGHT;

/** Where the visitor stands for a given scroll progress. */
export function walkPose(progress: number, count: number, portrait = false): WalkPose {
  const u = clamp01(progress) * walkLength(count);
  let k: number;
  let t: number;
  if (u < count) {
    k = Math.floor(u);
    // Linger at each stop, then walk to the next one.
    t = smooth(clamp01((u - k - 0.18) / 0.64));
  } else {
    k = count;
    t = smooth(clamp01((u - count) / END_WEIGHT));
  }
  const a = stop(k, count, portrait);
  const b = stop(k + 1, count, portrait);
  const z = a.z + (b.z - a.z) * t;
  const nearest = Math.min(Math.round(u), count);
  return {
    x: a.x + (b.x - a.x) * t,
    z,
    yaw: a.yaw + (b.yaw - a.yaw) * t,
    exhibit: nearest >= 1 ? nearest - 1 : -1,
    depth: START_Z - z,
  };
}
