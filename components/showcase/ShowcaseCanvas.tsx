"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import type { GalleryItem } from "@/lib/gallery";
import { scrollSteps, showcaseMotion, usePortfolio } from "@/lib/store";

const { damp, smoothstep } = THREE.MathUtils;

const RADIUS = 4.2;
const PLANE_HEIGHT = 2.4;
const CAMERA_Z = RADIUS + 8.5;
const TAU = Math.PI * 2;

/** Loads textures manually so they can be disposed when the carousel unmounts. */
function useTextures(urls: string[]) {
  const [textures, setTextures] = useState<(THREE.Texture | null)[]>(() => urls.map(() => null));

  useEffect(() => {
    let alive = true;
    const loaded: THREE.Texture[] = [];
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    urls.forEach((url, i) => {
      loader.load(url, (texture) => {
        if (!alive) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        loaded.push(texture);
        setTextures((prev) => {
          const next = [...prev];
          next[i] = texture;
          return next;
        });
      });
    });

    return () => {
      alive = false;
      loaded.forEach((t) => t.dispose());
    };
  }, [urls]);

  return textures;
}

function Carousel({ items }: { items: GalleryItem[] }) {
  const count = items.length;
  const step = TAU / count;

  const group = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const rotation = useRef(0);
  const hovered = useRef<number | null>(null);
  const reveal = useRef(items.map(() => ({ v: 0 })));
  const loadedAmount = useRef(items.map(() => 0));

  const urls = useMemo(() => items.map((i) => i.src), [items]);
  const textures = useTextures(urls);

  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const materials = useMemo(
    () =>
      items.map(
        () =>
          new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0,
            side: THREE.FrontSide,
            depthWrite: false,
          }),
      ),
    [items],
  );

  // Dispose GPU resources on unmount (keeps mobile devices responsive).
  useEffect(
    () => () => {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    },
    [geometry, materials],
  );

  useEffect(() => {
    textures.forEach((t, i) => {
      if (t && materials[i].map !== t) {
        materials[i].map = t;
        materials[i].needsUpdate = true;
      }
    });
  }, [textures, materials]);

  // Staggered entrance whenever a gallery mounts.
  useEffect(() => {
    const tween = gsap.to(reveal.current, {
      v: 1,
      duration: 1.6,
      ease: "expo.out",
      stagger: 0.07,
      delay: 0.1,
    });
    return () => {
      tween.kill();
    };
  }, []);

  const size = useThree((s) => s.size);
  // Fit the front image into narrow (portrait / mobile) viewports.
  const scale = useMemo(() => {
    const aspect = size.width / size.height;
    const visibleWidthAtFront = 2 * (CAMERA_Z - RADIUS) * Math.tan(THREE.MathUtils.degToRad(15)) * aspect;
    return THREE.MathUtils.clamp((visibleWidthAtFront * 0.85) / (PLANE_HEIGHT * 1.1), 0.5, 1);
  }, [size.width, size.height]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;

    const target = scrollSteps(showcaseMotion.progress, count) * step + showcaseMotion.drag;
    rotation.current = damp(rotation.current, target, 4, delta);
    g.rotation.y = -rotation.current;
    g.rotation.x = damp(g.rotation.x, showcaseMotion.pointerY * 0.06, 3, delta);
    g.position.x = damp(g.position.x, showcaseMotion.pointerX * 0.2, 3, delta);

    const active = ((Math.round(rotation.current / step) % count) + count) % count;
    usePortfolio.getState().setActiveIndex(active);

    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const material = materials[i];
      loadedAmount.current[i] = damp(loadedAmount.current[i], material.map ? 1 : 0.06, 5, delta);

      const facing = Math.cos(i * step - rotation.current); // 1 = facing camera
      const visibility = smoothstep(facing, -0.1, 1);
      const r = reveal.current[i].v;
      material.opacity = (0.12 + 0.88 * visibility * visibility) * r * loadedAmount.current[i];

      const item = items[i];
      const base = PLANE_HEIGHT;
      const hoverBoost = hovered.current === i ? 1.05 : 1;
      const s = damp(mesh.scale.y / base, hoverBoost, 8, delta);
      mesh.scale.set(base * (item.width / item.height) * s, base * s, 1);
      mesh.position.y = (1 - r) * -1.4;
    });
  });

  const handleClick = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return; // ignore clicks that were really drags
    e.stopPropagation();
    // Rotate the clicked image to the front by the shortest path.
    const current = scrollSteps(showcaseMotion.progress, count) * step + showcaseMotion.drag;
    const desired = i * step + Math.round((current - i * step) / TAU) * TAU;
    showcaseMotion.drag += desired - current;
  };

  return (
    <group ref={group} scale={scale}>
      {items.map((item, i) => {
        const angle = i * step;
        return (
          <mesh
            key={item.id}
            ref={(m) => {
              meshes.current[i] = m;
            }}
            geometry={geometry}
            material={materials[i]}
            position={[Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS]}
            rotation={[0, angle, 0]}
            scale={[PLANE_HEIGHT * (item.width / item.height), PLANE_HEIGHT, 1]}
            onClick={handleClick(i)}
            onPointerOver={(e) => {
              e.stopPropagation();
              hovered.current = i;
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              if (hovered.current === i) hovered.current = null;
              document.body.style.cursor = "";
            }}
          />
        );
      })}
    </group>
  );
}

export default function ShowcaseCanvas({ items, active }: { items: GalleryItem[]; active: boolean }) {
  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    [],
  );

  return (
    <Canvas
      flat
      dpr={[1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, CAMERA_Z], fov: 30, near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      {/* Keyed by gallery so switching remounts, replays the entrance and disposes old textures. */}
      <Carousel key={items[0]?.id} items={items} />
    </Canvas>
  );
}
