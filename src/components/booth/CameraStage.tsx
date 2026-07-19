"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCamera } from "@/hooks/useCamera";
import {
  useCaptureSequence,
  INTERVALS,
  type CaptureMode,
  type Interval,
} from "@/hooks/useCaptureSequence";
import { PHOTO_COUNT } from "@/lib/strip-layout";
import { CameraErrorPanel } from "./CameraError";
import { CountdownOverlay } from "./CountdownOverlay";
import { PhotoThumbRail } from "./PhotoThumbRail";

export function CameraStage({
  onComplete,
  shots = PHOTO_COUNT,
}: {
  onComplete: (photos: string[]) => void;
  shots?: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<CaptureMode>("auto");
  const [interval, setInterval] = useState<Interval>(3);

  const { state: camera, start: startCamera, stop: stopCamera } =
    useCamera(videoRef);

  const handleComplete = useCallback(
    (photos: string[]) => {
      stopCamera();
      onComplete(photos);
    },
    [stopCamera, onComplete],
  );

  const { state: seq, start: startSequence, captureOne } = useCaptureSequence(
    videoRef,
    handleComplete,
    shots,
  );

  useEffect(() => {
    startCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const busy = seq.running;
  const started = busy || seq.photos.length > 0;
  const nextFrame = Math.min(seq.photos.length + 1, shots);

  const handleShutter = () => {
    if (mode === "auto") {
      startSequence(interval);
    } else {
      captureOne();
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-10 lg:flex-row lg:gap-12">
      {/* Stage */}
      <div className="relative w-full max-w-2xl">
        {/* Capture settings — hidden once a session is underway */}
        <div
          className={`mb-4 flex flex-wrap items-center gap-x-8 gap-y-3 transition-opacity ${
            started ? "pointer-events-none opacity-30" : ""
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="exif text-neutral-500">shutter</span>
            <div className="flex rounded-full border border-white/20 p-0.5">
              {(["auto", "manual"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-full px-4 py-1 text-sm capitalize transition-colors ${
                    mode === m
                      ? "bg-white text-neutral-900"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {mode === "auto" && (
            <div className="flex items-center gap-3">
              <span className="exif text-neutral-500">timer</span>
              <div className="flex gap-1.5">
                {INTERVALS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setInterval(s)}
                    className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                      interval === s
                        ? "border-white bg-white text-neutral-900"
                        : "border-white/20 text-neutral-400 hover:text-white"
                    }`}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden bg-darkroom-soft">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full -scale-x-100 object-cover"
          />
          <CountdownOverlay count={seq.count} flash={seq.flash} />

          {camera.status === "error" && (
            <div className="absolute inset-0 flex items-center justify-center bg-darkroom">
              <CameraErrorPanel error={camera.error} onRetry={startCamera} />
            </div>
          )}
          {camera.status === "requesting" && (
            <div className="absolute inset-0 flex items-center justify-center bg-darkroom">
              <span className="exif animate-rec text-neutral-400">
                waiting for camera…
              </span>
            </div>
          )}
        </div>

        {/* Status line under the stage */}
        <div className="mt-3 flex items-center justify-between">
          <span className="exif flex items-center gap-2 text-neutral-400">
            {started ? (
              <>
                <span className="animate-rec h-2 w-2 rounded-full bg-shutter" />
                {mode === "auto"
                  ? `exposing frame ${nextFrame} of ${shots}`
                  : `frame ${nextFrame} of ${shots} — press the shutter`}
              </>
            ) : mode === "auto" ? (
              <>{shots} frame{shots > 1 ? "s" : ""} · {interval}s countdown{shots > 1 ? " each" : ""}</>
            ) : (
              <>{shots} frame{shots > 1 ? "s" : ""} · you fire the shutter</>
            )}
          </span>
          <span className="exif text-neutral-600">mirrored preview</span>
        </div>
      </div>

      {/* Rail + shutter */}
      <div className="flex flex-col items-center gap-6 lg:gap-8">
        <PhotoThumbRail photos={seq.photos} count={shots} />
        <button
          onClick={handleShutter}
          disabled={
            camera.status !== "ready" || (mode === "auto" ? busy : seq.flash)
          }
          aria-label={
            mode === "auto" ? "Start capture" : "Take photo"
          }
          className="group flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-white/60 transition-all enabled:hover:scale-105 disabled:opacity-30"
        >
          <span className="h-13 w-13 rounded-full bg-shutter transition-transform group-enabled:group-hover:scale-95" />
        </button>
      </div>
    </div>
  );
}
