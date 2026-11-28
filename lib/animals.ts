import { useGLTF } from "@react-three/drei";

/** Kenney "Cube Pets" (CC0). Files live in public/models/animals. */
export const ANIMALS = [
  "cat",
  "dog",
  "bunny",
  "chick",
  "cow",
  "pig",
  "panda",
  "penguin",
  "elephant",
  "koala",
] as const;

export type Animal = (typeof ANIMALS)[number];

export const animalUrl = (animal: Animal) => `/models/animals/animal-${animal}.glb`;

/** Happy animations shipped with every Cube Pets model. */
export const HAPPY_CLIPS = ["dance", "gesture-positive", "idle"] as const;

export function preloadAnimals() {
  for (const a of ANIMALS) useGLTF.preload(animalUrl(a));
}
