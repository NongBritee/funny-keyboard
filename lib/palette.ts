/** Bright, friendly pastel colors used for the background and pop-ups. */
export const BACKGROUND = "#fdf3e7";

export const POP_COLORS = [
  "#ff8fab", // pink
  "#ffc75f", // sunny yellow
  "#7bdff2", // sky blue
  "#b2f7ef", // mint
  "#cdb4db", // lavender
  "#ffb5a7", // peach
  "#90e0a0", // leaf green
];

export function randomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
