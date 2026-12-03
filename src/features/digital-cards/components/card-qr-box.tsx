"use client";

import { Download, QrCode } from "lucide-react";
import { useQrCode } from "../hooks";

interface CardQrBoxProps {
  url: string;
  slug: string;
  compact?: boolean;
}

export function CardQrBox({ url, slug, compact = false }: CardQrBoxProps) {
  const { qrDataUrl, isGenerating, error, downloadQrPng } = useQrCode(url);

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-violet-100 bg-white p-4 text-center text-slate-900">
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-800">
        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Scan to Open Card</span>
      </div>

      {isGenerating ? (
        <div
          className={
            compact
              ? "flex h-28 w-28 items-center justify-center rounded-xl bg-violet-50 text-xs text-violet-700"
              : "flex h-36 w-36 items-center justify-center rounded-xl bg-violet-50 text-xs text-violet-700"
          }
        >
          Generating QR...
        </div>
      ) : error ? (
        <p className="text-xs text-rose-600">{error}</p>
      ) : qrDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={qrDataUrl}
          alt={`QR code for ${slug}`}
          className={compact ? "h-28 w-28 rounded-xl" : "h-36 w-36 rounded-xl"}
        />
      ) : null}

      <button
        type="button"
        disabled={!qrDataUrl}
        onClick={() => downloadQrPng(slug)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-900 transition-colors hover:bg-violet-100 disabled:opacity-50"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Download QR Code</span>
      </button>
    </div>
  );
}
