"use client";

import { useSyncExternalStore } from "react";

let cached: boolean | null = null;

/** True when the browser can create a WebGL context (cached after the first check). */
function detectWebGL() {
  if (cached !== null) return cached;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    cached = !!gl;
    // Release the probe context right away so it doesn't count against the browser's limit.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}

const subscribe = () => () => {};

/**
 * null while unknown (server render / hydration), then true or false.
 * false when WebGL is unavailable (GPU disabled, old device, blocked by the browser).
 */
export function useWebGL(): boolean | null {
  return useSyncExternalStore<boolean | null>(subscribe, detectWebGL, () => null);
}
