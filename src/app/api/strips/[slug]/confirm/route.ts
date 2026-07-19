import { NextResponse } from "next/server";
import { getSupabaseAdmin, STRIPS_BUCKET } from "@/lib/supabase-admin";

export const runtime = "nodejs";

const SLUG_RE = /^[\w-]{10}$/;
const MAX_BYTES = 10 * 1024 * 1024;

function siteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000")
  );
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    if (!SLUG_RE.test(slug)) {
      return NextResponse.json({ error: "Invalid strip id" }, { status: 400 });
    }
    const path = `${slug}.png`;
    const admin = getSupabaseAdmin();

    // Verify the object actually landed in storage and is a sane PNG.
    const { data: info, error: infoError } = await admin.storage
      .from(STRIPS_BUCKET)
      .info(path);
    if (infoError || !info) {
      return NextResponse.json(
        { error: "Strip image was not uploaded" },
        { status: 400 },
      );
    }
    if (
      (info.contentType && info.contentType !== "image/png") ||
      (info.size && info.size > MAX_BYTES)
    ) {
      return NextResponse.json(
        { error: "Uploaded file is not a valid strip" },
        { status: 400 },
      );
    }

    const { error: insertError } = await admin
      .from("strips")
      .insert({ slug, storage_path: path });
    if (insertError && insertError.code !== "23505") {
      console.error("strips insert failed:", insertError);
      return NextResponse.json(
        { error: "Could not save the share link" },
        { status: 500 },
      );
    }

    return NextResponse.json({ shareUrl: `${siteUrl()}/s/${slug}` });
  } catch (err) {
    console.error("POST /api/strips/[slug]/confirm failed:", err);
    return NextResponse.json({ error: "Confirm failed" }, { status: 500 });
  }
}
