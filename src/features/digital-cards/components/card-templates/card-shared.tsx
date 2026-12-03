"use client";

import type { ReactNode } from "react";
import {
  Building2,
  Check,
  Copy,
  Download,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buildWhatsAppLink } from "../../services/vcard";
import type { PublicDigitalCard, SocialPlatform } from "../../types";

export interface CardTemplateProps {
  card: PublicDigitalCard;
  onSaveContact: () => void;
  onShare: () => void;
  onCopyUrl: () => void;
  copied?: boolean;
  qrCodeSlot?: ReactNode;
  previewMode?: boolean;
}

function SocialGlyph({ platform }: { platform: SocialPlatform }) {
  switch (platform) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3z" />
        </svg>
      );
  }
}

const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  youtube: "YouTube",
};

export function CardAvatar({
  avatarUrl,
  fullName,
  className,
  iconClassName,
}: {
  avatarUrl: string | null;
  fullName: string;
  className?: string;
  iconClassName?: string;
}) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={fullName || "Profile photo"}
        className={cn("object-cover", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center bg-violet-100 text-violet-700",
        className
      )}
      aria-label="Default profile avatar"
    >
      <User className={cn("h-8 w-8", iconClassName)} aria-hidden="true" />
    </div>
  );
}

export function CardSocialBar({
  socialLinks,
  buttonClassName,
}: {
  socialLinks: PublicDigitalCard["socialLinks"];
  buttonClassName?: string;
}) {
  const activeEntries = (
    Object.entries(socialLinks) as Array<[SocialPlatform, string]>
  ).filter(([, url]) => url.trim().length > 0);

  if (activeEntries.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      {activeEntries.map(([platform, url]) => {
        const label = SOCIAL_LABELS[platform];
        return (
          <a
            key={platform}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title={label}
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-xl transition-transform hover:scale-105",
              buttonClassName
            )}
          >
            <SocialGlyph platform={platform} />
          </a>
        );
      })}
    </div>
  );
}

export function CardContactRows({
  profile,
  rowClassName,
  iconWrapClassName,
  textClassName,
  subTextClassName,
}: {
  profile: PublicDigitalCard["profile"];
  rowClassName?: string;
  iconWrapClassName?: string;
  textClassName?: string;
  subTextClassName?: string;
}) {
  const whatsappUrl = buildWhatsAppLink(profile.whatsapp);

  const items = [
    profile.phone
      ? {
          key: "phone",
          label: "Phone",
          value: profile.phone,
          href: `tel:${profile.phone.replace(/\s+/g, "")}`,
          icon: Phone,
          external: false,
        }
      : null,
    whatsappUrl
      ? {
          key: "whatsapp",
          label: "WhatsApp",
          value: profile.whatsapp,
          href: whatsappUrl,
          icon: MessageCircle,
          external: true,
        }
      : null,
    profile.email
      ? {
          key: "email",
          label: "Email",
          value: profile.email,
          href: `mailto:${profile.email}`,
          icon: Mail,
          external: false,
        }
      : null,
    profile.website
      ? {
          key: "website",
          label: "Website",
          value: profile.website.replace(/^https?:\/\//i, ""),
          href: profile.website,
          icon: Globe,
          external: true,
        }
      : null,
    profile.address
      ? {
          key: "address",
          label: "Location",
          value: profile.address,
          href: null,
          icon: MapPin,
          external: false,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const Icon = item.icon;
        const content = (
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                iconWrapClassName
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-[11px] font-semibold uppercase tracking-wider",
                  subTextClassName
                )}
              >
                {item.label}
              </p>
              <p className={cn("truncate text-sm font-medium", textClassName)}>
                {item.value}
              </p>
            </div>
          </div>
        );

        if (!item.href) {
          return (
            <div key={item.key} className={cn("rounded-2xl p-3", rowClassName)}>
              {content}
            </div>
          );
        }

        return (
          <a
            key={item.key}
            href={item.href}
            target={item.external ? "_blank" : undefined}
            rel={item.external ? "noopener noreferrer" : undefined}
            className={cn(
              "block rounded-2xl p-3 transition-colors",
              rowClassName
            )}
          >
            {content}
          </a>
        );
      })}
    </div>
  );
}

export function CardPrimaryActions({
  onSaveContact,
  onShare,
  saveClassName,
  shareClassName,
}: {
  onSaveContact: () => void;
  onShare: () => void;
  saveClassName?: string;
  shareClassName?: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={onSaveContact}
        className={cn(
          "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors",
          saveClassName
        )}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Save Contact</span>
      </button>
      <button
        type="button"
        onClick={onShare}
        className={cn(
          "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors",
          shareClassName
        )}
      >
        <Share2 className="h-4 w-4" aria-hidden="true" />
        <span>Share</span>
      </button>
    </div>
  );
}

export function CardPublicUrlBar({
  publicUrl,
  onCopyUrl,
  copied,
  className,
  textClassName,
}: {
  publicUrl: string;
  onCopyUrl: () => void;
  copied?: boolean;
  className?: string;
  textClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs",
        className
      )}
    >
      <span className={cn("truncate font-mono", textClassName)}>{publicUrl}</span>
      <button
        type="button"
        onClick={onCopyUrl}
        className="inline-flex shrink-0 items-center gap-1 font-semibold hover:opacity-80"
        aria-label="Copy public card URL"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
}

export function CardCompanyLine({
  designation,
  companyName,
  className,
}: {
  designation: string;
  companyName: string;
  className?: string;
}) {
  if (!designation && !companyName) {
    return null;
  }

  return (
    <p
      className={cn(
        "inline-flex flex-wrap items-center justify-center gap-1.5 text-sm",
        className
      )}
    >
      {designation ? <span>{designation}</span> : null}
      {designation && companyName ? <span aria-hidden="true">·</span> : null}
      {companyName ? (
        <span className="inline-flex items-center gap-1 font-medium">
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          {companyName}
        </span>
      ) : null}
    </p>
  );
}
