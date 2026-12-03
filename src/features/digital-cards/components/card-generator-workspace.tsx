"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  CARD_DESIGNS,
  ROUTES,
  type CardDesignId,
  type PackageTierId,
} from "@/constants";
import { canCreateAdditionalCard, canUseCardDesign, getPackageCapabilities } from "@/lib/permissions";
import { buildPublicCardUrl, cn } from "@/lib/utils";
import { Badge, Button, LinkButton, SurfaceCard } from "@/components/ui";
import { usePublicCardActions } from "../hooks";
import {
  digitalCardSchema,
  normalizeSlug,
  type DigitalCardInput,
} from "../schemas";
import {
  saveDigitalCardAction,
  toggleCardPublishAction,
} from "../services/actions";
import type {
  CustomerProfileData,
  DigitalCardRecord,
  PublicDigitalCard,
  SocialLinksMap,
} from "../types";
import { CardQrBox } from "./card-qr-box";
import { CardTemplateRenderer } from "./card-templates/card-template-renderer";

interface CardGeneratorWorkspaceProps {
  profile: CustomerProfileData | null;
  initialCards: DigitalCardRecord[];
}

const EMPTY_SOCIALS: SocialLinksMap = {
  instagram: "",
  facebook: "",
  linkedin: "",
  youtube: "",
};

function createDraftFromCard(
  card: DigitalCardRecord | null,
  profile: CustomerProfileData | null
): DigitalCardInput {
  if (card) {
    return {
      title: card.title,
      slug: card.slug,
      designSlug: card.designSlug,
      isPublished: card.isPublished,
      socialLinks: { ...card.socialLinks },
    };
  }

  const suggestedSlug = normalizeSlug(profile?.fullName || "my-digital-card");
  return {
    title: profile?.fullName ? `${profile.fullName}'s Card` : "My Digital Card",
    slug: suggestedSlug.length >= 3 ? suggestedSlug : "my-digital-card",
    designSlug: "signature-violet",
    isPublished: false,
    socialLinks: { ...EMPTY_SOCIALS },
  };
}

export function CardGeneratorWorkspace({
  profile,
  initialCards,
}: CardGeneratorWorkspaceProps) {
  const [cards, setCards] = useState<DigitalCardRecord[]>(initialCards);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(
    initialCards[0]?.id ?? null
  );
  const [draft, setDraft] = useState<DigitalCardInput>(() =>
    createDraftFromCard(initialCards[0] ?? null, profile)
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [isSaving, startSaveTransition] = useTransition();
  const [isTogglingPublish, startPublishTransition] = useTransition();

  const packageTier: PackageTierId = profile?.packageTier ?? "core";
  const capabilities = getPackageCapabilities(packageTier);
  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedCardId) ?? null,
    [cards, selectedCardId]
  );

  const canCreateNew = canCreateAdditionalCard(packageTier, cards.length);
  const normalizedSlug = normalizeSlug(draft.slug);
  const publicUrl = buildPublicCardUrl(normalizedSlug || "preview");

  const previewCard: PublicDigitalCard = useMemo(
    () => ({
      id: selectedCard?.id ?? "preview",
      slug: normalizedSlug || "preview",
      title: draft.title || "My Digital Card",
      designSlug: draft.designSlug,
      publicUrl,
      profile: {
        fullName: profile?.fullName || "Your Name",
        designation: profile?.designation ?? "Your Title",
        companyName: profile?.companyName ?? "",
        avatarUrl: profile?.avatarUrl ?? null,
        phone: profile?.phone ?? "",
        whatsapp: profile?.whatsapp ?? "",
        email: profile?.email ?? "",
        website: profile?.website ?? "",
        address: profile?.address ?? "",
        bio: profile?.bio ?? "",
      },
      socialLinks: draft.socialLinks,
    }),
    [draft, normalizedSlug, profile, publicUrl, selectedCard?.id]
  );

  const { copied, handleSaveContact, handleCopyLink, handleShare } =
    usePublicCardActions(previewCard);

  function selectCard(card: DigitalCardRecord | null) {
    setSelectedCardId(card?.id ?? null);
    setDraft(createDraftFromCard(card, profile));
    setFieldErrors({});
    setStatusMessage(null);
  }

  function updateSocial(platform: keyof SocialLinksMap, value: string) {
    setDraft((prev) => ({
      ...prev,
      socialLinks: {
        ...prev.socialLinks,
        [platform]: value,
      },
    }));
    if (fieldErrors.socialLinks) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.socialLinks;
        return next;
      });
    }
  }

  function handleSaveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage(null);

    const parsed = digitalCardSchema.safeParse(draft);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setStatusMessage({
        type: "error",
        text: "Please fix the highlighted fields before saving.",
      });
      return;
    }

    startSaveTransition(async () => {
      const result = await saveDigitalCardAction(selectedCardId, parsed.data);
      if (result.success && result.data) {
        const savedCard = result.data;
        setCards((prev) => {
          const exists = prev.some((c) => c.id === savedCard.id);
          return exists
            ? prev.map((c) => (c.id === savedCard.id ? savedCard : c))
            : [...prev, savedCard];
        });
        setSelectedCardId(savedCard.id);
        setDraft(createDraftFromCard(savedCard, profile));
        setFieldErrors({});
        setStatusMessage({
          type: "success",
          text: result.message ?? "Digital card saved.",
        });
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setStatusMessage({
          type: "error",
          text: result.message ?? "Unable to save digital card.",
        });
      }
    });
  }

  function handleTogglePublish() {
    if (!selectedCard) {
      setDraft((prev) => ({ ...prev, isPublished: !prev.isPublished }));
      return;
    }

    const nextState = !selectedCard.isPublished;
    setStatusMessage(null);

    startPublishTransition(async () => {
      const result = await toggleCardPublishAction(selectedCard.id, nextState);
      if (result.success && result.data) {
        const updated = result.data;
        setCards((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        );
        setDraft((prev) => ({ ...prev, isPublished: updated.isPublished }));
        setStatusMessage({
          type: "success",
          text: result.message ?? "Publish status updated.",
        });
      } else {
        setStatusMessage({
          type: "error",
          text: result.message ?? "Unable to update publish status.",
        });
      }
    });
  }

  if (!profile) {
    return (
      <SurfaceCard className="space-y-4 border-dashed border-violet-200 p-8 text-center">
        <Badge>Profile Required</Badge>
        <h2 className="text-xl font-bold text-slate-900">
          Complete your profile first
        </h2>
        <p className="mx-auto max-w-md text-sm text-slate-600">
          Save your name, contact details, and optional photo in your customer
          profile before creating your digital card.
        </p>
        <div className="pt-2">
          <LinkButton href={ROUTES.DASHBOARD_PROFILE}>
            Go to Profile Editor
          </LinkButton>
        </div>
      </SurfaceCard>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Package: {packageTier.replace("-", " ").toUpperCase()}</Badge>
          <Badge variant="outline">
            Cards: {cards.length} / {capabilities.maxCards}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => selectCard(card)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
                selectedCardId === card.id
                  ? "bg-violet-700 text-white"
                  : "border border-violet-200 bg-white text-slate-700 hover:bg-violet-50"
              )}
            >
              {card.title}
            </button>
          ))}

          {canCreateNew && selectedCardId !== null ? (
            <button
              type="button"
              onClick={() => selectCard(null)}
              className="inline-flex items-center gap-1 rounded-xl border border-dashed border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Card</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <SurfaceCard>
            <form onSubmit={handleSaveCard} className="space-y-6" noValidate>
              <div className="flex flex-col gap-3 border-b border-violet-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedCard ? "Edit Digital Card" : "Create Digital Card"}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Configure your public URL, design template, and social links.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleTogglePublish}
                  disabled={isTogglingPublish}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors",
                    draft.isPublished
                      ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                      : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                  )}
                >
                  {isTogglingPublish ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : draft.isPublished ? (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {draft.isPublished ? "Published (Public)" : "Unpublished (Private)"}
                  </span>
                </button>
              </div>

              {statusMessage ? (
                <div
                  role="status"
                  className={
                    statusMessage.type === "success"
                      ? "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                      : "rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
                  }
                >
                  {statusMessage.text}
                </div>
              ) : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="card-title"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Card Title *
                  </label>
                  <input
                    id="card-title"
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. Executive NFC Card"
                    className="mt-1.5 h-11 w-full rounded-xl border border-violet-200 bg-white px-3.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
                  />
                  {fieldErrors.title?.[0] ? (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.title[0]}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="card-slug"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Unique Public URL Slug *
                  </label>
                  <input
                    id="card-slug"
                    type="text"
                    value={draft.slug}
                    disabled={!capabilities.allowCustomSlug && Boolean(selectedCard)}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        slug: normalizeSlug(e.target.value),
                      }))
                    }
                    placeholder="ayesha-perera"
                    className="mt-1.5 h-11 w-full rounded-xl border border-violet-200 bg-white px-3.5 font-mono text-sm text-slate-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20 disabled:bg-slate-50"
                  />
                  {fieldErrors.slug?.[0] ? (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.slug[0]}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-800">
                    Choose Card Design
                  </span>
                  <span className="text-xs text-slate-500">
                    5 templates available
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {CARD_DESIGNS.map((design) => {
                    const allowed = canUseCardDesign(packageTier, design.id);
                    const isSelected = draft.designSlug === design.id;
                    return (
                      <button
                        key={design.id}
                        type="button"
                        disabled={!allowed}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            designSlug: design.id as CardDesignId,
                          }))
                        }
                        className={cn(
                          "flex flex-col items-start gap-1.5 rounded-2xl border p-4 text-left transition-all",
                          isSelected
                            ? "border-violet-700 bg-violet-50/70 ring-2 ring-violet-700/20"
                            : "border-violet-100 bg-white hover:border-violet-300",
                          !allowed && "cursor-not-allowed opacity-55"
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {design.name}
                          </span>
                          {!allowed ? (
                            <Lock className="h-3.5 w-3.5 text-slate-400" />
                          ) : isSelected ? (
                            <Sparkles className="h-4 w-4 text-violet-700" />
                          ) : null}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600">
                          {design.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {capabilities.allowSocialLinks ? (
                <div className="space-y-4 border-t border-violet-100 pt-5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Social Media Links
                  </h3>
                  {fieldErrors.socialLinks?.[0] ? (
                    <p className="text-xs text-rose-600">
                      {fieldErrors.socialLinks[0]}
                    </p>
                  ) : null}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(
                      [
                        ["instagram", "Instagram URL", "https://instagram.com/..."],
                        ["facebook", "Facebook URL", "https://facebook.com/..."],
                        ["linkedin", "LinkedIn URL", "https://linkedin.com/in/..."],
                        ["youtube", "YouTube URL", "https://youtube.com/@..."],
                      ] as const
                    ).map(([platform, label, placeholder]) => (
                      <div key={platform}>
                        <label
                          htmlFor={`social-${platform}`}
                          className="block text-xs font-medium text-slate-700"
                        >
                          {label}
                        </label>
                        <input
                          id={`social-${platform}`}
                          type="url"
                          value={draft.socialLinks[platform]}
                          onChange={(e) => updateSocial(platform, e.target.value)}
                          placeholder={placeholder}
                          className="mt-1 h-10 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-violet-100 pt-5">
                <Link
                  href={ROUTES.DASHBOARD_PROFILE}
                  className="text-xs font-semibold text-violet-700 hover:underline"
                >
                  Edit contact details &amp; photo
                </Link>

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Saving Card...</span>
                    </>
                  ) : selectedCard ? (
                    "Save Card Changes"
                  ) : (
                    "Create Digital Card"
                  )}
                </Button>
              </div>
            </form>
          </SurfaceCard>

          <SurfaceCard className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Share &amp; QR Distribution
            </h3>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 rounded-xl border border-violet-100 bg-violet-50/50 px-3.5 py-2.5 font-mono text-xs text-violet-900">
                <span className="block truncate">{publicUrl}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Link</span>
                    </>
                  )}
                </Button>
                {selectedCard?.isPublished ? (
                  <Link
                    href={`${ROUTES.PUBLIC_CARD_BASE}/${selectedCard.slug}`}
                    target="_blank"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 text-sm font-semibold text-white hover:bg-violet-800"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </div>

            {capabilities.allowQrDownload ? (
              <CardQrBox
                url={publicUrl}
                slug={normalizedSlug || "taptosaveme-card"}
                compact
              />
            ) : null}
          </SurfaceCard>
        </div>

        <div className="space-y-3 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600">
              Live Mobile Preview
            </h2>
            <Badge variant="outline">
              {CARD_DESIGNS.find((d) => d.id === draft.designSlug)?.name}
            </Badge>
          </div>
          <div className="rounded-3xl border border-violet-100 bg-violet-50/50 p-4 sm:p-6">
            <CardTemplateRenderer
              card={previewCard}
              onSaveContact={handleSaveContact}
              onShare={handleShare}
              onCopyUrl={handleCopyLink}
              copied={copied}
              previewMode
            />
          </div>
        </div>
      </div>
    </div>
  );
}
