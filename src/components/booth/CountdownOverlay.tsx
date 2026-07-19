"use client";

export function CountdownOverlay({
  count,
  flash,
}: {
  count: number | null;
  flash: boolean;
}) {
  return (
    <>
      {count !== null && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span
            key={count}
            className="display-wide text-[10rem] font-bold text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.5)]"
          >
            {count}
          </span>
        </div>
      )}
      {flash && (
        <div className="animate-flash pointer-events-none absolute inset-0 bg-white" />
      )}
    </>
  );
}
