"use client";

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Two-step share upload:
 * 1. POST /api/strips → slug + signed upload URL (service role stays server-side)
 * 2. browser PUTs the PNG directly to the signed URL (token authenticates it)
 * 3. POST /api/strips/[slug]/confirm → verifies the object, inserts the row
 */
export async function uploadStrip(blob: Blob): Promise<string> {
  if (blob.size > MAX_BYTES) {
    throw new Error("This strip is too large to upload (over 10MB).");
  }

  const initRes = await fetch("/api/strips", { method: "POST" });
  if (!initRes.ok) {
    throw new Error("Couldn't start the upload — try again.");
  }
  const { slug, signedUrl } = (await initRes.json()) as {
    slug: string;
    signedUrl: string;
  };

  const putRes = await fetch(signedUrl, {
    method: "PUT",
    headers: { "content-type": "image/png" },
    body: blob,
  });
  if (!putRes.ok) {
    throw new Error("The upload didn't go through — try again.");
  }

  const confirmRes = await fetch(`/api/strips/${slug}/confirm`, {
    method: "POST",
  });
  if (!confirmRes.ok) {
    throw new Error("Couldn't publish the share link — try again.");
  }
  const { shareUrl } = (await confirmRes.json()) as { shareUrl: string };
  return shareUrl;
}
