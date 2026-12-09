"use client";

import { Suspense, use, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import type { GLTF } from "three-stdlib";
import * as THREE from "three";
import { heroMotion, pointer } from "@/lib/motion";
import { usePortfolio } from "@/lib/store";

const { clamp, damp, lerp } = THREE.MathUtils;

/**
 * Canon EOS 5D Mark IV by RAW (sketchfab.com/ocbsketch), CC BY 4.0.
 * Prepared with scripts/prepare-camera-model.mjs (see that file for why).
 *
 * Measured in the model's own units (metres, Y up): the lens points along −Z,
 * its axis passes through x = −0.024, y = 0.087 and the front glass sits at z = −0.161.
 */
const MODEL_URL = "/models/dslr.glb";
const MODEL_LENS_AXIS: [number, number] = [-0.024, 0.087];
const MODEL_LENS_FRONT_Z = -0.161;
/** Scales the ~26 cm wide body to the same on-screen size as the earlier camera. */
const MODEL_SCALE = 14;

/** Z of the front glass once the model is centred and turned to face +Z. */
const LENS_FRONT = -MODEL_LENS_FRONT_Z * MODEL_SCALE;
const FOV = 35;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t: number) => t * t * t;

useGLTF.preload(MODEL_URL, false, false);

/**
 * three.js dropped the legacy specular-glossiness workflow this model was authored in.
 * Rebuild it on a standard material: roughness = 1 − gloss, and bright specular areas
 * (lens rings, buttons, badges) become metal tinted by their specular value.
 */
const SPEC_GLOSS_CHUNK = /* glsl */ `
  vec4 sgTexel = texture2D( specGlossMap, vMapUv );
  float specLinear = pow( sgTexel.r, 2.2 );
  float metal = smoothstep( 0.09, 0.2, specLinear );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( clamp( specLinear * 3.5, 0.0, 1.0 ) ), metal );
  float roughnessFactor = clamp( 1.0 - sgTexel.a * glossiness, 0.05, 1.0 );
`;

const upgrades = new WeakMap<GLTF, Promise<THREE.Material[]>>();

function upgradeMaterials(gltf: GLTF) {
  let pending = upgrades.get(gltf);
  if (pending) return pending;

  pending = (async () => {
    const materials = new Set<THREE.MeshStandardMaterial>();
    gltf.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial) materials.add(m);
        });
      }
    });

    for (const material of materials) {
      const index = material.userData.specularGlossinessTexture as number | null | undefined;
      // A few parts (lens glass, screen) are see-through via the diffuse alpha; keep them
      // blended but let the body write depth so it never sorts against itself.
      material.depthWrite = true;
      material.envMapIntensity = 1.2;
      if (index === null || index === undefined) continue;

      const specGloss = (await gltf.parser.getDependency("texture", index)) as THREE.Texture;
      specGloss.colorSpace = THREE.NoColorSpace;
      const glossiness = (material.userData.glossinessFactor as number | undefined) ?? 1;

      material.metalness = 1;
      material.roughness = 1;
      material.userData.specGlossMap = specGloss;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.specGlossMap = { value: specGloss };
        shader.uniforms.glossiness = { value: glossiness };
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform sampler2D specGlossMap;\nuniform float glossiness;")
          .replace("#include <roughnessmap_fragment>", SPEC_GLOSS_CHUNK)
          .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal;");
      };
      material.customProgramCacheKey = () => "spec-gloss-v1";
      material.needsUpdate = true;
    }
    return [...materials];
  })();

  upgrades.set(gltf, pending);
  return pending;
}

/** The real camera, centred on its lens axis and turned to face the viewer (+Z). */
function CameraModel() {
  const gltf = useGLTF(MODEL_URL, false, false);
  const materials = use(upgradeMaterials(gltf));

  // Tell the loader once a few frames have drawn (model in, shaders compiled).
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current < 3 && ++frames.current === 3) usePortfolio.getState().setSceneReady(true);
  });

  // Free GPU memory on unmount; three re-uploads automatically if it mounts again.
  useEffect(
    () => () => {
      for (const m of materials) {
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        (std.userData.specGlossMap as THREE.Texture | undefined)?.dispose();
        std.dispose();
      }
      gltf.scene.traverse((obj) => (obj as THREE.Mesh).geometry?.dispose());
    },
    [gltf, materials],
  );

  return (
    <group rotation-y={Math.PI} scale={MODEL_SCALE}>
      <primitive object={gltf.scene} position={[-MODEL_LENS_AXIS[0], -MODEL_LENS_AXIS[1], 0]} />
    </group>
  );
}

/** Turns the camera to face the viewer, then pushes the view into the lens as the hero scrolls. */
function Rig({ reducedMotion }: { reducedMotion: boolean }) {
  const dslr = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  // Start further back on narrow screens so the whole camera fits.
  const startZ = useMemo(() => {
    const aspect = size.width / size.height;
    const fitWidth = 9;
    return Math.max(12, fitWidth / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * aspect));
  }, [size.width, size.height]);

  useFrame((state, delta) => {
    const g = dslr.current;
    if (!g) return;

    const p = heroMotion.progress;
    const turn = easeInOut(clamp(p / 0.4, 0, 1));
    const push = easeIn(clamp((p - 0.18) / 0.82, 0, 1));
    const idle = reducedMotion ? 0 : 1 - turn;

    // Intro: the camera swings in a little further and rises into place as it is lit.
    const enter = 1 - heroMotion.intro;
    const targetY = lerp(-0.7, 0, turn) + pointer.x * 0.3 * idle - enter * 0.6;
    const targetX = lerp(0.22, 0, turn) + pointer.y * 0.15 * idle + enter * 0.12;
    g.rotation.y = damp(g.rotation.y, targetY, 5, delta);
    g.rotation.x = damp(g.rotation.x, targetX, 5, delta);
    g.position.y = Math.sin(state.clock.elapsedTime * 1.1) * 0.09 * idle - enter * enter * 0.8;

    camera.position.set(0, lerp(0.25, 0, turn), lerp(startZ, LENS_FRONT + 0.34, push));
    camera.lookAt(0, 0, 0);
  });

  return (
    <group ref={dslr} rotation={[0.22, -0.7, 0]}>
      <Suspense fallback={null}>
        <CameraModel />
      </Suspense>
    </group>
  );
}

/** Base intensities; the intro fades them up from almost black. */
const LIGHTS = { ambient: 0.25, key: 1.2, coolRim: 2.4, warmRim: 1.4 };

/** Light theme: a warmer, brighter studio. Eased, never switched. */
const WARM_KEY = new THREE.Color("#ffe2bf");
const NEUTRAL_KEY = new THREE.Color("#ffffff");

function StudioLights() {
  const warmth = useRef(usePortfolio.getState().theme === "light" ? 1 : 0);
  const ambient = useRef<THREE.AmbientLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const coolRim = useRef<THREE.DirectionalLight>(null);
  const warmRim = useRef<THREE.DirectionalLight>(null);
  const sweep = useRef<THREE.DirectionalLight>(null);
  useFrame((state, delta) => {
    const t = heroMotion.intro;
    // Theme read from the store (no React state in the render loop), eased frame-rate independently.
    const target = usePortfolio.getState().theme === "light" ? 1 : 0;
    const w = (warmth.current = damp(warmth.current, target, 5, Math.min(delta, 0.1)));
    // Keep a faint silhouette visible even before the lights come up.
    const level = 0.06 + 0.94 * t;
    if (ambient.current) ambient.current.intensity = LIGHTS.ambient * level * (1 + 0.8 * w);
    if (key.current) {
      key.current.intensity = LIGHTS.key * level * (1 + 0.35 * w);
      key.current.color.lerpColors(NEUTRAL_KEY, WARM_KEY, w);
    }
    if (coolRim.current) coolRim.current.intensity = LIGHTS.coolRim * level;
    if (warmRim.current) warmRim.current.intensity = LIGHTS.warmRim * level;
    state.scene.environmentIntensity = level;
    // A bright strip light sweeps across the body once, leaving a glint on the metal.
    if (sweep.current) {
      sweep.current.intensity = Math.sin(Math.PI * t) * 3.2;
      sweep.current.position.set(lerp(-9, 9, t), 2, 5);
    }
  });

  return (
    <>
      <ambientLight ref={ambient} intensity={LIGHTS.ambient} />
      <directionalLight ref={key} position={[-4, 5, 6]} intensity={LIGHTS.key} />
      {/* Cool and warm rim lights so the black body reads against the charcoal backdrop. */}
      <directionalLight ref={coolRim} position={[5, 3, -5]} intensity={LIGHTS.coolRim} color="#a9bfff" />
      <directionalLight ref={warmRim} position={[-6, -1, -4]} intensity={LIGHTS.warmRim} color="#ffb877" />
      <directionalLight ref={sweep} position={[-9, 2, 5]} intensity={0} />
    </>
  );
}

export default function DslrScene({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  return (
    <Canvas
      flat
      dpr={[1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.25, 12], fov: FOV, near: 0.05, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      // Purely visual (the parallax reads window pointer events). R3F would otherwise turn
      // pointer events back on for the canvas and swallow clicks meant for the page.
      style={{ pointerEvents: "none" }}
    >
      <StudioLights />
      {/*
        Studio lighting built from local softboxes, so nothing is fetched from a CDN
        (drei's preset="studio" downloads an HDR at runtime).
      */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={2} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[5, 7, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[6, 0, 3]} rotation-y={-Math.PI / 2} scale={[2, 7, 1]} />
        <Lightformer form="ring" intensity={4} color="#a9bfff" position={[5, 2, -3]} scale={2.5} />
        <Lightformer form="circle" intensity={2.5} color="#ffb877" position={[-3, -3, 4]} scale={1.5} />
      </Environment>
      <Rig reducedMotion={reducedMotion} />
    </Canvas>
  );
}
