"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseRealtime } from "@/lib/supabase-realtime";

export type RoomStatus =
  | "connecting"
  | "waiting" // subscribed, alone in the room
  | "paired" // both partners present
  | "full" // two others already present — we're the third wheel
  | "disconnected";

export type RoomEvents = {
  start: { sid: string; interval: number; from: string };
  frame: { sid: string; index: number; jpeg: string; from: string };
  "frame-request": { sid: string; need: number[]; from: string };
  abort: { sid: string; reason: string; from: string };
  retake: { from: string };
};

type PresenceMeta = {
  clientId: string;
  joinedAt: number;
  ready: boolean;
  /** heartbeat timestamp — entries that stop beating are ghosts */
  at: number;
};

const HEARTBEAT_MS = 20_000;
/** presence entries older than this are dead connections awaiting server cleanup */
const STALE_MS = 50_000;

function getClientId(): string {
  const KEY = "striplight-client-id";
  let id = sessionStorage.getItem(KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2, 14);
    sessionStorage.setItem(KEY, id);
  }
  return id;
}

export function useRoomChannel(code: string) {
  const [status, setStatus] = useState<RoomStatus>("connecting");
  const [partnerReady, setPartnerReady] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const clientIdRef = useRef<string>("");
  const readyRef = useRef(false);
  const joinedAtRef = useRef(0);
  const handlersRef = useRef<{
    [K in keyof RoomEvents]?: Set<(payload: RoomEvents[K]) => void>;
  }>({});
  const onPartnerLeaveRef = useRef<(() => void) | null>(null);

  /** register a broadcast handler; returns an unsubscribe fn */
  const on = useCallback(
    <K extends keyof RoomEvents>(
      event: K,
      handler: (payload: RoomEvents[K]) => void,
    ) => {
      const set = (handlersRef.current[event] ??= new Set() as never);
      set.add(handler as never);
      return () => set.delete(handler as never);
    },
    [],
  );

  const onPartnerLeave = useCallback((handler: () => void) => {
    onPartnerLeaveRef.current = handler;
  }, []);

  const send = useCallback(
    <K extends keyof RoomEvents>(
      event: K,
      payload: Omit<RoomEvents[K], "from">,
    ) => {
      channelRef.current?.send({
        type: "broadcast",
        event,
        payload: { ...payload, from: clientIdRef.current },
      });
    },
    [],
  );

  /** flip our presence "ready" flag (camera up); no-op if unchanged */
  const setReady = useCallback((ready: boolean) => {
    if (readyRef.current === ready) return;
    readyRef.current = ready;
    const ch = channelRef.current;
    if (ch && joinedAtRef.current) {
      ch.track({
        clientId: clientIdRef.current,
        joinedAt: joinedAtRef.current,
        ready,
        at: Date.now(),
      } satisfies PresenceMeta);
    }
  }, []);

  useEffect(() => {
    clientIdRef.current = getClientId();
    let supabase;
    try {
      supabase = getSupabaseRealtime();
    } catch {
      setStatus("disconnected");
      return;
    }

    const channel = supabase.channel(`room:${code}`, {
      config: {
        broadcast: { self: true, ack: true },
        presence: { key: clientIdRef.current },
      },
    });
    channelRef.current = channel;
    let tracked = false;

    // A re-track APPENDS a new meta under the same presence key rather than
    // replacing it, so the freshest state is the LAST element per key. Ghost
    // connections (StrictMode double-mount, reconnects) share the key too.
    const others = (): PresenceMeta[] =>
      Object.values(channel.presenceState<PresenceMeta>())
        .map((metas) => metas[metas.length - 1])
        .filter(
          (m) =>
            Boolean(m?.clientId) &&
            m.clientId !== clientIdRef.current &&
            // ignore ghosts: dead connections linger until the server's
            // heartbeat timeout, but they stop refreshing `at`
            Date.now() - (m.at ?? 0) < STALE_MS,
        );

    const syncFromPresence = () => {
      if (!tracked) return;
      const rest = others();

      // self-heal: if the room's view of us is stale (a ghost connection's
      // leave can clobber a re-track), push our real state again
      const myMetas =
        channel.presenceState<PresenceMeta>()[clientIdRef.current] ?? [];
      const advertised = myMetas[myMetas.length - 1];
      if (advertised && Boolean(advertised.ready) !== readyRef.current) {
        channel.track({
          clientId: clientIdRef.current,
          joinedAt: joinedAtRef.current,
          ready: readyRef.current,
          at: Date.now(),
        } satisfies PresenceMeta);
      }

      // join race: 3 present → the newest member bows out
      const mine: PresenceMeta = {
        clientId: clientIdRef.current,
        joinedAt: joinedAtRef.current,
        ready: readyRef.current,
        at: Date.now(),
      };
      if (rest.length >= 2) {
        const all = [...rest, mine].sort(
          (a, b) => a.joinedAt - b.joinedAt || a.clientId.localeCompare(b.clientId),
        );
        if (all[all.length - 1].clientId === mine.clientId) {
          tracked = false;
          bouncedFull = true;
          channel.untrack();
          setStatus("full");
          return;
        }
      }

      const partner = rest[0];
      setPartnerReady(Boolean(partner?.ready));
      setStatus((prev) => {
        const next = partner ? "paired" : "waiting";
        if (prev === "paired" && next === "waiting") {
          onPartnerLeaveRef.current?.();
        }
        return next;
      });
    };

    (Object.keys({
      start: 0,
      frame: 0,
      "frame-request": 0,
      abort: 0,
      retake: 0,
    }) as (keyof RoomEvents)[]).forEach((event) => {
      channel.on("broadcast", { event }, ({ payload }) => {
        handlersRef.current[event]?.forEach((h) => h(payload as never));
      });
    });

    // Presence state only lands with the first `sync` event (not at
    // SUBSCRIBED), so the room-full check and our own track() live there.
    let firstSync = true;
    let bouncedFull = false;
    channel
      .on("presence", { event: "sync" }, () => {
        if (firstSync) {
          firstSync = false;
          if (others().length >= 2) {
            bouncedFull = true;
            setStatus("full");
            return;
          }
          joinedAtRef.current = Date.now();
          tracked = true;
          channel.track({
            clientId: clientIdRef.current,
            joinedAt: joinedAtRef.current,
            ready: readyRef.current,
            at: Date.now(),
          } satisfies PresenceMeta);
          setPartnerReady(Boolean(others()[0]?.ready));
          setStatus(others().length ? "paired" : "waiting");
          return;
        }
        syncFromPresence();
      })
      .subscribe((state) => {
        if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus("disconnected");
        }
      });

    // Heartbeat: refresh our `at` stamp so we never look like a ghost, and
    // if we were bounced as "full", retry once the ghosts have gone stale.
    const heartbeat = window.setInterval(() => {
      if (tracked) {
        channel.track({
          clientId: clientIdRef.current,
          joinedAt: joinedAtRef.current,
          ready: readyRef.current,
          at: Date.now(),
        } satisfies PresenceMeta);
      } else if (bouncedFull && others().length < 2) {
        bouncedFull = false;
        joinedAtRef.current = Date.now();
        tracked = true;
        channel.track({
          clientId: clientIdRef.current,
          joinedAt: joinedAtRef.current,
          ready: readyRef.current,
          at: Date.now(),
        } satisfies PresenceMeta);
        setPartnerReady(Boolean(others()[0]?.ready));
        setStatus(others().length ? "paired" : "waiting");
      }
    }, HEARTBEAT_MS);

    // Leave cleanly on refresh/navigation so the room frees up immediately
    // instead of waiting for the server's presence timeout.
    const onPageHide = () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.clearInterval(heartbeat);
      window.removeEventListener("pagehide", onPageHide);
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [code]);

  // stable object identity — only changes when status/partnerReady change,
  // so consumers can safely depend on `room` in effects
  return useMemo(
    () => ({
      status,
      partnerReady,
      clientId: clientIdRef,
      on,
      onPartnerLeave,
      send,
      setReady,
    }),
    [status, partnerReady, on, onPartnerLeave, send, setReady],
  );
}
