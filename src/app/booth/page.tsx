import type { Metadata } from "next";
import { BoothPage } from "@/components/booth/BoothPage";

export const metadata: Metadata = {
  title: "The Booth — Striplight",
};

export default function Booth() {
  return <BoothPage />;
}
