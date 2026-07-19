"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { nanoid } from "nanoid";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function CreateRoom() {
  const router = useRouter();

  return (
    <main className="flex min-h-dvh flex-col bg-darkroom text-white">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4 sm:px-10">
        <Link href="/" className="exif">
          Striplight
        </Link>
        <div className="flex items-center gap-5">
          <span className="exif text-neutral-500">duo booth</span>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="exif text-neutral-400">
          for the two of you · any distance
        </p>
        <h1 className="display-wide mt-4 text-5xl font-bold uppercase leading-tight sm:text-6xl">
          Two places,
          <br />
          one strip
        </h1>
        <p className="mt-6 max-w-md leading-relaxed text-neutral-400">
          Open a room, send your partner the link, and the booth counts you
          both down at the same moment — four frames, side by side, like you
          were never apart.
        </p>
        <button
          onClick={() => router.push(`/room/${nanoid(8)}`)}
          className="mt-10 rounded-full bg-white px-8 py-3.5 font-semibold text-neutral-900 transition-transform hover:scale-105"
        >
          Open a room
        </button>
        <p className="exif mt-4 text-neutral-600">
          no account · room lives only while you&apos;re in it
        </p>
      </div>
    </main>
  );
}
