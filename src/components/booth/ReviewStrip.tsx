"use client";

/* eslint-disable @next/next/no-img-element */

export function ReviewStrip({
  photos,
  onRetake,
  onRetakeFrame,
  onContinue,
}: {
  photos: string[];
  onRetake: () => void;
  onRetakeFrame: (index: number) => void;
  onContinue: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-10 lg:flex-row lg:gap-16">
      {/* Developed strip */}
      <div className="w-44 bg-white p-2.5 pb-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] sm:w-52">
        <div className="flex flex-col gap-2">
          {photos.map((src, i) => (
            <div key={i} className="group relative">
              <img
                src={src}
                alt={`Frame ${i + 1}`}
                className="aspect-[4/3] w-full object-cover"
              />
              <button
                onClick={() => onRetakeFrame(i)}
                aria-label={`Retake frame ${i + 1}`}
                title={`Retake frame ${i + 1}`}
                className="exif absolute right-1.5 bottom-1.5 rounded-full bg-black/60 px-2.5 py-1 text-white opacity-90 backdrop-blur-sm transition-all hover:bg-shutter lg:opacity-0 lg:group-hover:opacity-100"
              >
                ↺ 0{i + 1}
              </button>
            </div>
          ))}
        </div>
        <p className="exif mt-3 text-center text-neutral-500">striplight</p>
      </div>

      <div className="flex max-w-sm flex-col items-center text-center lg:items-start lg:text-left">
        <span className="exif text-neutral-400">contact sheet</span>
        <h1 className="mt-3 text-3xl font-semibold text-white">
          Fresh out of the developer
        </h1>
        <p className="mt-3 leading-relaxed text-neutral-400">
          Happy with all four? Take them to the editor for filters, frames, and
          stickers. Retake a single frame with the ↺ button on it, or run the
          whole booth again.
        </p>
        <div className="mt-8 flex gap-4">
          <button
            onClick={onContinue}
            className="rounded-full bg-white px-7 py-3 font-semibold text-neutral-900 transition-transform hover:scale-105"
          >
            Style my strip
          </button>
          <button
            onClick={onRetake}
            className="rounded-full border border-white/40 px-7 py-3 font-medium text-white transition-colors hover:bg-white/10"
          >
            Retake all
          </button>
        </div>
      </div>
    </div>
  );
}
