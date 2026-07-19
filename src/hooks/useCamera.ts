"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CameraError =
  | "insecure-context"
  | "unsupported"
  | "denied"
  | "not-found"
  | "busy"
  | "unknown";

export type CameraState =
  | { status: "idle" }
  | { status: "requesting" }
  | { status: "ready" }
  | { status: "error"; error: CameraError };

function mapError(err: unknown): CameraError {
  if (err instanceof DOMException) {
    switch (err.name) {
      case "NotAllowedError":
      case "SecurityError":
        return "denied";
      case "NotFoundError":
      case "OverconstrainedError":
        return "not-found";
      case "NotReadableError":
      case "AbortError":
        return "busy";
    }
  }
  return "unknown";
}

export function useCamera(videoRef: React.RefObject<HTMLVideoElement | null>) {
  const [state, setState] = useState<CameraState>({ status: "idle" });
  const streamRef = useRef<MediaStream | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setState({ status: "error", error: "insecure-context" });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setState({ status: "error", error: "unsupported" });
      return;
    }
    setState({ status: "requesting" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setState({ status: "ready" });
    } catch (err) {
      setState({ status: "error", error: mapError(err) });
    }
  }, [videoRef]);

  useEffect(() => stop, [stop]);

  return { state, start, stop };
}
