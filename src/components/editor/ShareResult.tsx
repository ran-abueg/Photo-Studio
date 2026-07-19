"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";

export function ShareResult({
  url,
  onBack,
  onDownload,
}: {
  url: string;
  onBack: () => void;
  onDownload: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked — the input below stays selectable
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="exif text-shutter">strip published</span>
        <h1 className="mt-2 text-2xl font-semibold">Your strip is live</h1>
        <p className="mt-1 text-graphite">
          Anyone with this link can see and download it.
        </p>
      </div>

      <div className="flex gap-2">
        <input
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          className="w-full rounded-full border border-hairline bg-transparent px-4 py-2.5 text-sm"
        />
        <button
          onClick={copy}
          className="shrink-0 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-transform hover:scale-105"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      {/* QR — kept on a white card so it scans in dark mode too */}
      <div className="flex items-center gap-5">
        <div className="shrink-0 rounded-lg bg-white p-3 shadow-[0_8px_24px_rgba(22,22,22,0.12)]">
          <QRCodeSVG value={url} size={124} marginSize={0} aria-label="QR code for your strip's share link" />
        </div>
        <p className="exif text-graphite">
          point a phone camera here
          <br />
          to open the strip
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full border border-ink px-6 py-2.5 font-medium transition-colors hover:bg-ink hover:text-paper"
        >
          Open link
        </a>
        <button
          onClick={onDownload}
          className="rounded-full border border-hairline px-6 py-2.5 font-medium transition-colors hover:border-graphite"
        >
          Download PNG
        </button>
        <button
          onClick={onBack}
          className="rounded-full px-6 py-2.5 font-medium text-graphite transition-colors hover:text-ink"
        >
          Keep editing
        </button>
      </div>
    </div>
  );
}
