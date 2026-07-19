import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getSupabaseAdmin, STRIPS_BUCKET } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST() {
  try {
    const slug = nanoid(10);
    const path = `${slug}.png`;

    const admin = getSupabaseAdmin();
    const { data, error } = await admin.storage
      .from(STRIPS_BUCKET)
      .createSignedUploadUrl(path);

    if (error || !data) {
      console.error("createSignedUploadUrl failed:", error);
      return NextResponse.json(
        { error: "Could not create upload URL" },
        { status: 500 },
      );
    }

    return NextResponse.json({ slug, path, signedUrl: data.signedUrl });
  } catch (err) {
    console.error("POST /api/strips failed:", err);
    return NextResponse.json({ error: "Upload init failed" }, { status: 500 });
  }
}
