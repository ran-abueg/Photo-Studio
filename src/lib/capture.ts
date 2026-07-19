// Frame grabs from the live <video>, center-cropped and mirrored to match
// the preview.

function grabFrame(
  video: HTMLVideoElement,
  aspectW: number,
  aspectH: number,
  outW: number,
  outH: number,
  quality: number,
): string {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) throw new Error("Video has no frames yet");

  // Largest aspectW:aspectH rect inside the source, centered.
  let sw = vw;
  let sh = (vw * aspectH) / aspectW;
  if (sh > vh) {
    sh = vh;
    sw = (vh * aspectW) / aspectH;
  }
  const sx = (vw - sw) / 2;
  const sy = (vh - sh) / 2;

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D not supported");

  ctx.translate(outW, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);

  return canvas.toDataURL("image/jpeg", quality);
}

/** Solo booth: 4:3 at 1080x810 (2x the 540x405 strip slot). */
export function capturePhoto(video: HTMLVideoElement): string {
  return grabFrame(video, 4, 3, 1080, 810, 0.92);
}

/**
 * Duo booth: 2:3 portrait at 540x810 — exactly the exported half-slot
 * (270x405 @2x). Small enough (~35-70KB JPEG) to broadcast over Realtime.
 */
export function captureDuoPhoto(video: HTMLVideoElement): string {
  return grabFrame(video, 2, 3, 540, 810, 0.85);
}
