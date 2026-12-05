import { useGLTF } from "@react-three/drei";

/** Kenney "Cube Pets" (CC0). Files live in public/models/animals. */
export const PETS = [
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

/** Gobkit "Free Dinosaur Pack" (CC0). Files live in public/models/dinos. */
export const DINOS = [
  "trex",
  "triceratops",
  "stegosaurus",
  "ankylosaurus",
  "spinosaurus",
  "carnotaurus",
  "pachycephalosaurus",
  "oviraptor",
  "pterodactylus",
  "plesiosaurus",
] as const;

export const ANIMALS = [...PETS, ...DINOS] as const;

export type Animal = (typeof ANIMALS)[number];
export type Dino = (typeof DINOS)[number];

export const isDino = (animal: Animal): animal is Dino => (DINOS as readonly string[]).includes(animal);

export const animalUrl = (animal: Animal) =>
  isDino(animal) ? `/models/dinos/dino-${animal}.glb` : `/models/animals/animal-${animal}.glb`;

/** Happy animations shipped with every Cube Pets model (dinos map these to idle / walk). */
export const HAPPY_CLIPS = ["dance", "gesture-positive", "idle"] as const;

/**
 * Each dino has ONE baked track at 24 fps, split by frame range. Only the
 * friendly parts are used (no "attack" or "dead").
 */
export const DINO_CLIPS = { idle: [0, 29], walk: [90, 119] } as const;
export const DINO_FPS = 24;

export function preloadAnimals() {
  for (const a of ANIMALS) useGLTF.preload(animalUrl(a));
}
