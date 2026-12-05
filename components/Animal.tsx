"use client";

import { useEffect, useMemo, useRef } from "react";
import { useAnimations, useGLTF } from "@react-three/drei";
import {
  AnimationClip,
  AnimationUtils,
  CircleGeometry,
  Color,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  SphereGeometry,
  Box3,
  Vector3,
} from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { animalUrl, DINO_CLIPS, DINO_FPS, isDino, type Animal as AnimalName } from "@/lib/animals";
import { analyzeFace } from "@/lib/face";

export const ANIMAL_HEIGHT = 1.5;
const DINO_TURN = 0.5; // radians

// Shared geometries for the decorations (never disposed; tiny).
const CIRCLE = new CircleGeometry(1, 24);
const SPHERE = new SphereGeometry(1, 12, 10);
const BLUSH = "#ff8fb1";

function blushMaterial() {
  return new MeshBasicMaterial({
    color: BLUSH,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
}

function sparkleMaterial() {
  return new MeshBasicMaterial({ color: "#ffffff", transparent: true });
}

type Props = {
  animal: AnimalName;
  /** Animation clip to play, if the model has it. */
  clip?: string;
};

/** Dinos ship one long track: cut it into the friendly named clips. */
const dinoClipCache = new WeakMap<AnimationClip[], AnimationClip[]>();
function dinoClips(animations: AnimationClip[]) {
  const hit = dinoClipCache.get(animations);
  if (hit) return hit;
  const track = animations.find((a) => a.name === "dino") ?? animations[0];
  const clips = track
    ? Object.entries(DINO_CLIPS).map(([name, [start, end]]) =>
        AnimationUtils.subclip(track, name, start, end, DINO_FPS),
      )
    : [];
  dinoClipCache.set(animations, clips);
  return clips;
}

/** Map the pets' happy clip names onto what a dino can do. */
const DINO_CLIP_FOR: Record<string, string> = { dance: "walk", "gesture-positive": "walk" };

/**
 * A Cube Pets animal made extra cute: softer pastel colors, sparkly eyes
 * and pink blush cheeks. Normalized to ANIMAL_HEIGHT, feet on y = 0,
 * facing +Z (the camera). Materials are per-instance so they can fade.
 */
export function Animal({ animal, clip = "idle" }: Props) {
  const { scene, animations: rawAnimations } = useGLTF(animalUrl(animal));
  const root = useRef<Group>(null);
  const dino = isDino(animal);
  const animations = useMemo(() => (dino ? dinoClips(rawAnimations) : rawAnimations), [dino, rawAnimations]);
  const clipName = dino ? (DINO_CLIP_FOR[clip] ?? "idle") : clip;

  const { model, scale } = useMemo(() => {
    // Dinos already have big shiny cartoon eyes: no extra sparkles needed.
    const decorations = dino ? [] : analyzeFace(scene);
    const model = cloneSkinned(scene) as Group;

    model.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const m = (mesh.material as MeshStandardMaterial).clone();
      // Pastel glow: let the texture light itself up a bit, slightly pink-warm.
      m.emissive = new Color("#fff0f4");
      m.emissiveMap = m.map;
      m.emissiveIntensity = 0.32;
      m.roughness = 0.55;
      m.transparent = true;
      mesh.material = m;
      mesh.castShadow = true;
    });

    for (const d of decorations) {
      const node = model.getObjectByName(d.node);
      if (!node) continue;
      const [x, y, z] = d.position;
      if (d.kind === "cheek") {
        const blush = new Mesh(CIRCLE, blushMaterial());
        blush.position.set(x, y, z);
        blush.scale.set(d.radius * 1.15, d.radius * 0.75, 1);
        blush.renderOrder = 2;
        blush.userData.baseOpacity = 0.55;
        node.add(blush);
      } else {
        const big = new Mesh(SPHERE, sparkleMaterial());
        big.position.set(x - d.radius * 0.35, y + d.radius * 0.38, z);
        big.scale.set(d.radius * 0.34, d.radius * 0.34, d.radius * 0.12);
        const small = new Mesh(SPHERE, sparkleMaterial());
        small.position.set(x + d.radius * 0.3, y - d.radius * 0.28, z);
        small.scale.set(d.radius * 0.15, d.radius * 0.15, d.radius * 0.06);
        node.add(big, small);
      }
    }

    // Skinned meshes (the dinos) measure their posed vertices: make sure the
    // bones are posed first, and do not trust a box cached from elsewhere.
    model.updateMatrixWorld(true);
    model.traverse((o) => {
      const skinned = o as SkinnedMesh;
      if (!skinned.isSkinnedMesh) return;
      skinned.computeBoundingBox();
      skinned.computeBoundingSphere();
    });
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    model.position.set(-center.x, -box.min.y, -center.z);
    return { model, scale: ANIMAL_HEIGHT / Math.max(size.y, 0.001) };
  }, [scene, dino]);

  // Free per-instance materials when the animal leaves.
  useEffect(
    () => () =>
      model.traverse((o) => {
        const mesh = o as Mesh;
        if (mesh.isMesh) (mesh.material as Material).dispose();
      }),
    [model],
  );

  const { actions } = useAnimations(animations, root);
  useEffect(() => {
    const action = actions[clipName] ?? actions.idle;
    action?.reset().fadeIn(0.2).play();
    return () => {
      action?.fadeOut(0.2);
    };
  }, [actions, clipName]);

  return (
    // Dinos are long: a gentle three-quarter turn shows both the face and the body.
    <group ref={root} scale={scale} rotation={[0, dino ? DINO_TURN : 0, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Set opacity on every material under `root` (decorations keep their own base). */
export function setOpacity(root: { traverse: Group["traverse"] }, fade: number) {
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const base = (mesh.userData.baseOpacity as number | undefined) ?? 1;
    (mesh.material as Material).opacity = base * fade;
  });
}
