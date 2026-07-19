"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { CameraStage } from "./CameraStage";
import { ReviewStrip } from "./ReviewStrip";
import { StripEditorLoader } from "@/components/editor/StripEditorLoader";
import { ThemeToggle } from "@/components/ThemeToggle";

type Phase =
  | { name: "capture" }
  | { name: "review"; photos: string[] }
  | { name: "edit"; photos: string[] };

export function BoothPage() {
  const [phase, setPhase] = useState<Phase>({ name: "capture" });

  const handleCaptured = useCallback((photos: string[]) => {
    setPhase({ name: "review", photos });
  }, []);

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
          Photo Studio
        </Link>
        <div className="flex items-center gap-5">
          <span
            className={`exif ${darkroom ? "text-neutral-500" : "text-graphite"}`}
          >
            {phase.name === "capture" && "the booth"}
            {phase.name === "review" && "contact sheet"}
            {phase.name === "edit" && "finishing desk"}
          </span>
          <ThemeToggle />
        </div>
      </header>

      {phase.name === "capture" && (
        <CameraStage onComplete={handleCaptured} />
      )}

      {phase.name === "review" && (
        <ReviewStrip
          photos={phase.photos}
          onRetake={() => setPhase({ name: "capture" })}
          onContinue={() => setPhase({ name: "edit", photos: phase.photos })}
        />
      )}

      {phase.name === "edit" && <StripEditorLoader photos={phase.photos} />}
    </div>
  );
}
