"use client";

import { useEffect, useRef } from "react";
import { Image as KonvaImage } from "react-konva";
import useImage from "use-image";
import type Konva from "konva";
import type { FilterPreset } from "@/lib/filters";

export function FilteredPhoto({
  src,
  x,
  y,
  width,
  height,
  preset,
}: {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  preset: FilterPreset;
}) {
  const [image] = useImage(src);
  const ref = useRef<Konva.Image>(null);

  // Konva filters require the node to be cached; re-cache when the image
  // or preset changes. pixelRatio 2 keeps the 2x export sharp.
  useEffect(() => {
    const node = ref.current;
    if (!node || !image) return;
    if (preset.filters.length > 0) {
      node.cache({ pixelRatio: 2 });
    } else {
      node.clearCache();
    }
  }, [image, preset]);

  return (
    <KonvaImage
      ref={ref}
      image={image}
      x={x}
      y={y}
      width={width}
      height={height}
      filters={preset.filters}
      {...preset.props}
      listening={false}
    />
  );
}
