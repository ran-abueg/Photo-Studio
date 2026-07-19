"use client";

import { useEffect, useRef } from "react";
import { useCamera } from "@/hooks/useCamera";
import {
  useCaptureSequence,
  INTERVALS,
  type Interval,
} from "@/hooks/useCaptureSequence";
import type { useRoomChannel } from "@/hooks/useRoomChannel";
import { useDuoCaptureSync } from "@/hooks/useDuoCaptureSync";
import { captureDuoPhoto } from "@/lib/capture";
import { PHOTO_COUNT } from "@/lib/strip-layout";
import { CameraErrorPanel } from "@/components/booth/CameraError";
import { CountdownOverlay } from "@/components/booth/CountdownOverlay";
import { PhotoThumbRail } from "@/components/booth/PhotoThumbRail";

type Duo = ReturnType<typeof useDuoCaptureSync>;

export function DuoCameraStage({
  room,
  interval,
  onInterval,
  onDone,
}: {
  room: ReturnType<typeof useRoomChannel>;
  interval: Interval;
  onInterval: (i: Interval) => void;
  onDone: (mine: string[], theirs: string[]) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const duoRef = useRef<Duo | null>(null);

  const { state: camera, start: startCamera } = useCamera(videoRef);

  const sequence = useCaptureSequence(
    videoRef,
    (photos) => duoRef.current?.handleOwnComplete(photos),
    PHOTO_COUNT,
    {
      captureFn: captureDuoPhoto,
      onPhoto: (i, jpeg) => duoRef.current?.handleOwnPhoto(i, jpeg),
    },
  );

  const duo = useDuoCaptureSync(room, sequence);
  duoRef.current = duo;

  useEffect(() => {
    startCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // announce camera readiness via presence
  const { setReady } = room;
  useEffect(() => {
    setReady(camera.status === "ready");
    return () => setReady(false);
  }, [camera.status, setReady]);

  // hand the finished pair set up to the phase machine
  useEffect(() => {
    if (duo.sync.name === "done") {
      onDone(duo.sync.mine, duo.sync.theirs);
    }
  }, [duo.sync, onDone]);

  const seq = sequence.state;
  const busy =
    duo.sync.name === "syncing" ||
    duo.sync.name === "capturing" ||
    seq.running;
  const bothReady = camera.status === "ready" && room.partnerReady;
  const collecting = duo.sync.name === "collecting";
  const failed = duo.sync.name === "failed";

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-10 lg:flex-row lg:gap-12">
      {/* Stage */}
      <div className="relative w-full max-w-2xl">
        {/* Timer settings */}
        <div
          className={`mb-4 flex flex-wrap items-center gap-x-8 gap-y-3 transition-opacity ${
            busy ? "pointer-events-none opacity-30" : ""
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="exif text-neutral-500">timer</span>
            <div className="flex gap-1.5">
              {INTERVALS.map((s) => (
                <button
                  key={s}
                  onClick={() => onInterval(s)}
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
          <span className="exif text-neutral-500">
            portrait crop · both booths fire together
          </span>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden bg-darkroom-soft">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full -scale-x-100 object-cover"
          />
          {/* 2:3 portrait crop guide */}
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 border-x border-white/30"
            style={{ width: `${((2 / 3) * 3) / 4 * 100}%` }}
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

        {/* Status line */}
        <div className="mt-3 flex items-center justify-between">
          <span className="exif flex items-center gap-2 text-neutral-400">
            {failed ? (
              <>your partner&apos;s frames didn&apos;t arrive</>
            ) : collecting ? (
              <>
                <span className="animate-rec h-2 w-2 rounded-full bg-shutter" />
                waiting for partner&apos;s frames ·{" "}
                {duo.sync.name === "collecting" ? duo.sync.have : 0} of 4
              </>
            ) : busy ? (
              <>
                <span className="animate-rec h-2 w-2 rounded-full bg-shutter" />
                {duo.sync.name === "syncing"
                  ? "syncing booths…"
                  : `exposing frame ${Math.min(seq.photos.length + 1, 4)} of 4`}
              </>
            ) : bothReady ? (
              <>both booths ready · {interval}s countdown</>
            ) : (
              <>
                <span className="animate-rec h-2 w-2 rounded-full bg-neutral-500" />
                {camera.status !== "ready"
                  ? "waiting for your camera"
                  : "waiting for partner's camera"}
              </>
            )}
          </span>
          <span className="exif text-neutral-600">mirrored preview</span>
        </div>

        {failed && (
          <div className="mt-4 flex gap-3">
            <button
              onClick={duo.requestRetake}
              className="rounded-full bg-white px-6 py-2.5 font-medium text-neutral-900 transition-transform hover:scale-105"
            >
              Retake together
            </button>
          </div>
        )}
      </div>

      {/* Rails + shutter */}
      <div className="flex flex-col items-center gap-5 lg:gap-6">
        <div>
          <p className="exif mb-2 text-center text-neutral-500 lg:text-left">you</p>
          <PhotoThumbRail photos={seq.photos} />
        </div>
        <div>
          <p className="exif mb-2 text-center text-neutral-500 lg:text-left">
            your partner
          </p>
          <PhotoThumbRail photos={duo.partnerFrames} />
        </div>
        <button
          onClick={() => duo.trigger(interval)}
          disabled={!bothReady || busy || collecting || failed}
          aria-label="Start synchronized capture"
          className="group flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-white/60 transition-all enabled:hover:scale-105 disabled:opacity-30"
        >
          <span className="h-13 w-13 rounded-full bg-shutter transition-transform group-enabled:group-hover:scale-95" />
        </button>
      </div>
    </div>
  );
}
