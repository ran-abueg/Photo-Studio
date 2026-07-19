// Grab a frame from the live <video>, center-cropped to 4:3 and mirrored to
// match the preview, at 1080x810 (2x the 540x405 strip slot).

const CAPTURE_W = 1080;
const CAPTURE_H = 810;

export function capturePhoto(video: HTMLVideoElement): string {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) throw new Error("Video has no frames yet");

  // Largest 4:3 rect inside the source, centered.
  let sw = vw;
  let sh = (vw * 3) / 4;
  if (sh > vh) {
    sh = vh;
    sw = (vh * 4) / 3;
  }
  const sx = (vw - sw) / 2;
  const sy = (vh - sh) / 2;

  const canvas = document.createElement("canvas");
  canvas.width = CAPTURE_W;
  canvas.height = CAPTURE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D not supported");

  ctx.translate(CAPTURE_W, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, CAPTURE_W, CAPTURE_H);

  return canvas.toDataURL("image/jpeg", 0.92);
}
