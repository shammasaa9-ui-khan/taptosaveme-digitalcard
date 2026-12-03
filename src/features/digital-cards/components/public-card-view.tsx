"use client";

import Link from "next/link";
import { ROUTES } from "@/constants";
import { BrandLogo } from "@/components/shared";
import { usePublicCardActions } from "../hooks";
import type { PublicDigitalCard } from "../types";
import { CardQrBox } from "./card-qr-box";
import { CardTemplateRenderer } from "./card-templates/card-template-renderer";

interface PublicCardViewProps {
  card: PublicDigitalCard;
}

export function PublicCardView({ card }: PublicCardViewProps) {
  const {
    copied,
    sharedMessage,
    handleSaveContact,
    handleCopyLink,
    handleShare,
  } = usePublicCardActions(card);

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 via-white to-violet-50/70 px-4 py-8 sm:py-12">
      <div className="mx-auto flex max-w-md flex-col items-center gap-6">
        <BrandLogo />

        {sharedMessage ? (
          <div
            role="status"
            className="w-full rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-center text-xs font-medium text-violet-900"
          >
            {sharedMessage}
          </div>
        ) : null}

        <CardTemplateRenderer
          card={card}
          onSaveContact={handleSaveContact}
          onShare={handleShare}
          onCopyUrl={handleCopyLink}
          copied={copied}
          qrCodeSlot={<CardQrBox url={card.publicUrl} slug={card.slug} compact />}
        />

        <p className="text-center text-xs text-slate-500">
          Powered by{" "}
          <Link
            href={ROUTES.HOME}
            className="font-semibold text-violet-700 hover:underline"
          >
            TapToSaveMe
          </Link>
        </p>
      </div>
    </div>
  );
}
