import Link from "next/link";

export default function StripNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <span className="exif text-shutter">blank negative</span>
      <h1 className="display-wide mt-4 text-4xl font-bold uppercase">
        This strip doesn&apos;t exist
      </h1>
      <p className="mt-4 max-w-sm leading-relaxed text-graphite">
        The link may be mistyped, or the strip was never published. The booth
        is open, though.
      </p>
      <Link
        href="/booth"
        className="mt-8 rounded-full bg-ink px-7 py-3 font-semibold text-paper transition-transform hover:scale-105"
      >
        Make your own
      </Link>
    </main>
  );
}
