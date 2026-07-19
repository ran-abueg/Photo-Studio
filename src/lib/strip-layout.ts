// Native design space for the 1x4 strip: 600x1800 (2"x6" at 300dpi).
// All editor node coordinates live in this space; the Stage is scaled for display
// and exported at pixelRatio to reach 1200x3600.

export const STRIP_W = 600;
export const STRIP_H = 1800;
export const EXPORT_W = 1200;

export const MARGIN = 30;
export const PHOTO_W = 540;
export const PHOTO_H = 405; // 4:3
export const GAP = 20;
export const FOOTER_H = 90;

export const PHOTO_COUNT = 4;

/** y offsets of the four photo slots: 30, 455, 880, 1305 */
export const PHOTO_SLOTS = Array.from({ length: PHOTO_COUNT }, (_, i) => ({
  x: MARGIN,
  y: MARGIN + i * (PHOTO_H + GAP),
  width: PHOTO_W,
  height: PHOTO_H,
}));

export const FOOTER_Y = STRIP_H - FOOTER_H;

/** Duo layout: each slot splits into left (self) and right (partner) halves. */
export const HALF_W = PHOTO_W / 2; // 270

export function duoHalves(slot: { x: number; y: number; width: number; height: number }) {
  return [
    { x: slot.x, y: slot.y, width: HALF_W, height: slot.height },
    { x: slot.x + HALF_W, y: slot.y, width: HALF_W, height: slot.height },
  ];
}
