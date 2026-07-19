"use client";

import { useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import type { RoomStatus } from "@/hooks/useRoomChannel";

export function RoomLobby({
  code,
  status,
}: {
  code: string;
  status: RoomStatus;
}) {
  const [copied, setCopied] = useState(false);
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/room/${code}`
      : `/room/${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // input stays selectable
    }
  };

  if (status === "full") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <span className="exif text-shutter">no vacancy</span>
        <h1 className="mt-4 text-3xl font-semibold text-white">
          This booth is taken
        </h1>
        <p className="mt-3 max-w-sm leading-relaxed text-neutral-400">
          Two people are already inside. Open your own room and invite someone
          special.
        </p>
        <Link
          href="/room"
          className="mt-8 rounded-full bg-white px-7 py-3 font-semibold text-neutral-900 transition-transform hover:scale-105"
        >
          Open a new room
        </Link>
      </div>
    );
  }

  if (status === "disconnected") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <span className="exif text-shutter">signal lost</span>
        <h1 className="mt-4 text-3xl font-semibold text-white">
          Couldn&apos;t reach the room
        </h1>
        <p className="mt-3 max-w-sm leading-relaxed text-neutral-400">
          Check your connection and reload the page to try again.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-10 text-center lg:flex-row lg:gap-16 lg:text-left">
      <div className="rounded-lg bg-white p-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
        <QRCodeSVG value={url} size={180} marginSize={0} aria-label="QR code for this room" />
      </div>

      <div className="flex max-w-md flex-col items-center lg:items-start">
        <span className="exif flex items-center gap-2 text-neutral-400">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "connecting"
                ? "animate-rec bg-neutral-500"
                : "animate-rec bg-shutter"
            }`}
          />
          {status === "connecting" && "connecting…"}
          {status === "waiting" && "waiting for your partner"}
        </span>
        <h1 className="mt-3 text-3xl font-semibold text-white">
          Two places, one strip
        </h1>
        <p className="mt-3 leading-relaxed text-neutral-400">
          Send this link (or have them scan the code). When you&apos;re both
          in, either of you fires the shutter and the booth counts you both
          down together.
        </p>
        <div className="mt-6 flex w-full gap-2">
          <input
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="w-full rounded-full border border-white/20 bg-transparent px-4 py-2.5 text-sm text-white"
          />
          <button
            onClick={copy}
            className="shrink-0 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-neutral-900 transition-transform hover:scale-105"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
}
