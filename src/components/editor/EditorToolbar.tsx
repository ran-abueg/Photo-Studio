"use client";

import { FILTER_PRESETS } from "@/lib/filters";
import { STRIP_THEMES } from "@/lib/themes";
import { STICKERS } from "@/lib/elements";

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-hairline pt-5">
      <h2 className="exif mb-3 text-graphite">{label}</h2>
      {children}
    </section>
  );
}

export function EditorToolbar({
  onRetakeFrame,
  presetId,
  onPreset,
  themeId,
  onTheme,
  customBg,
  onCustomBg,
  onAddSticker,
  onAddText,
  hasSelection,
  onDeleteSelected,
  onDownload,
  onShare,
  sharing,
  shareError,
}: {
  onRetakeFrame?: (index: number) => void;
  presetId: string;
  onPreset: (id: string) => void;
  themeId: string;
  onTheme: (id: string) => void;
  customBg: string;
  onCustomBg: (color: string) => void;
  onAddSticker: (emoji: string) => void;
  onAddText: () => void;
  hasSelection: boolean;
  onDeleteSelected: () => void;
  onDownload: () => void;
  onShare: () => void;
  sharing: boolean;
  shareError: string | null;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Finishing desk</h1>
        <p className="mt-1 text-graphite">
          Style your strip, then download it or get a share link.
        </p>
      </div>

      {onRetakeFrame && (
        <Section label="Retake a frame">
          <div className="flex flex-wrap items-center gap-2">
            {[0, 1, 2, 3].map((i) => (
              <button
                key={i}
                onClick={() => onRetakeFrame(i)}
                aria-label={`Retake frame ${i + 1}`}
                className="rounded-full border border-hairline px-4 py-1.5 text-sm transition-colors hover:border-shutter hover:text-shutter"
              >
                ↺ Frame {i + 1}
              </button>
            ))}
          </div>
          <p className="exif mt-3 text-graphite">
            reshoot one frame — your filters and stickers stay
          </p>
        </Section>
      )}

      <Section label="Filter">
        <div className="flex flex-wrap gap-2">
          {FILTER_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => onPreset(p.id)}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                presetId === p.id
                  ? "border-ink bg-ink text-paper"
                  : "border-hairline hover:border-graphite"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </Section>

      <Section label="Frame">
        <div className="flex flex-wrap gap-3">
          {STRIP_THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => onTheme(t.id)}
              title={t.name}
              aria-label={`${t.name} frame`}
              className={`h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ${
                themeId === t.id ? "border-shutter" : "border-graphite/50"
              }`}
              style={{
                background: t.photoBorder
                  ? `repeating-linear-gradient(45deg, ${t.bg}, ${t.bg} 4px, ${t.photoBorder} 4px, ${t.photoBorder} 6px)`
                  : t.bg,
              }}
            />
          ))}

          {/* custom color picker */}
          <label
            title="Custom color"
            className={`relative h-9 w-9 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
              themeId === "custom" ? "border-shutter" : "border-graphite/50"
            }`}
            style={{
              background:
                themeId === "custom"
                  ? customBg
                  : "conic-gradient(#e03a2f, #e8b93e, #4da06a, #4a7fd0, #9d5bb5, #e03a2f)",
            }}
          >
            <input
              type="color"
              value={customBg}
              onChange={(e) => onCustomBg(e.target.value)}
              aria-label="Pick a custom frame color"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </Section>

      <Section label="Stickers & text">
        <div className="grid grid-cols-8 gap-1">
          {STICKERS.map((s) => (
            <button
              key={s}
              onClick={() => onAddSticker(s)}
              aria-label={`Add ${s} sticker`}
              className="flex h-10 w-10 items-center justify-center rounded text-2xl transition-transform hover:scale-125"
            >
              {s}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-3">
          <button
            onClick={onAddText}
            className="rounded-full border border-hairline px-4 py-1.5 text-sm transition-colors hover:border-graphite"
          >
            Add text
          </button>
          {hasSelection && (
            <button
              onClick={onDeleteSelected}
              className="rounded-full border border-hairline px-4 py-1.5 text-sm text-shutter transition-colors hover:border-shutter"
            >
              Remove selected
            </button>
          )}
        </div>
        <p className="exif mt-3 text-graphite">
          drag to move · corners to resize · double-click text to edit
        </p>
      </Section>

      <Section label="Done">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={onDownload}
            className="rounded-full border border-ink px-6 py-2.5 font-medium transition-colors hover:bg-ink hover:text-paper"
          >
            Download PNG
          </button>
          <button
            onClick={onShare}
            disabled={sharing}
            className="flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 font-medium text-paper transition-transform enabled:hover:scale-105 disabled:opacity-60"
          >
            {sharing && (
              <span className="animate-rec h-2 w-2 rounded-full bg-shutter" />
            )}
            {sharing ? "Uploading…" : "Get share link"}
          </button>
        </div>
        {shareError && (
          <p className="mt-3 text-sm text-shutter">
            {shareError} Your strip is safe — you can retry or download instead.
          </p>
        )}
      </Section>
    </div>
  );
}
