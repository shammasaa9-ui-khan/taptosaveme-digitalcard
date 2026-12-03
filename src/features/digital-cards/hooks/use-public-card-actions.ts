"use client";

import { useCallback, useState } from "react";
import { generateVCard } from "../services/vcard";
import type { PublicDigitalCard } from "../types";

export function usePublicCardActions(card: PublicDigitalCard) {
  const [copied, setCopied] = useState(false);
  const [sharedMessage, setSharedMessage] = useState<string | null>(null);

  const handleSaveContact = useCallback(() => {
    const vcf = generateVCard(card);
    const blob = new Blob([vcf], { type: "text/vcard;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);

    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `${card.slug || "contact"}.vcf`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(objectUrl);
  }, [card]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(card.publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSharedMessage("Copy failed. Please copy the URL from your browser.");
    }
  }, [card.publicUrl]);

  const handleShare = useCallback(async () => {
    const displayName = card.profile.fullName || card.title;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${displayName} — TapToSaveMe`,
          text: card.profile.designation
            ? `${displayName} · ${card.profile.designation}`
            : `Connect with ${displayName}`,
          url: card.publicUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    await handleCopyLink();
    setSharedMessage("Link copied to clipboard.");
    setTimeout(() => setSharedMessage(null), 2500);
  }, [card, handleCopyLink]);

  return {
    copied,
    sharedMessage,
    handleSaveContact,
    handleCopyLink,
    handleShare,
  };
}
