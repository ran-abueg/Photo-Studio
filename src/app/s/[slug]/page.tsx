/* eslint-disable @next/next/no-img-element */

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabaseAdmin, STRIPS_BUCKET } from "@/lib/supabase-admin";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

const SLUG_RE = /^[\w-]{10}$/;

async function getStrip(slug: string) {
  if (!SLUG_RE.test(slug)) return null;
  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from("strips")
    .select("slug, storage_path, created_at")
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const { data: pub } = admin.storage
    .from(STRIPS_BUCKET)
    .getPublicUrl(data.storage_path);
  return { ...data, publicUrl: pub.publicUrl };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const strip = await getStrip(slug).catch(() => null);
  if (!strip) return { title: "Strip not found — Photo Studio" };
  return {
    title: "Your Photo Strip — Photo Studio",
    description: "Four frames, one strip. Made in the booth at Photo Studio.",
    openGraph: {
      title: "Your Photo Strip — Photo Studio",
      description: "Four frames, one strip. Made in the booth.",
      images: [strip.publicUrl],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const strip = await getStrip(slug).catch((err) => {
    console.error("share page lookup failed:", err);
    return null;
  });
  if (!strip) notFound();

  const created = new Date(strip.created_at)
    .toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    })
    .toUpperCase()
    .replace(",", "");

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-hairline px-6 py-4 sm:px-10">
        <Link href="/" className="exif">
          Photo Studio
        </Link>
        <div className="flex items-center gap-5">
          <span className="exif text-graphite">developed {created}</span>
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-10 px-6 py-12 lg:flex-row lg:justify-center lg:gap-20">
        <img
          src={strip.publicUrl}
          alt="A 4-frame photo strip made in the booth"
          className="w-56 bg-white shadow-[0_24px_60px_rgba(22,22,22,0.2)] sm:w-64"
        />

        <div className="flex max-w-sm flex-col items-center text-center lg:items-start lg:text-left">
          <span className="exif text-shutter">fresh from the booth</span>
          <h1 className="display-wide mt-3 text-4xl font-bold uppercase leading-tight">
            One strip,
            <br />
            four frames
          </h1>
          <p className="mt-4 leading-relaxed text-graphite">
            Someone stepped into the booth and this came out. Save it, or go
            shoot your own.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <a
              href={`${strip.publicUrl}?download=photo-strip.png`}
              className="rounded-full bg-ink px-7 py-3 font-semibold text-paper transition-transform hover:scale-105"
            >
              Download
            </a>
            <Link
              href="/booth"
              className="rounded-full border border-ink px-7 py-3 font-medium transition-colors hover:bg-ink hover:text-paper"
            >
              Make your own
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
