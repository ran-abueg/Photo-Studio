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
  /** index of the single frame being retaken, or null */
  const [retake, setRetake] = useState<number | null>(null);

  const handleCaptured = useCallback((photos: string[]) => {
    setPhase({ name: "review", photos });
  }, []);

  const handleRetaken = useCallback(
    ([photo]: string[]) => {
      setPhase((p) => {
        if (p.name === "capture" || retake === null) return p;
        return {
          ...p,
          photos: p.photos.map((old, i) => (i === retake ? photo : old)),
        };
      });
      setRetake(null);
    },
    [retake],
  );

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
          onRetakeFrame={setRetake}
          onContinue={() => setPhase({ name: "edit", photos: phase.photos })}
        />
      )}

      {phase.name === "edit" && (
        <StripEditorLoader photos={phase.photos} onRetakeFrame={setRetake} />
      )}

      {/* Single-frame retake overlay — the screen below stays mounted so
          editor state (filters, stickers, text) survives the retake. */}
      {retake !== null && phase.name !== "capture" && (
        <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-darkroom text-white">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 sm:px-10">
            <span className="exif flex items-center gap-2">
              <span className="animate-rec h-2 w-2 rounded-full bg-shutter" />
              retaking frame 0{retake + 1}
            </span>
            <button
              onClick={() => setRetake(null)}
              className="rounded-full border border-white/30 px-4 py-1.5 text-sm text-white transition-colors hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
          <CameraStage shots={1} onComplete={handleRetaken} />
        </div>
      )}
    </div>
  );
}
