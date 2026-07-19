"use client";

/* eslint-disable @next/next/no-img-element */

export function DuoReview({
  mine,
  theirs,
  onRetake,
  onContinue,
}: {
  mine: string[];
  theirs: string[];
  onRetake: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-10 lg:flex-row lg:gap-16">
      {/* Developed duo strip */}
      <div className="w-44 bg-white p-2.5 pb-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] sm:w-52">
        <div className="flex flex-col gap-2">
          {mine.map((src, i) => (
            <div key={i} className="flex aspect-[4/3] w-full">
              <img
                src={src}
                alt={`You, frame ${i + 1}`}
                className="h-full w-1/2 object-cover"
              />
              <img
                src={theirs[i]}
                alt={`Your partner, frame ${i + 1}`}
                className="h-full w-1/2 object-cover"
              />
            </div>
          ))}
        </div>
        <p className="exif mt-3 text-center text-neutral-500">striplight</p>
      </div>

      <div className="flex max-w-sm flex-col items-center text-center lg:items-start lg:text-left">
        <span className="exif text-neutral-400">contact sheet · duo</span>
        <h1 className="mt-3 text-3xl font-semibold text-white">
          Same booth, miles apart
        </h1>
        <p className="mt-3 leading-relaxed text-neutral-400">
          You&apos;re on the left, they&apos;re on the right. Style your copy of
          the strip — you each get your own finishing desk — or retake all four
          together.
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
            Retake together
          </button>
        </div>
      </div>
    </div>
  );
}
