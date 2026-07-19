"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRoomChannel } from "@/hooks/useRoomChannel";
import type { Interval } from "@/hooks/useCaptureSequence";
import { RoomLobby } from "./RoomLobby";
import { DuoCameraStage } from "./DuoCameraStage";
import { DuoReview } from "./DuoReview";
import { StripEditorLoader } from "@/components/editor/StripEditorLoader";
import { ThemeToggle } from "@/components/ThemeToggle";

type Phase =
  | { name: "booth" } // lobby or live capture, depending on room status
  | { name: "review"; mine: string[]; theirs: string[] }
  | { name: "edit"; mine: string[]; theirs: string[] };

export function DuoBoothPage({ code }: { code: string }) {
  const room = useRoomChannel(code);
  const [phase, setPhase] = useState<Phase>({ name: "booth" });
  const [interval, setInterval] = useState<Interval>(3);
  const [partnerGone, setPartnerGone] = useState(false);

  const { on, onPartnerLeave, send } = room;

  const handleDone = useCallback((mine: string[], theirs: string[]) => {
    setPhase({ name: "review", mine, theirs });
  }, []);

  // partner (or our own echo) asked for a retake while we're past capture
  useEffect(() => {
    const unsub = on("retake", () => setPhase({ name: "booth" }));
    return () => {
      unsub();
    };
  }, [on]);

  useEffect(() => {
    onPartnerLeave(() => setPartnerGone(true));
  }, [onPartnerLeave]);

  // once partner is back (or we return to booth), clear the notice
  useEffect(() => {
    if (room.status === "paired") setPartnerGone(false);
  }, [room.status]);

  const requestRetakeAll = useCallback(() => {
    send("retake", {});
    setPhase({ name: "booth" });
  }, [send]);

  const darkroom = phase.name !== "edit";

  return (
    <div
      className={`flex min-h-dvh flex-col ${
        darkroom ? "bg-darkroom text-white" : "bg-paper text-ink"
      }`}
    >
      <header
        className={`flex items-center justify-between border-b px-6 py-4 sm:px-10 ${
          darkroom ? "border-white/10" : "border-hairline"
        }`}
      >
        <Link href="/" className="exif">
          Striplight
        </Link>
        <div className="flex items-center gap-5">
          <span
            className={`exif ${darkroom ? "text-neutral-500" : "text-graphite"}`}
          >
            {phase.name === "booth" && "duo booth"}
            {phase.name === "review" && "contact sheet · duo"}
            {phase.name === "edit" && "finishing desk · duo"}
          </span>
          <ThemeToggle />
        </div>
      </header>

      {/* partner-left notice after capture (frames are already local) */}
      {partnerGone && phase.name !== "booth" && (
        <div className="border-b border-white/10 bg-darkroom-soft px-6 py-2 text-center dark:border-hairline">
          <span className="exif text-neutral-400">
            your partner left the room — your strip is safe here
          </span>
        </div>
      )}

      {phase.name === "booth" &&
        (room.status === "paired" ? (
          <DuoCameraStage
            room={room}
            interval={interval}
            onInterval={setInterval}
            onDone={handleDone}
          />
        ) : (
          <RoomLobby code={code} status={room.status} />
        ))}

      {phase.name === "review" && (
        <DuoReview
          mine={phase.mine}
          theirs={phase.theirs}
          onRetake={requestRetakeAll}
          onContinue={() =>
            setPhase({ name: "edit", mine: phase.mine, theirs: phase.theirs })
          }
        />
      )}

      {phase.name === "edit" && (
        <StripEditorLoader photos={phase.mine} partnerPhotos={phase.theirs} />
      )}
    </div>
  );
}
