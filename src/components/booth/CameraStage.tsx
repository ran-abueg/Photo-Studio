"use client";

import { useCallback, useEffect, useRef } from "react";
import { useCamera } from "@/hooks/useCamera";
import { useCaptureSequence } from "@/hooks/useCaptureSequence";
import { CameraErrorPanel } from "./CameraError";
import { CountdownOverlay } from "./CountdownOverlay";
import { PhotoThumbRail } from "./PhotoThumbRail";

export function CameraStage({
  onComplete,
}: {
  onComplete: (photos: string[]) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { state: camera, start: startCamera, stop: stopCamera } =
    useCamera(videoRef);

  const handleComplete = useCallback(
    (photos: string[]) => {
      stopCamera();
      onComplete(photos);
    },
    [stopCamera, onComplete],
  );

  const { state: seq, start: startSequence } = useCaptureSequence(
    videoRef,
    handleComplete,
  );

  useEffect(() => {
    startCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const capturing = seq.running;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-10 lg:flex-row lg:gap-12">
      {/* Stage */}
      <div className="relative w-full max-w-2xl">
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
            {capturing ? (
              <>
                <span className="animate-rec h-2 w-2 rounded-full bg-shutter" />
                exposing frame {Math.min(seq.photos.length + 1, 4)} of 4
              </>
            ) : (
              <>4 frames · 3s countdown</>
            )}
          </span>
          <span className="exif text-neutral-600">mirrored preview</span>
        </div>
      </div>

      {/* Rail + shutter */}
      <div className="flex flex-row items-center gap-8 lg:flex-col">
        <PhotoThumbRail photos={seq.photos} />
        <button
          onClick={startSequence}
          disabled={camera.status !== "ready" || capturing}
          aria-label="Start capture"
          className="group flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-white/60 transition-all enabled:hover:scale-105 disabled:opacity-30"
        >
          <span className="h-13 w-13 rounded-full bg-shutter transition-transform group-enabled:group-hover:scale-95" />
        </button>
      </div>
    </div>
  );
}
