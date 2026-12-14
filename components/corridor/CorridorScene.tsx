"use client";

import { type ComponentRef, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { MeshReflectorMaterial, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  corridorMotion,
  EYE_HEIGHT,
  endZ,
  exhibitSide,
  exhibitZ,
  HALF_WIDTH,
  HANG_HEIGHT,
  HEIGHT,
  SPACING,
  startZ,
  walkPose,
} from "@/lib/corridor";
import { galleries, type GalleryItem } from "@/lib/gallery";
import { pointer } from "@/lib/motion";
import { usePortfolio, type Theme } from "@/lib/store";

const { damp } = THREE.MathUtils;

// Fetch the Photography exhibit as soon as the corridor code loads, so walking never waits on
// the network. Wedding follows once the page has settled: it is only seen after a switch, and
// fetching it up front doubled the photos a first visit downloads on a phone.
const preloadAll = (items: GalleryItem[]) => items.forEach((item) => useTexture.preload(item.texture ?? item.src));
preloadAll(galleries.photography);
const preloadWedding = () => {
  const run = () => preloadAll(galleries.wedding);
  if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 1500);
};
if (document.readyState === "complete") preloadWedding();
else window.addEventListener("load", preloadWedding, { once: true });

/* ------------------------------------------------------------------ */
/* Theme: every colour and light level eases between the two looks     */
/* ------------------------------------------------------------------ */

const COLOR_KEYS = [
  "background",
  "wall",
  "ceiling",
  "floor",
  "endWall",
  "slatBacking",
  "wood",
  "mat",
  "wash",
  "backlight",
  "hemiSky",
  "hemiGround",
] as const;
type ColorKey = (typeof COLOR_KEYS)[number];

type Tone = Record<ColorKey, string> & {
  ambient: number;
  hemi: number;
  washOpacity: number;
  backlightOpacity: number;
  fogNear: number;
  fogFar: number;
};

/** Dark: matte charcoal concrete. Light: warm, sunlit museum plaster. */
const TONES: Record<Theme, Tone> = {
  dark: {
    background: "#121214",
    wall: "#34343a",
    ceiling: "#17171a",
    floor: "#2b2b30",
    endWall: "#1c1a19",
    slatBacking: "#120f0d",
    wood: "#c79a70",
    mat: "#dedad2",
    wash: "#ffcf9c",
    backlight: "#ffb36b",
    hemiSky: "#6a6a78",
    hemiGround: "#141416",
    ambient: 1.6,
    hemi: 2.2,
    washOpacity: 0.5,
    backlightOpacity: 0.95,
    fogNear: 9,
    fogFar: 40,
  },
  light: {
    background: "#f7f6f3",
    wall: "#ece4d7",
    ceiling: "#f4f0e9",
    floor: "#d9d1c4",
    endWall: "#e8dfd1",
    slatBacking: "#3b2b1f",
    wood: "#e6bd92",
    mat: "#f8f6f1",
    wash: "#ffd29e",
    backlight: "#ffc98a",
    hemiSky: "#ffffff",
    hemiGround: "#dcd3c5",
    ambient: 1.45,
    hemi: 1.6,
    washOpacity: 0.16,
    backlightOpacity: 0.6,
    fogNear: 12,
    fogFar: 46,
  },
};

const TARGETS = Object.fromEntries(
  (Object.keys(TONES) as Theme[]).map((theme) => [
    theme,
    Object.fromEntries(COLOR_KEYS.map((key) => [key, new THREE.Color(TONES[theme][key])])),
  ]),
) as Record<Theme, Record<ColorKey, THREE.Color>>;

/** How quickly the room follows a theme change (higher is faster; settles in ~0.6 s). */
const THEME_LAMBDA = 6;

/* ------------------------------------------------------------------ */
/* Procedural textures (no downloads)                                  */
/* ------------------------------------------------------------------ */

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function canvasTexture(width: number, height: number, draw: Draw, repeat = true) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Soft mottled concrete / plaster: light grey noise, multiplied with the wall colour. */
const concrete: Draw = (ctx, size) => {
  ctx.fillStyle = "#f2f2f2";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 8 + Math.random() * 60;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const shade = Math.random() < 0.5 ? "255,255,255" : "150,150,150";
    g.addColorStop(0, `rgba(${shade},${0.025 + Math.random() * 0.035})`);
    g.addColorStop(1, `rgba(${shade},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const image = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 12;
    image.data[i] += n;
    image.data[i + 1] += n;
    image.data[i + 2] += n;
  }
  ctx.putImageData(image, 0, 0);
};

/** Walnut: dark brown with long, slightly wavy grain running along the slats. */
const walnut: Draw = (ctx, size) => {
  ctx.fillStyle = "#6b4529";
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x++) {
    const wave = Math.sin(x * 0.11) * 0.5 + Math.sin(x * 0.43 + 1.7) * 0.3 + (Math.random() - 0.5) * 0.5;
    ctx.fillStyle = wave > 0 ? `rgba(38,20,9,${wave * 0.3})` : `rgba(160,110,70,${-wave * 0.12})`;
    ctx.fillRect(x, 0, 1, size);
  }
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = `rgba(30,16,8,${0.05 + Math.random() * 0.06})`;
    ctx.fillRect(Math.random() * size, 0, 1 + Math.random() * 3, size);
  }
};

/** Round, soft glow used for the hover halo. */
const halo: Draw = (ctx, size) => {
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
};

/** Pool of light thrown by a ceiling spot: brightest just above the picture, falling off downwards. */
const wash: Draw = (ctx, size) => {
  ctx.save();
  ctx.translate(size / 2, size * 0.36);
  ctx.scale(1, 1.35);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.48);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-size, -size, size * 2, size * 2);
  ctx.restore();
};

/** Soft glow around the edge of a rectangle (the feature wall's backlight). */
function rectGlow(margin: number): Draw {
  return (ctx, w, h) => {
    ctx.shadowColor = "rgba(255,255,255,1)";
    ctx.shadowBlur = margin * 0.9;
    ctx.fillStyle = "rgba(255,255,255,1)";
    ctx.fillRect(margin, margin, w - margin * 2, h - margin * 2);
  };
}

/** A font from the site's CSS variables (next/font), so 3D type matches the page. */
function siteFont(variable: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || fallback;
}

/** Brushed-gold "DG" monogram with the studio's red dot, in the site's serif. */
const monogram: Draw = (ctx, w, h) => {
  const serif = siteFont("--font-serif", "Georgia, serif");
  const gold = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.8);
  gold.addColorStop(0, "#f3dfae");
  gold.addColorStop(0.45, "#c99d55");
  gold.addColorStop(0.55, "#e2c287");
  gold.addColorStop(1, "#9c7436");
  ctx.strokeStyle = gold;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w * 0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = gold;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.round(h * 0.5)}px ${serif}`;
  ctx.fillText("DG", w / 2 - w * 0.02, h / 2 + h * 0.03);
  // Brushed finish: fine horizontal lines through the gold only.
  ctx.globalCompositeOperation = "source-atop";
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = Math.random() < 0.5 ? "rgba(255,245,220,0.12)" : "rgba(90,60,20,0.1)";
    ctx.fillRect(0, y, w, 1);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#e8503f";
  ctx.beginPath();
  ctx.arc(w * 0.75, h * 0.66, w * 0.028, 0, Math.PI * 2);
  ctx.fill();
};

/** Engraved plaque lettering, shrunk to fit long titles. */
function engraving(text: string): Draw {
  return (ctx, w, h) => {
    const mono = siteFont("--font-geist-mono", "ui-monospace, monospace");
    ctx.fillStyle = "#2a1d10";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = h * 0.34;
    ctx.font = `500 ${size}px ${mono}`;
    const max = w * 0.9;
    const measured = ctx.measureText(text).width;
    if (measured > max) {
      size *= max / measured;
      ctx.font = `500 ${size}px ${mono}`;
    }
    ctx.fillText(text, w / 2, h / 2);
  };
}

/** A texture owned by one component: created once per `key`, disposed on unmount. */
function useOwnedTexture(key: string, make: () => THREE.Texture) {
  const texture = useMemo(() => make(), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/* ------------------------------------------------------------------ */
/* Shared materials ("the look")                                       */
/* ------------------------------------------------------------------ */

type Maps = { wall: THREE.Texture; wood: THREE.Texture; wash: THREE.Texture; env: THREE.Texture };

function createLook(theme: Theme, maps: Maps) {
  const tone = TONES[theme];
  const bound = new Map<THREE.Color, ColorKey>();
  const bind = (color: THREE.Color, key: ColorKey) => {
    // Start at the current theme (parts bound later may join after a theme change).
    color.copy(TARGETS[usePortfolio.getState().theme][key]);
    bound.set(color, key);
    return () => void bound.delete(color);
  };

  const metal = (color: string, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMap: maps.env, envMapIntensity: 1.1 });

  const m = {
    wall: new THREE.MeshStandardMaterial({ map: maps.wall, roughness: 0.95 }),
    ceiling: new THREE.MeshStandardMaterial({ roughness: 1 }),
    endWall: new THREE.MeshStandardMaterial({ roughness: 1 }),
    slatBacking: new THREE.MeshStandardMaterial({ roughness: 1 }),
    wood: new THREE.MeshStandardMaterial({ map: maps.wood, roughness: 0.6 }),
    woodDark: new THREE.MeshStandardMaterial({ map: maps.wood, color: "#8d6a4f", roughness: 0.7 }),
    track: new THREE.MeshStandardMaterial({ color: "#121213", roughness: 0.8, metalness: 0.15 }),
    brass: metal("#c09a5e", 0.38),
    gold: metal("#d8b878", 0.26),
    champagne: metal("#ead6ae", 0.32),
    frameBlack: new THREE.MeshStandardMaterial({ color: "#0c0c0d", roughness: 0.62 }),
    frameBevel: new THREE.MeshStandardMaterial({ color: "#26262a", roughness: 0.4 }),
    // Unlit: under the (painted) spot the mat reads as clean paper, as in a real gallery.
    mat: new THREE.MeshBasicMaterial({ toneMapped: false }),
    lamp: new THREE.MeshBasicMaterial({ color: "#fff1dc", toneMapped: false }),
    wash: new THREE.MeshBasicMaterial({
      map: maps.wash,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      opacity: tone.washOpacity,
    }),
  };
  bind(m.wall.color, "wall");
  bind(m.ceiling.color, "ceiling");
  bind(m.endWall.color, "endWall");
  bind(m.slatBacking.color, "slatBacking");
  bind(m.wood.color, "wood");
  bind(m.mat.color, "mat");
  bind(m.wash.color, "wash");

  const background = new THREE.Color();
  bind(background, "background");
  const fog = new THREE.Fog(background.clone(), tone.fogNear, tone.fogFar);
  bind(fog.color, "background");

  const ambient = new THREE.AmbientLight("#ffffff", tone.ambient);
  const hemi = new THREE.HemisphereLight();
  bind(hemi.color, "hemiSky");
  bind(hemi.groundColor, "hemiGround");
  hemi.intensity = tone.hemi;

  /** Materials owned by one part of the scene that still follow the theme. */
  const extras = { backlight: null as THREE.MeshBasicMaterial | null };

  return {
    m,
    background,
    fog,
    ambient,
    hemi,
    bind,
    /** Hand the end-wall glow material to the theme ease (null to release it). */
    setBacklight(material: THREE.MeshBasicMaterial | null) {
      extras.backlight = material;
    },
    /** Frame-rate independent ease towards the theme: the same feel at 60 Hz and 120 Hz. */
    update(theme: Theme, delta: number) {
      const target = TARGETS[theme];
      const t = TONES[theme];
      for (const [color, key] of bound) {
        const to = target[key];
        color.r = damp(color.r, to.r, THEME_LAMBDA, delta);
        color.g = damp(color.g, to.g, THEME_LAMBDA, delta);
        color.b = damp(color.b, to.b, THEME_LAMBDA, delta);
      }
      ambient.intensity = damp(ambient.intensity, t.ambient, THEME_LAMBDA, delta);
      hemi.intensity = damp(hemi.intensity, t.hemi, THEME_LAMBDA, delta);
      m.wash.opacity = damp(m.wash.opacity, t.washOpacity, THEME_LAMBDA, delta);
      if (extras.backlight)
        extras.backlight.opacity = damp(extras.backlight.opacity, t.backlightOpacity, THEME_LAMBDA, delta);
      fog.near = damp(fog.near, t.fogNear, THEME_LAMBDA, delta);
      fog.far = damp(fog.far, t.fogFar, THEME_LAMBDA, delta);
    },
    dispose() {
      for (const material of Object.values(m)) material.dispose();
    },
  };
}

type Look = ReturnType<typeof createLook>;

/** Studio reflections for the brass and gold, generated locally (nothing fetched). */
function useRoomEnvironment() {
  const gl = useThree((s) => s.gl);
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    return target;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);
  return env.texture;
}

/* ------------------------------------------------------------------ */
/* Architecture                                                        */
/* ------------------------------------------------------------------ */

const SLAT = { width: 0.07, depth: 0.06, pitch: 0.115 };
const PILASTER_SLATS = 7;
/** Brass picture rail the frames hang from. */
const RAIL_Y = HEIGHT - 0.42;
/** The two ceiling tracks, each above the spots for its wall. */
const TRACK_X = HALF_WIDTH - 1.5;
/** Walnut feature wall at the end of the hall. */
const FEATURE = { width: HALF_WIDTH * 2 - 0.7, height: HEIGHT - 0.8, inset: 0.32 };

const pilasterZ = (k: number) => exhibitZ(0) + SPACING / 2 - k * SPACING;

/** Walnut slats: pilasters between the bays on both walls, and the end feature wall. One draw call. */
function Slats({ count, look }: { count: number; look: Look }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const matrices = useMemo(() => {
    const list: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const put = (x: number, y: number, z: number, sx: number, sy: number, sz: number) =>
      list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz)));

    for (let k = 0; k <= count; k++) {
      for (const side of [-1, 1]) {
        for (let j = 0; j < PILASTER_SLATS; j++) {
          const offset = (j - (PILASTER_SLATS - 1) / 2) * SLAT.pitch;
          put(side * (HALF_WIDTH - 0.02 - SLAT.depth / 2), HEIGHT / 2, pilasterZ(k) + offset, SLAT.depth, HEIGHT, SLAT.width);
        }
      }
    }
    const end = endZ(count);
    const n = Math.floor(FEATURE.width / SLAT.pitch);
    for (let j = 0; j < n; j++) {
      put((j - (n - 1) / 2) * SLAT.pitch, HEIGHT / 2, end + FEATURE.inset, SLAT.width, FEATURE.height, SLAT.depth);
    }
    return list;
  }, [count]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices]);

  return <instancedMesh key={matrices.length} ref={ref} args={[geometry, look.m.wood, matrices.length]} />;
}

function Hall({ count, look, compact }: { count: number; look: Look; compact: boolean }) {
  const back = startZ + 4;
  const end = endZ(count);
  const length = back - end;
  const centre = (back + end) / 2;

  const wallMap = look.m.wall.map!;
  useLayoutEffect(() => {
    wallMap.repeat.set(length / 5, HEIGHT / 5);
  }, [wallMap, length]);

  // Warm backlight around the feature wall.
  const glowPad = 0.7;
  const glowW = FEATURE.width + glowPad * 2;
  const glowH = FEATURE.height + glowPad * 2;
  const glowMap = useOwnedTexture("glow", () => {
    const px = 640;
    return canvasTexture(px, Math.round((px * glowH) / glowW), rectGlow((glowPad / glowW) * px), false);
  });
  const backlight = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowMap,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        opacity: TONES[usePortfolio.getState().theme].backlightOpacity,
      }),
    [glowMap],
  );
  useLayoutEffect(() => {
    const unbind = look.bind(backlight.color, "backlight");
    look.setBacklight(backlight);
    return () => {
      unbind();
      look.setBacklight(null);
      backlight.dispose();
    };
  }, [look, backlight]);
  const monogramMap = useOwnedTexture("monogram", () => canvasTexture(1024, 1024, monogram, false));

  const floor = useRef<ComponentRef<typeof MeshReflectorMaterial>>(null);
  useLayoutEffect(() => {
    const material = floor.current;
    if (material) return look.bind(material.color, "floor");
  }, [look]);

  return (
    <group>
      {/* Walls */}
      <mesh position={[-HALF_WIDTH, HEIGHT / 2, centre]} rotation-y={Math.PI / 2} material={look.m.wall}>
        <planeGeometry args={[length, HEIGHT]} />
      </mesh>
      <mesh position={[HALF_WIDTH, HEIGHT / 2, centre]} rotation-y={-Math.PI / 2} material={look.m.wall}>
        <planeGeometry args={[length, HEIGHT]} />
      </mesh>
      {/* Ceiling */}
      <mesh position={[0, HEIGHT, centre]} rotation-x={Math.PI / 2} material={look.m.ceiling}>
        <planeGeometry args={[HALF_WIDTH * 2, length]} />
      </mesh>
      {/* Entrance wall behind the visitor */}
      <mesh position={[0, HEIGHT / 2, back]} rotation-y={Math.PI} material={look.m.endWall}>
        <planeGeometry args={[HALF_WIDTH * 2, HEIGHT]} />
      </mesh>

      {/* End feature wall: dark wall, warm perimeter backlight, walnut slats (in <Slats>), gold monogram */}
      <mesh position={[0, HEIGHT / 2, end]} material={look.m.endWall}>
        <planeGeometry args={[HALF_WIDTH * 2, HEIGHT]} />
      </mesh>
      <mesh position={[0, HEIGHT / 2, end + 0.01]} material={backlight}>
        <planeGeometry args={[glowW, glowH]} />
      </mesh>
      <mesh position={[0, HEIGHT / 2, end + FEATURE.inset - SLAT.depth / 2 - 0.004]} material={look.m.slatBacking}>
        <planeGeometry args={[FEATURE.width, FEATURE.height]} />
      </mesh>
      <mesh position={[0, EYE_HEIGHT + 0.42, end + FEATURE.inset + SLAT.depth / 2 + 0.02]}>
        <planeGeometry args={[1.35, 1.35]} />
        <meshBasicMaterial map={monogramMap} transparent toneMapped={false} />
      </mesh>

      {/* Pilaster backing panels (the slats themselves are instanced) */}
      {Array.from({ length: count + 1 }, (_, k) =>
        [-1, 1].map((side) => (
          <mesh
            key={`${k}:${side}`}
            position={[side * (HALF_WIDTH - 0.012), HEIGHT / 2, pilasterZ(k)]}
            rotation-y={-side * (Math.PI / 2)}
            material={look.m.slatBacking}
          >
            <planeGeometry args={[PILASTER_SLATS * SLAT.pitch + 0.08, HEIGHT]} />
          </mesh>
        )),
      )}
      <Slats count={count} look={look} />

      {/* Polished floor */}
      <mesh position={[0, 0, centre]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[HALF_WIDTH * 2, length]} />
        <MeshReflectorMaterial
          ref={floor}
          resolution={compact ? 256 : 512}
          blur={[300, 100]}
          mixBlur={1}
          mixStrength={0.75}
          roughness={0.65}
          mirror={0.6}
          depthScale={0.8}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          metalness={0}
        />
      </mesh>

      {/* Dual matte-black ceiling tracks */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * TRACK_X, HEIGHT - 0.035, centre]} material={look.m.track}>
          <boxGeometry args={[0.07, 0.05, length]} />
        </mesh>
      ))}
      {/* Brushed-brass picture rail along each wall */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (HALF_WIDTH - 0.018), RAIL_Y, centre]} material={look.m.brass}>
          <boxGeometry args={[0.03, 0.028, length]} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Exhibits                                                            */
/* ------------------------------------------------------------------ */

type FrameStyle = "black" | "walnut" | "gold";

/** Three museum frames, alternating down the hall; gold leads in the wedding show. */
function frameStyle(item: GalleryItem, index: number): FrameStyle {
  if (item.genre === "Wedding") return (["gold", "walnut", "gold", "black"] as const)[index % 4];
  return (["black", "walnut", "gold"] as const)[index % 3];
}

const FRAMES: Record<FrameStyle, { border: number; depth: number; lip: number }> = {
  black: { border: 0.075, depth: 0.09, lip: 0.022 },
  walnut: { border: 0.095, depth: 0.12, lip: 0.028 },
  gold: { border: 0.06, depth: 0.07, lip: 0.018 },
};

/** Size of the picture itself, keeping its real aspect ratio (never cropped). */
function pictureSize(item: GalleryItem): [number, number] {
  const maxW = 2.1;
  const maxH = 1.85;
  const s = Math.min(maxW / item.width, maxH / item.height);
  return [item.width * s, item.height * s];
}

function Picture({ item, width, height }: { item: GalleryItem; width: number; height: number }) {
  const texture = useTexture(item.texture ?? item.src, (t) => {
    const tex = t as THREE.Texture;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  });
  // Frees the GPU copy; the decoded image stays cached and re-uploads if the exhibit returns.
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh>
      <planeGeometry args={[width, height]} />
      {/* Unlit and not tone mapped: the picture shows its true colours. */}
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "01 / BLINDFOLDED DEVI • STREET" (the camera, once it's filled in for a photograph). */
function plaqueText(item: GalleryItem, index: number) {
  const detail = item.camera ?? item.genre;
  return `${pad(index + 1)} / ${item.title} • ${detail}`.toUpperCase();
}

const PLAQUE = { width: 0.5, height: 0.085 };

function Plaque({ item, index, look }: { item: GalleryItem; index: number; look: Look }) {
  const text = plaqueText(item, index);
  const map = useOwnedTexture(text, () => canvasTexture(1024, 176, engraving(text), false));
  return (
    <group>
      <mesh position-z={0.006} material={look.m.brass}>
        <boxGeometry args={[PLAQUE.width, PLAQUE.height, 0.012]} />
      </mesh>
      <mesh position-z={0.0125}>
        <planeGeometry args={[PLAQUE.width, PLAQUE.height]} />
        <meshBasicMaterial map={map} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

type ExhibitProps = { item: GalleryItem; index: number; look: Look; haloMap: THREE.Texture };

function Exhibit({ item, index, look, haloMap }: ExhibitProps) {
  const side = exhibitSide(index);
  const style = frameStyle(item, index);
  const frame = FRAMES[style];
  const [w, h] = pictureSize(item);
  const mat = style === "walnut" ? 0.13 : 0.16;
  const trim = style === "black" ? 0.012 : 0;
  const innerW = w + 2 * (mat + trim);
  const innerH = h + 2 * (mat + trim);
  const outerW = innerW + 2 * frame.border;
  const outerH = innerH + 2 * frame.border;
  const front = frame.depth + 0.012;

  const [outer, lip] =
    style === "black"
      ? [look.m.frameBlack, look.m.frameBevel]
      : style === "walnut"
        ? [look.m.wood, look.m.woodDark]
        : [look.m.gold, look.m.champagne];

  const lift = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const hovered = useRef(false);

  useFrame((_, delta) => {
    const on = hovered.current ? 1 : 0;
    if (lift.current) lift.current.position.z = damp(lift.current.position.z, on * 0.06, 8, delta);
    if (glow.current) glow.current.opacity = damp(glow.current.opacity, on * 0.55, 8, delta);
  });

  const open = usePortfolio((s) => s.openLightbox);
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hovered.current = true;
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    hovered.current = false;
    document.body.style.cursor = "";
  };
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  const top = outerH / 2;
  const wireLength = RAIL_Y - HANG_HEIGHT - top;

  return (
    <group
      position={[side * (HALF_WIDTH - 0.005), HANG_HEIGHT, exhibitZ(index)]}
      rotation-y={side < 0 ? Math.PI / 2 : -Math.PI / 2}
    >
      {/*
        Wall wash from the track spot above. Painted on rather than a real SpotLight:
        real spots (rendered twice, for the floor reflection) were the main cost.
      */}
      <mesh position={[0, 0.25, 0.002]} material={look.m.wash}>
        <planeGeometry args={[outerW + 2.2, outerH + 2.6]} />
      </mesh>

      {/* Angled spot hanging from the ceiling track, aimed at the picture */}
      <group position={[0, HEIGHT - 0.12 - HANG_HEIGHT, HALF_WIDTH - TRACK_X]}>
        <mesh position-y={0.05} material={look.m.track}>
          <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
        </mesh>
        <group rotation-x={-0.95}>
          <mesh material={look.m.track}>
            <cylinderGeometry args={[0.055, 0.07, 0.24, 20]} />
          </mesh>
          <mesh position-y={-0.121} rotation-x={Math.PI / 2} material={look.m.lamp}>
            <circleGeometry args={[0.055, 20]} />
          </mesh>
        </group>
      </group>

      {/* Brass hanging wires from the picture rail */}
      {wireLength > 0 &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[s * (outerW / 2 - 0.16), top + wireLength / 2, 0.012]} material={look.m.brass}>
            <boxGeometry args={[0.005, wireLength, 0.005]} />
          </mesh>
        ))}

      {/* Hover halo on the wall */}
      <mesh position-z={0.004} renderOrder={1}>
        <planeGeometry args={[outerW + 1.4, outerH + 1.4]} />
        <meshBasicMaterial
          ref={glow}
          map={haloMap}
          color="#ffcf9a"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Museum plaque */}
      <group position={[0, -top - 0.2, 0]}>
        <Plaque item={item} index={index} look={look} />
      </group>

      <group
        ref={lift}
        onPointerOver={over}
        onPointerOut={out}
        onClick={(e) => {
          e.stopPropagation();
          open(item.id);
        }}
      >
        {/* Frame body and its stepped inner lip (the bevel) */}
        <mesh position-z={frame.depth / 2} material={outer}>
          <boxGeometry args={[outerW, outerH, frame.depth]} />
        </mesh>
        <mesh position-z={frame.depth + 0.006} material={lip}>
          <boxGeometry args={[innerW + 2 * frame.lip, innerH + 2 * frame.lip, 0.012]} />
        </mesh>
        {mat > 0 && (
          <mesh position-z={front + 0.002} material={look.m.mat}>
            <planeGeometry args={[innerW, innerH]} />
          </mesh>
        )}
        {trim > 0 && (
          <mesh position-z={front + 0.004} material={look.m.brass}>
            <planeGeometry args={[w + 2 * trim, h + 2 * trim]} />
          </mesh>
        )}
        <group position-z={front + 0.006}>
          <Suspense
            fallback={
              <mesh>
                <planeGeometry args={[w, h]} />
                <meshBasicMaterial color="#8a8780" toneMapped={false} />
              </mesh>
            }
          >
            <Picture item={item} width={w} height={h} />
          </Suspense>
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* The walk                                                            */
/* ------------------------------------------------------------------ */

function Walk({ count }: { count: number }) {
  const look = useRef({ yaw: 0, pitch: 0 });

  useFrame((state, delta) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    // Portrait screens see more of the walls through a wider lens.
    const aspect = state.size.width / state.size.height;
    const pose = walkPose(corridorMotion.progress, count, aspect < 0.8);
    const fov = aspect < 1 ? 50 + 22 * Math.min(1, (1 - aspect) / 0.55) : 50;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    // The scroll is already smoothed by Lenis and scrub; this only eases the mouse-look.
    look.current.yaw = damp(look.current.yaw, -pointer.x * 0.09, 3, delta);
    look.current.pitch = damp(look.current.pitch, -pointer.y * 0.05, 3, delta);
    cam.position.set(pose.x, EYE_HEIGHT, pose.z);
    cam.rotation.set(look.current.pitch, pose.yaw + look.current.yaw, 0, "YXZ");
  });
  return null;
}

function Gallery({ items, compact }: { items: GalleryItem[]; compact: boolean }) {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const env = useRoomEnvironment();
  const wallMap = useOwnedTexture("wall", () => canvasTexture(512, 512, concrete));
  const woodMap = useOwnedTexture("wood", () => canvasTexture(256, 256, walnut));
  const washMap = useOwnedTexture("wash", () => canvasTexture(256, 256, wash));
  const haloMap = useOwnedTexture("halo", () => canvasTexture(256, 256, halo));

  // Built once; afterwards every frame eases the scene towards the current theme.
  const look = useMemo(
    () => createLook(usePortfolio.getState().theme, { wall: wallMap, wood: woodMap, wash: washMap, env }),
    [wallMap, woodMap, washMap, env],
  );
  useEffect(() => () => look.dispose(), [look]);

  // Never setState in the render loop: read the theme from the store and ease towards it.
  useFrame((_, delta) => look.update(usePortfolio.getState().theme, Math.min(delta, 0.1)));

  // Compile the shaders up front so the first scroll into the hall doesn't hitch.
  useEffect(() => {
    const id = window.setTimeout(() => gl.compile(scene, camera), 0);
    return () => window.clearTimeout(id);
  }, [gl, scene, camera, items]);

  return (
    <>
      <primitive object={look.background} attach="background" />
      <primitive object={look.fog} attach="fog" />
      <primitive object={look.ambient} />
      <primitive object={look.hemi} />
      <Hall count={items.length} look={look} compact={compact} />
      {items.map((item, i) => (
        <Exhibit key={item.id} item={item} index={i} look={look} haloMap={haloMap} />
      ))}
      <Walk count={items.length} />
    </>
  );
}

export default function CorridorScene({
  items,
  active,
  compact,
}: {
  items: GalleryItem[];
  active: boolean;
  /** Phones and tablets: lighter reflections and pixel ratio. */
  compact: boolean;
}) {
  const [ready, setReady] = useState(false);

  return (
    <Canvas
      flat
      dpr={compact ? [1, 1.5] : [1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, EYE_HEIGHT, startZ], fov: 50, near: 0.1, far: 80 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={() => setReady(true)}
      // No invisible WebGL layer may take clicks while the walk isn't on screen.
      style={{ pointerEvents: active ? "auto" : "none" }}
      className={`transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
    >
      <Gallery items={items} compact={compact} />
    </Canvas>
  );
}
