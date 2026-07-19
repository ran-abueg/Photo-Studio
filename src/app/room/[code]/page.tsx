import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DuoBoothPage } from "@/components/duo/DuoBoothPage";

export const metadata: Metadata = {
  title: "Duo Booth — Striplight",
  description:
    "Join your partner in the booth — two cameras, one countdown, one strip.",
};

const CODE_RE = /^[A-Za-z0-9_-]{6,12}$/;

export default async function Room({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!CODE_RE.test(code)) notFound();
  return <DuoBoothPage code={code} />;
}
