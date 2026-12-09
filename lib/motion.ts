/**
 * Per-frame values shared between the DOM (GSAP ScrollTrigger, pointer events)
 * and the Three.js render loops. They are plain mutable objects rather than
 * React/Zustand state, so updating them 60 times a second never re-renders.
 * useFrame callbacks read them directly.
 */

/** Pointer position in -1..1 (updated by SmoothScroll). */
export const pointer = { x: 0, y: 0 };

export const heroMotion = {
  /** 0 → 1 progress of the pinned DSLR hero (scrubbed by GSAP). */
  progress: 0,
  /** 0 → 1 intro after the loader: the camera is lit up out of the dark. */
  intro: 0,
};
