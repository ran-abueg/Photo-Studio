"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Stage, Layer, Rect, Text, Transformer } from "react-konva";
import type Konva from "konva";
import {
  STRIP_W,
  STRIP_H,
  EXPORT_W,
  PHOTO_SLOTS,
  FOOTER_Y,
  duoHalves,
} from "@/lib/strip-layout";
import { FILTER_PRESETS } from "@/lib/filters";
import { STRIP_THEMES, customTheme } from "@/lib/themes";
import { newSticker, newText, type OverlayEl } from "@/lib/elements";
import { FilteredPhoto } from "./FilteredPhoto";
import { OverlayElement } from "./OverlayElement";
import { EditorToolbar } from "./EditorToolbar";
import { ShareResult } from "./ShareResult";

type TextEdit = {
  id: string;
  value: string;
  left: number;
  top: number;
  width: number;
  fontSize: number;
};

type ShareState =
  | { status: "idle" }
  | { status: "uploading" }
  | { status: "done"; url: string }
  | { status: "error"; message: string };

const DATE_STAMP = new Date()
  .toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
  .toUpperCase()
  .replace(",", "");

export default function StripEditor({
  photos,
  partnerPhotos,
  onRetakeFrame,
}: {
  photos: string[];
  /** duo mode: partner's frames, rendered as the right half of each slot */
  partnerPhotos?: string[];
  onRetakeFrame?: (index: number) => void;
}) {
  const [presetId, setPresetId] = useState("none");
  const [themeId, setThemeId] = useState("white");
  const [customBg, setCustomBg] = useState("#8ec5d6");
  const [elements, setElements] = useState<OverlayEl[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [textEdit, setTextEdit] = useState<TextEdit | null>(null);
  const [share, setShare] = useState<ShareState>({ status: "idle" });

  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const [displayW, setDisplayW] = useState(280);
  const [fonts, setFonts] = useState({ sans: "sans-serif", mono: "monospace" });

  const preset = FILTER_PRESETS.find((p) => p.id === presetId)!;
  const theme =
    themeId === "custom"
      ? customTheme(customBg)
      : STRIP_THEMES.find((t) => t.id === themeId)!;
  const scale = displayW / STRIP_W;

  // next/font family names are hashed — read the real names from the CSS vars.
  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    const sans = style.getPropertyValue("--font-archivo").trim();
    const mono = style.getPropertyValue("--font-spline-mono").trim();
    setFonts({
      sans: sans || "sans-serif",
      mono: mono || "monospace",
    });
  }, []);

  // Responsive stage width.
  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      // fit by width, but also keep the full 1:3 strip inside the viewport
      const byHeight = (window.innerHeight - 140) / 3;
      const fit = Math.min(300, entry.contentRect.width, byHeight);
      // integer width keeps the 3x-height stage and the 2x export pixel-exact
      setDisplayW(Math.floor(Math.max(180, fit)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Delete/Backspace removes the selected element (unless typing in the input).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (textEdit) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        setElements((els) => els.filter((el) => el.id !== selectedId));
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, textEdit]);

  const updateElement = useCallback((id: string, patch: Partial<OverlayEl>) => {
    setElements((els) =>
      els.map((el) => (el.id === id ? { ...el, ...patch } : el)),
    );
  }, []);

  const deselect = useCallback(() => {
    setSelectedId(null);
    trRef.current?.nodes([]);
  }, []);

  const handleStageMouseDown = (
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) => {
    // click on empty space (stage itself or non-listening layers) → deselect
    if (e.target === e.target.getStage() || !e.target.hasName("overlay-el")) {
      const clickedTransformer =
        e.target.getParent()?.className === "Transformer";
      if (!clickedTransformer) deselect();
    }
  };

  const openTextEdit = useCallback(
    (el: OverlayEl, node: Konva.Text) => {
      const pos = node.getAbsolutePosition();
      setTextEdit({
        id: el.id,
        value: el.text,
        left: pos.x,
        top: pos.y,
        width: Math.max(140, node.width() * node.scaleX() * scale),
        fontSize: el.fontSize * el.scaleX * scale,
      });
      deselect();
    },
    [scale, deselect],
  );

  const commitTextEdit = useCallback(() => {
    if (!textEdit) return;
    const value = textEdit.value.trim();
    if (value) {
      updateElement(textEdit.id, { text: value });
    } else {
      setElements((els) => els.filter((el) => el.id !== textEdit.id));
    }
    setTextEdit(null);
  }, [textEdit, updateElement]);

  /** Deselect, wait a frame so the Transformer isn't baked in, then export. */
  const exportBlob = useCallback(async (): Promise<Blob> => {
    deselect();
    await new Promise((r) => requestAnimationFrame(r));
    const stage = stageRef.current;
    if (!stage) throw new Error("Editor is not ready yet");
    return new Promise<Blob>((resolve, reject) => {
      stage.toBlob({
        pixelRatio: EXPORT_W / displayW,
        mimeType: "image/png",
        callback: (blob) =>
          blob ? resolve(blob) : reject(new Error("Export produced no image")),
      });
    });
  }, [deselect, displayW]);

  const handleDownload = useCallback(async () => {
    const blob = await exportBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "photo-strip.png";
    a.click();
    URL.revokeObjectURL(url);
  }, [exportBlob]);

  const handleShare = useCallback(async () => {
    setShare({ status: "uploading" });
    try {
      const blob = await exportBlob();
      const { uploadStrip } = await import("@/lib/upload");
      const url = await uploadStrip(blob);
      setShare({ status: "done", url });
    } catch (err) {
      setShare({
        status: "error",
        message:
          err instanceof Error ? err.message : "Upload failed — try again.",
      });
    }
  }, [exportBlob]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-10 lg:flex-row lg:items-start lg:justify-center lg:gap-16 lg:px-10">
      {/* Strip preview */}
      <div
        ref={stageWrapRef}
        className="flex w-full max-w-[300px] justify-center self-center lg:sticky lg:top-10 lg:self-start"
      >
        <div
          className="relative"
          style={{
            width: displayW,
            filter: "drop-shadow(0 20px 40px rgba(22,22,22,0.18))",
          }}
        >
          <Stage
            ref={stageRef}
            width={displayW}
            height={displayW * (STRIP_H / STRIP_W)}
            scaleX={scale}
            scaleY={scale}
            onMouseDown={handleStageMouseDown}
            onTouchStart={handleStageMouseDown}
          >
            {/* Background: theme + footer */}
            <Layer listening={false}>
              <Rect
                x={0}
                y={0}
                width={STRIP_W}
                height={STRIP_H}
                fill={theme.bg}
              />
              <Text
                text="STRIPLIGHT"
                x={0}
                y={FOOTER_Y + 18}
                width={STRIP_W}
                align="center"
                fontSize={28}
                fontFamily={fonts.sans}
                fontStyle="700"
                letterSpacing={7}
                fill={theme.text}
              />
              <Text
                text={DATE_STAMP}
                x={0}
                y={FOOTER_Y + 54}
                width={STRIP_W}
                align="center"
                fontSize={17}
                fontFamily={fonts.mono}
                letterSpacing={4}
                fill={theme.text}
                opacity={0.65}
              />
            </Layer>

            {/* Photos */}
            <Layer listening={false}>
              {PHOTO_SLOTS.map((slot, i) =>
                partnerPhotos ? (
                  duoHalves(slot).map((half, side) => (
                    <FilteredPhoto
                      key={`${i}-${side}`}
                      src={side === 0 ? photos[i] : partnerPhotos[i]}
                      {...half}
                      preset={preset}
                    />
                  ))
                ) : (
                  <FilteredPhoto
                    key={i}
                    src={photos[i]}
                    {...slot}
                    preset={preset}
                  />
                ),
              )}
              {theme.photoBorder &&
                PHOTO_SLOTS.map((slot, i) => (
                  <Rect
                    key={`border-${i}`}
                    {...slot}
                    stroke={theme.photoBorder}
                    strokeWidth={6}
                  />
                ))}
            </Layer>

            {/* Overlay: stickers, text, transformer */}
            <Layer>
              {elements.map((el) => (
                <OverlayElement
                  key={el.id}
                  el={el}
                  fontFamily={fonts.sans}
                  isSelected={el.id === selectedId}
                  onSelect={() => setSelectedId(el.id)}
                  onChange={(patch) => updateElement(el.id, patch)}
                  onEditText={(node) => openTextEdit(el, node)}
                  transformerRef={trRef}
                />
              ))}
              <Transformer
                ref={trRef}
                rotateEnabled
                enabledAnchors={[
                  "top-left",
                  "top-right",
                  "bottom-left",
                  "bottom-right",
                ]}
                keepRatio
                boundBoxFunc={(oldBox, newBox) =>
                  newBox.width < 14 || newBox.height < 14 ? oldBox : newBox
                }
                anchorSize={9}
                anchorCornerRadius={9}
                borderStroke="#e03a2f"
                anchorStroke="#e03a2f"
              />
            </Layer>
          </Stage>

          {/* Inline text editing overlay */}
          {textEdit && (
            <input
              autoFocus
              value={textEdit.value}
              onChange={(e) =>
                setTextEdit({ ...textEdit, value: e.target.value })
              }
              onBlur={commitTextEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitTextEdit();
                if (e.key === "Escape") setTextEdit(null);
              }}
              className="absolute z-10 border border-shutter bg-white/95 px-1 font-semibold text-neutral-900 outline-none"
              style={{
                left: textEdit.left,
                top: textEdit.top,
                width: textEdit.width,
                fontSize: textEdit.fontSize,
              }}
            />
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="w-full max-w-md">
        {share.status === "done" ? (
          <ShareResult
            url={share.url}
            onBack={() => setShare({ status: "idle" })}
            onDownload={handleDownload}
          />
        ) : (
          <EditorToolbar
            onRetakeFrame={onRetakeFrame}
            presetId={presetId}
            onPreset={setPresetId}
            themeId={themeId}
            onTheme={setThemeId}
            customBg={customBg}
            onCustomBg={(color) => {
              setCustomBg(color);
              setThemeId("custom");
            }}
            onAddSticker={(emoji) => {
              const el = newSticker(emoji);
              setElements((els) => [...els, el]);
              setSelectedId(el.id);
            }}
            onAddText={() => {
              const el = newText(theme.text);
              setElements((els) => [...els, el]);
              setSelectedId(el.id);
            }}
            hasSelection={selectedId !== null}
            onDeleteSelected={() => {
              setElements((els) => els.filter((el) => el.id !== selectedId));
              setSelectedId(null);
            }}
            onDownload={handleDownload}
            onShare={handleShare}
            sharing={share.status === "uploading"}
            shareError={
              share.status === "error" ? share.message : null
            }
          />
        )}
      </div>
    </div>
  );
}
