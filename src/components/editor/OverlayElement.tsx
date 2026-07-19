"use client";

import { useEffect, useRef } from "react";
import { Text } from "react-konva";
import type Konva from "konva";
import type { OverlayEl } from "@/lib/elements";

export function OverlayElement({
  el,
  fontFamily,
  isSelected,
  onSelect,
  onChange,
  onEditText,
  transformerRef,
}: {
  el: OverlayEl;
  fontFamily: string;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<OverlayEl>) => void;
  onEditText: (node: Konva.Text) => void;
  transformerRef: React.RefObject<Konva.Transformer | null>;
}) {
  const ref = useRef<Konva.Text>(null);

  useEffect(() => {
    if (isSelected && ref.current && transformerRef.current) {
      transformerRef.current.nodes([ref.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, transformerRef]);

  return (
    <Text
      ref={ref}
      name="overlay-el"
      text={el.text}
      x={el.x}
      y={el.y}
      rotation={el.rotation}
      scaleX={el.scaleX}
      scaleY={el.scaleY}
      fontSize={el.fontSize}
      fill={el.fill}
      fontFamily={el.type === "sticker" ? "sans-serif" : fontFamily}
      fontStyle={el.type === "text" ? "600" : "normal"}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDblClick={() => el.type === "text" && ref.current && onEditText(ref.current)}
      onDblTap={() => el.type === "text" && ref.current && onEditText(ref.current)}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target;
        onChange({
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          scaleX: node.scaleX(),
          scaleY: node.scaleY(),
        });
      }}
    />
  );
}
