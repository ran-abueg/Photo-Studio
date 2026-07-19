"use client";

/* eslint-disable @next/next/no-img-element */

import { PHOTO_COUNT } from "@/lib/strip-layout";

export function PhotoThumbRail({
  photos,
  count = PHOTO_COUNT,
}: {
  photos: string[];
  count?: number;
}) {
  return (
    <div className="flex gap-3 lg:flex-col">
      {Array.from({ length: count }, (_, i) => {
        const src = photos[i];
        return (
          <div
            key={i}
            className="aspect-[4/3] w-16 overflow-hidden border border-white/15 bg-darkroom-soft sm:w-24"
          >
            {src ? (
              <img
                src={src}
                alt={`Frame ${i + 1}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <span className="exif text-neutral-600">0{i + 1}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
