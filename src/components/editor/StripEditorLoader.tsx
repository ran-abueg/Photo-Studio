"use client";

import dynamic from "next/dynamic";

// Konva can't render on the server — load the whole editor tree client-only.
const StripEditor = dynamic(() => import("./StripEditor"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center py-24">
      <span className="exif animate-rec text-graphite">
        setting up the finishing desk…
      </span>
    </div>
  ),
});

export function StripEditorLoader({
  photos,
  partnerPhotos,
  onRetakeFrame,
}: {
  photos: string[];
  partnerPhotos?: string[];
  onRetakeFrame?: (index: number) => void;
}) {
  return (
    <StripEditor
      photos={photos}
      partnerPhotos={partnerPhotos}
      onRetakeFrame={onRetakeFrame}
    />
  );
}
