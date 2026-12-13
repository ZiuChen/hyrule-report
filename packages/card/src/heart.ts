/** 7x6 pixel heart, same grid in the DOM and on canvas. */
export const HEART_PIXELS: readonly [number, number][] = [
  [1, 0], [2, 0], [4, 0], [5, 0],
  [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1],
  [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2],
  [1, 3], [2, 3], [3, 3], [4, 3], [5, 3],
  [2, 4], [3, 4], [4, 4],
  [3, 5]
]

export const HEART_W = 7
export const HEART_H = 6

/** Single SVG path for the 7x6 grid (units = pixels), scaled by the caller. */
export function heartPath(): string {
  return HEART_PIXELS.map(([x, y]) => "M" + x + " " + y + "h1v1h-1z").join("")
}
