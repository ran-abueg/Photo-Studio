import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "@/components/ThemeToggle";

const EXAMPLE_FRAMES = [
  { src: "/examples/frame-4.jpg", alt: "Example frame: a calm smile" },
  { src: "/examples/frame-1.jpg", alt: "Example frame: laughing" },
  { src: "/examples/frame-2.jpg", alt: "Example frame: laughing with eyes closed" },
  { src: "/examples/frame-3.jpg", alt: "Example frame: grinning with a peace sign" },
];

const STEPS = [
  {
    step: "01",
    title: "Step in",
    body: "Allow your camera and find your light. The booth counts you down — three, two, one.",
  },
  {
    step: "02",
    title: "Four frames",
    body: "The shutter fires four times on its own. Don't overthink it; the in-between shots are the keepers.",
  },
  {
    step: "03",
    title: "Style & share",
    body: "Pick a filter and a frame, add stickers or a caption, then download your strip or send the link.",
  },
];

export default function Home() {
  return (
    <main className="flex-1">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-5 sm:px-10">
        <span className="exif">Striplight</span>
        <div className="flex items-center gap-5">
          <span className="exif text-graphite">EST. 2026 · OPEN 24H</span>
          <ThemeToggle />
        </div>
      </header>

      <div className="border-t border-hairline" />

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl gap-12 px-6 pt-16 pb-20 sm:px-10 lg:grid-cols-[1fr_auto] lg:gap-20">
        <div className="flex flex-col justify-center">
          <p className="exif mb-6 text-graphite">
            4 frames · 3s interval · one strip
          </p>
          <h1 className="display-wide text-6xl font-bold uppercase leading-[0.95] sm:text-7xl lg:text-8xl">
            The booth
            <br />
            is open
          </h1>
          <p className="mt-8 max-w-md text-lg leading-relaxed text-graphite">
            A classic photo booth, in your browser. Four shots on a countdown,
            styled your way, printed to a strip you can keep or share.
          </p>

          <div className="mt-12 flex items-center gap-6">
            <Link
              href="/booth"
              className="group flex h-24 w-24 items-center justify-center rounded-full border-2 border-ink transition-transform hover:scale-105"
              aria-label="Enter the booth"
            >
              <span className="h-16 w-16 rounded-full bg-shutter transition-transform group-hover:scale-95" />
            </Link>
            <div>
              <p className="font-semibold">Enter the booth</p>
              <p className="exif mt-1 text-graphite">No account needed</p>
            </div>
          </div>

          <Link
            href="/room"
            className="group mt-10 inline-flex items-center gap-2 self-start"
          >
            <span className="exif text-shutter">long-distance?</span>
            <span className="font-medium underline decoration-hairline underline-offset-4 transition-colors group-hover:decoration-shutter">
              Open a duo booth — two places, one strip
            </span>
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>

        {/* Example strip fresh from the booth */}
        <div className="flex justify-center pt-4 lg:pt-0">
          <div className="w-52 rotate-2 bg-white p-3 pb-8 shadow-[0_20px_50px_rgba(22,22,22,0.12)]">
            <div className="flex flex-col gap-2">
              {EXAMPLE_FRAMES.map(({ src, alt }) => (
                <Image
                  key={src}
                  src={src}
                  alt={alt}
                  width={540}
                  height={405}
                  className="aspect-[4/3] w-full object-cover"
                />
              ))}
            </div>
            <p className="exif mt-4 text-center text-neutral-500">
              striplight · {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </section>

      <div className="border-t border-hairline" />

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:px-10">
        <div className="grid gap-10 sm:grid-cols-3">
          {STEPS.map(({ step, title, body }) => (
            <div key={step}>
              <p className="exif text-shutter">{step}</p>
              <h2 className="mt-3 text-xl font-semibold">{title}</h2>
              <p className="mt-2 leading-relaxed text-graphite">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 sm:px-10">
          <span className="exif text-graphite">Striplight</span>
          <span className="exif text-graphite">
            Your photos stay yours — strips upload only when you share.
          </span>
        </div>
      </footer>
    </main>
  );
}
