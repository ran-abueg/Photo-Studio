"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { useRoomChannel } from "./useRoomChannel";
import type { useCaptureSequence, Interval } from "./useCaptureSequence";
import { PHOTO_COUNT } from "@/lib/strip-layout";

type Room = ReturnType<typeof useRoomChannel>;
type Sequence = ReturnType<typeof useCaptureSequence>;

export type DuoSyncState =
  | { name: "idle" }
  | { name: "syncing" } // pressed shutter, waiting for server echo
  | { name: "capturing" }
  | { name: "collecting"; have: number } // own shots done, partner frames missing
  | { name: "failed" } // partner frames never arrived
  | { name: "done"; mine: string[]; theirs: string[] };

const ECHO_TIMEOUT_MS = 2000;
const RESEND_AT_MS = [3000, 6000, 9000];
const FAIL_AT_MS = 15000;

export function useDuoCaptureSync(room: Room, sequence: Sequence) {
  const [sync, setSync] = useState<DuoSyncState>({ name: "idle" });
  const sidRef = useRef<string | null>(null);
  const mineRef = useRef<string[]>([]);
  const theirsRef = useRef<(string | undefined)[]>([]);
  const timersRef = useRef<number[]>([]);
  const echoTimerRef = useRef<number | null>(null);

  const { on, send } = room;
  const { start: startSequence, cancel: cancelSequence } = sequence;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    if (echoTimerRef.current) {
      window.clearTimeout(echoTimerRef.current);
      echoTimerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    cancelSequence();
    sidRef.current = null;
    mineRef.current = [];
    theirsRef.current = [];
    setSync({ name: "idle" });
  }, [clearTimers, cancelSequence]);

  const maybeFinish = useCallback(() => {
    const mine = mineRef.current;
    const theirs = theirsRef.current;
    if (mine.length < PHOTO_COUNT) return;
    const have = theirs.filter(Boolean).length;
    if (have >= PHOTO_COUNT) {
      clearTimers();
      setSync({ name: "done", mine, theirs: theirs as string[] });
    } else {
      setSync({ name: "collecting", have });
    }
  }, [clearTimers]);

  /** own sequence finished → collect partner frames or finish */
  const handleOwnComplete = useCallback(
    (photos: string[]) => {
      mineRef.current = photos;
      maybeFinish();
      if (theirsRef.current.filter(Boolean).length < PHOTO_COUNT) {
        // resend loop for missing partner frames
        RESEND_AT_MS.forEach((ms) => {
          const id = window.setTimeout(() => {
            const sid = sidRef.current;
            if (!sid) return;
            const need = Array.from({ length: PHOTO_COUNT }, (_, i) => i).filter(
              (i) => !theirsRef.current[i],
            );
            if (need.length) send("frame-request", { sid, need });
          }, ms);
          timersRef.current.push(id);
        });
        const failId = window.setTimeout(() => {
          if (theirsRef.current.filter(Boolean).length < PHOTO_COUNT) {
            setSync({ name: "failed" });
          }
        }, FAIL_AT_MS);
        timersRef.current.push(failId);
      }
    },
    [maybeFinish, send],
  );

  /** broadcast each of our frames the moment it's captured */
  const handleOwnPhoto = useCallback(
    (index: number, jpeg: string) => {
      const sid = sidRef.current;
      if (sid) send("frame", { sid, index, jpeg });
    },
    [send],
  );

  /** shutter pressed locally → broadcast start; countdown begins on echo */
  const trigger = useCallback(
    (interval: Interval) => {
      const sid = Math.random().toString(36).slice(2, 10);
      setSync({ name: "syncing" });
      send("start", { sid, interval });
      echoTimerRef.current = window.setTimeout(() => {
        // our own echo never came back — connection hiccup
        setSync({ name: "idle" });
      }, ECHO_TIMEOUT_MS);
    },
    [send],
  );

  const abort = useCallback(
    (reason: string) => {
      const sid = sidRef.current;
      if (sid) send("abort", { sid, reason });
      reset();
    },
    [send, reset],
  );

  const requestRetake = useCallback(() => {
    send("retake", {});
    reset();
  }, [send, reset]);

  // wire broadcast handlers (unsubscribed on unmount)
  useEffect(() => {
    const subs: (() => void)[] = [];
    subs.push(on("start", ({ sid, interval }) => {
      // both sides (including the presser via self-echo) start here
      if (sidRef.current === sid) return;
      if (echoTimerRef.current) {
        window.clearTimeout(echoTimerRef.current);
        echoTimerRef.current = null;
      }
      clearTimers();
      sidRef.current = sid;
      mineRef.current = [];
      theirsRef.current = [];
      setSync({ name: "capturing" });
      startSequence(interval as Interval);
    }));

    subs.push(on("frame", ({ sid, index, jpeg, from }) => {
      if (from === room.clientId.current) return;
      if (sid !== sidRef.current) return;
      theirsRef.current[index] = jpeg;
      // re-render for the partner rail + finish check
      setSync((s) =>
        s.name === "collecting"
          ? { name: "collecting", have: theirsRef.current.filter(Boolean).length }
          : { ...s },
      );
      maybeFinish();
    }));

    subs.push(on("frame-request", ({ sid, need, from }) => {
      if (from === room.clientId.current) return;
      if (sid !== sidRef.current) return;
      need.forEach((i) => {
        const jpeg = mineRef.current[i];
        if (jpeg) send("frame", { sid, index: i, jpeg });
      });
    }));

    subs.push(on("abort", ({ from }) => {
      if (from === room.clientId.current) return;
      reset();
    }));

    subs.push(on("retake", ({ from }) => {
      if (from === room.clientId.current) return;
      reset();
    }));

    return () => subs.forEach((unsub) => unsub());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, send, startSequence, clearTimers, reset, maybeFinish]);

  /** partner's frames so far (sparse — index = frame number), for the rail */
  const partnerFrames = [...theirsRef.current] as string[];

  return {
    sync,
    trigger,
    abort,
    requestRetake,
    reset,
    handleOwnComplete,
    handleOwnPhoto,
    partnerFrames,
  };
}
