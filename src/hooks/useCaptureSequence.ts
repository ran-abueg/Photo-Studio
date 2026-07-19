"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { capturePhoto } from "@/lib/capture";
import { PHOTO_COUNT } from "@/lib/strip-layout";

const TICK_MS = 1000;
const BETWEEN_SHOTS_MS = 1200;
const FLASH_MS = 450;

export type CaptureMode = "auto" | "manual";
export const INTERVALS = [3, 5, 10, 15] as const;
export type Interval = (typeof INTERVALS)[number];

export type SequenceState = {
  running: boolean;
  /** countdown value while counting (auto mode), null otherwise */
  count: number | null;
  /** brief true at the capture instant, drives the flash overlay */
  flash: boolean;
  photos: string[];
};

const IDLE: SequenceState = {
  running: false,
  count: null,
  flash: false,
  photos: [],
};

export type CaptureOptions = {
  /** frame grabber; defaults to the solo 4:3 capturePhoto */
  captureFn?: (video: HTMLVideoElement) => string;
  /** fired at each capture instant (duo broadcasts frames live) */
  onPhoto?: (index: number, dataUrl: string) => void;
};

export function useCaptureSequence(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  onComplete: (photos: string[]) => void,
  shots: number = PHOTO_COUNT,
  options: CaptureOptions = {},
) {
  const { captureFn = capturePhoto, onPhoto } = options;
  const [state, setState] = useState<SequenceState>(IDLE);
  const timersRef = useRef<number[]>([]);
  const cancelledRef = useRef(false);
  const activeRef = useRef(false);
  const manualPhotosRef = useRef<string[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    activeRef.current = false;
    clearTimers();
    manualPhotosRef.current = [];
    setState(IDLE);
  }, [clearTimers]);

  const wait = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timersRef.current.push(id);
      }),
    [],
  );

  /** Auto mode: countdown `interval` seconds before each of the 4 shots. */
  const start = useCallback(
    async (interval: Interval) => {
      cancelledRef.current = false;
      activeRef.current = true;
      const photos: string[] = [];
      setState({ ...IDLE, running: true });

      for (let shot = 0; shot < shots; shot++) {
        for (let count = interval; count >= 1; count--) {
          if (cancelledRef.current) return;
          setState((s) => ({ ...s, count }));
          await wait(TICK_MS);
        }
        if (cancelledRef.current) return;

        const video = videoRef.current;
        if (!video) return;
        const photo = captureFn(video);
        photos.push(photo);
        onPhoto?.(shot, photo);
        setState((s) => ({
          ...s,
          count: null,
          flash: true,
          photos: [...photos],
        }));

        await wait(FLASH_MS);
        if (cancelledRef.current) return;
        setState((s) => ({ ...s, flash: false }));

        if (shot < shots - 1) {
          await wait(BETWEEN_SHOTS_MS);
          if (cancelledRef.current) return;
        }
      }

      activeRef.current = false;
      setState((s) => ({ ...s, running: false }));
      onComplete(photos);
    },
    [videoRef, onComplete, wait, shots, captureFn, onPhoto],
  );

  /** Manual mode: each call captures one frame immediately; completes at 4. */
  const captureOne = useCallback(async () => {
    const video = videoRef.current;
    if (!video || manualPhotosRef.current.length >= shots) return;
    cancelledRef.current = false;

    const photo = captureFn(video);
    manualPhotosRef.current = [...manualPhotosRef.current, photo];
    const photos = manualPhotosRef.current;
    onPhoto?.(photos.length - 1, photo);
    setState((s) => ({ ...s, running: true, flash: true, photos }));

    await wait(FLASH_MS);
    if (cancelledRef.current) return;
    setState((s) => ({ ...s, flash: false }));

    if (photos.length >= shots) {
      await wait(300);
      if (cancelledRef.current) return;
      manualPhotosRef.current = [];
      setState((s) => ({ ...s, running: false }));
      onComplete(photos);
    }
  }, [videoRef, onComplete, wait, shots, captureFn, onPhoto]);

  // Abort if the tab is backgrounded mid-sequence — timers drift and the
  // video element may deliver stale frames.
  useEffect(() => {
    const onVisibility = () => {
      // only abort an actively counting/flashing sequence — switching tabs
      // between manual shots must not throw photos away
      if (document.hidden && activeRef.current) cancel();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, start, captureOne, cancel };
}
