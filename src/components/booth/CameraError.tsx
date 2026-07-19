"use client";

import type { CameraError } from "@/hooks/useCamera";

const COPY: Record<CameraError, { title: string; body: string }> = {
  denied: {
    title: "Camera access was blocked",
    body: "The booth needs your camera to shoot. Click the camera or padlock icon in your browser's address bar, allow camera access for this site, then try again.",
  },
  "not-found": {
    title: "No camera detected",
    body: "We couldn't find a camera on this device. Plug one in or switch to a device with a camera, then try again.",
  },
  busy: {
    title: "Your camera is in use",
    body: "Another app or tab is using the camera right now. Close it, then try again.",
  },
  "insecure-context": {
    title: "Camera needs a secure connection",
    body: "Browsers only allow camera access over HTTPS (or on localhost). Open this site via its https:// address and try again.",
  },
  unsupported: {
    title: "This browser can't access the camera",
    body: "Your browser doesn't support camera capture. Try a current version of Chrome, Edge, Firefox, or Safari.",
  },
  unknown: {
    title: "Something went wrong with the camera",
    body: "The camera couldn't start. Reload the page or try a different browser.",
  },
};

export function CameraErrorPanel({
  error,
  onRetry,
}: {
  error: CameraError;
  onRetry: () => void;
}) {
  const { title, body } = COPY[error];
  return (
    <div className="flex max-w-md flex-col items-center px-6 text-center">
      <span className="exif text-shutter">signal lost</span>
      <h2 className="mt-4 text-2xl font-semibold text-white">{title}</h2>
      <p className="mt-3 leading-relaxed text-neutral-400">{body}</p>
      <button
        onClick={onRetry}
        className="mt-8 rounded-full border border-white/40 px-6 py-2.5 font-medium text-white transition-colors hover:bg-white hover:text-neutral-900"
      >
        Try again
      </button>
    </div>
  );
}
