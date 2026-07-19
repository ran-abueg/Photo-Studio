"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { capturePhoto } from "@/lib/capture";
import { PHOTO_COUNT } from "@/lib/strip-layout";

const COUNTDOWN_FROM = 3;
const TICK_MS = 1000;
const BETWEEN_SHOTS_MS = 1200;

export type SequenceState = {
  running: boolean;
  /** 3 → 2 → 1 while counting, null otherwise */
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

export function useCaptureSequence(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  onComplete: (photos: string[]) => void,
) {
  const [state, setState] = useState<SequenceState>(IDLE);
  const timersRef = useRef<number[]>([]);
  const cancelledRef = useRef(false);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    clearTimers();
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

  const start = useCallback(async () => {
    cancelledRef.current = false;
    const photos: string[] = [];
    setState({ ...IDLE, running: true });

    for (let shot = 0; shot < PHOTO_COUNT; shot++) {
      for (let count = COUNTDOWN_FROM; count >= 1; count--) {
        if (cancelledRef.current) return;
        setState((s) => ({ ...s, count }));
        await wait(TICK_MS);
      }
      if (cancelledRef.current) return;

      const video = videoRef.current;
      if (!video) return;
      const photo = capturePhoto(video);
      photos.push(photo);
      setState((s) => ({ ...s, count: null, flash: true, photos: [...photos] }));

      await wait(450);
      if (cancelledRef.current) return;
      setState((s) => ({ ...s, flash: false }));

      if (shot < PHOTO_COUNT - 1) {
        await wait(BETWEEN_SHOTS_MS);
        if (cancelledRef.current) return;
      }
    }

    setState((s) => ({ ...s, running: false }));
    onComplete(photos);
  }, [videoRef, onComplete, wait]);

  // Abort if the tab is backgrounded mid-sequence — timers drift and the
  // video element may deliver stale frames.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && timersRef.current.length > 0) cancel();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, start, cancel };
}
