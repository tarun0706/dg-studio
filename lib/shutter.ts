/**
 * A camera shutter "ka-chik", synthesised with the Web Audio API (no audio file
 * to download): a filtered noise snap with a soft body thump as the mirror flips
 * up, and a slightly lower snap as the curtain closes. Visitors can mute it; the
 * choice is remembered in localStorage.
 */

const KEY = "dg-sound";
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let lastAt = 0;

export function soundOn(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode: keep it for this page only */
  }
  listeners.forEach((l) => l());
}

export function subscribeSound(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.32;
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

function snap(c: AudioContext, t: number, freq: number, gain: number, decay: number) {
  const src = c.createBufferSource();
  src.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq;
  bp.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(bp).connect(g).connect(master!);
  src.start(t);
  src.stop(t + decay + 0.01);
}

function thump(c: AudioContext, t: number) {
  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(170, t);
  o.frequency.exponentialRampToValueAtTime(60, t + 0.05);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + 0.07);
}

/** Play one shutter release (call from a user gesture). */
export function playShutter(force = false) {
  if (!force && !soundOn()) return;
  const now = performance.now();
  if (now - lastAt < 70) return; // one release per click, even with nested handlers
  lastAt = now;
  const c = audio();
  if (!c) return;
  if (c.state === "suspended") void c.resume().catch(() => {});
  const t = c.currentTime + 0.005;
  snap(c, t, 3400, 0.9, 0.035); // mirror up
  thump(c, t);
  snap(c, t + 0.075, 2300, 0.6, 0.05); // curtain closes
}

/* ------------------------------------------------------------------ */
/* Loader sounds: a manual focus ring turning, the AF confirm beep     */
/* ------------------------------------------------------------------ */

/**
 * Wake the audio engine without a click. Browsers only allow this on some visits (for example
 * desktop Chrome on a site the visitor already uses); otherwise it stays asleep until the first
 * tap or key press, which the loader listens for. Returns whether sound can play right now.
 */
export function wakeAudio(): boolean {
  if (typeof window === "undefined" || !soundOn()) return false;
  const c = audio();
  if (!c) return false;
  if (c.state === "suspended") void c.resume().catch(() => {});
  return c.state === "running";
}

/** True once the audio engine is awake and the visitor hasn't muted the site. */
export function audioReady(): boolean {
  return !!ctx && ctx.state === "running" && soundOn();
}

/** One detent of a manual focus ring: a tiny, dry mechanical tick. */
export function playFocusTick(strength = 1) {
  if (!audioReady()) return;
  const c = ctx!;
  const t = c.currentTime + 0.002;
  snap(c, t, 5200 + Math.random() * 900, 0.12 * strength, 0.012);
  snap(c, t + 0.004, 1800, 0.05 * strength, 0.018); // the barrel's body
}

/** The camera's focus-confirm beep: two quick, soft tones. */
export function playFocusBeep() {
  if (!audioReady()) return;
  const c = ctx!;
  const beep = (t: number) => {
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.value = 2730;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.006);
    g.gain.setValueAtTime(0.16, t + 0.055);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g).connect(master!);
    o.start(t);
    o.stop(t + 0.08);
  };
  const t = c.currentTime + 0.01;
  beep(t);
  beep(t + 0.1);
}
