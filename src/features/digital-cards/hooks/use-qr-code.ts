"use client";

import { useCallback, useEffect, useState } from "react";
import { generateCardQrDataUrl } from "../services/qr-code";

interface QrState {
  resolvedUrl: string;
  dataUrl: string | null;
  error: string | null;
}

export function useQrCode(url: string) {
  const [state, setState] = useState<QrState>({
    resolvedUrl: "",
    dataUrl: null,
    error: null,
  });

  useEffect(() => {
    if (!url) {
      return;
    }

    let cancelled = false;

    generateCardQrDataUrl(url)
      .then((dataUrl) => {
        if (!cancelled) {
          setState({ resolvedUrl: url, dataUrl, error: null });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            resolvedUrl: url,
            dataUrl: null,
            error: "Unable to generate QR code.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  const isCurrent = Boolean(url) && state.resolvedUrl === url;
  const qrDataUrl = isCurrent ? state.dataUrl : null;
  const error = isCurrent ? state.error : null;
  const isGenerating = Boolean(url) && !isCurrent;

  const downloadQrPng = useCallback(
    (filenameSlug: string) => {
      if (!qrDataUrl) return;
      const anchor = document.createElement("a");
      anchor.href = qrDataUrl;
      anchor.download = `${filenameSlug || "taptosaveme-card"}-qr.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    },
    [qrDataUrl]
  );

  return { qrDataUrl, isGenerating, error, downloadQrPng };
}
