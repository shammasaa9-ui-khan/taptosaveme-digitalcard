"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Power,
  PowerOff,
  Search,
  X,
} from "lucide-react";
import { ROUTES } from "@/constants";
import { Badge, Button, SurfaceCard } from "@/components/ui";
import {
  adminPreviewCardAction,
  adminToggleCardActiveAction,
  adminToggleCardPublishAction,
} from "../services/admin-actions";
import type { AdminDigitalCardRecord, PublicDigitalCard } from "../types";
import { CardTemplateRenderer } from "./card-templates/card-template-renderer";

interface AdminCardsConsoleProps {
  initialCards: AdminDigitalCardRecord[];
  canPublish: boolean;
  canManageStatus: boolean;
  portalLabel: "Super Admin" | "Admin";
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminCardsConsole({
  initialCards,
  canPublish,
  canManageStatus,
  portalLabel,
}: AdminCardsConsoleProps) {
  const [cards, setCards] = useState<AdminDigitalCardRecord[]>(initialCards);
  const [searchQuery, setSearchQuery] = useState("");
  const [publishFilter, setPublishFilter] = useState<
    "all" | "published" | "unpublished"
  >("all");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [previewCard, setPreviewCard] = useState<PublicDigitalCard | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredCards = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (publishFilter === "published" && !card.isPublished) {
        return false;
      }
      if (publishFilter === "unpublished" && card.isPublished) {
        return false;
      }
      if (activeFilter === "active" && !card.isActive) {
        return false;
      }
      if (activeFilter === "inactive" && card.isActive) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        card.slug.toLowerCase().includes(query) ||
        card.title.toLowerCase().includes(query) ||
        (card.ownerName ?? "").toLowerCase().includes(query)
      );
    });
  }, [activeFilter, cards, publishFilter, searchQuery]);

  function handleTogglePublish(card: AdminDigitalCardRecord) {
    setFeedback(null);
    setBusyId(card.id);

    startTransition(async () => {
      const result = await adminToggleCardPublishAction(
        card.id,
        !card.isPublished
      );
      setBusyId(null);

      if (!result.success || !result.data) {
        setFeedback({
          type: "error",
          text: result.message ?? "Unable to update publish status.",
        });
        return;
      }

      const updated = result.data;
      setCards((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? { ...item, isPublished: updated.isPublished }
            : item
        )
      );
      setFeedback({
        type: "success",
        text: result.message ?? "Publish status updated.",
      });
    });
  }

  function handleToggleActive(card: AdminDigitalCardRecord) {
    setFeedback(null);
    setBusyId(card.id);

    startTransition(async () => {
      const result = await adminToggleCardActiveAction(card.id, !card.isActive);
      setBusyId(null);

      if (!result.success || !result.data) {
        setFeedback({
          type: "error",
          text: result.message ?? "Unable to update active status.",
        });
        return;
      }

      const updated = result.data;
      setCards((prev) =>
        prev.map((item) =>
          item.id === updated.id ? { ...item, isActive: updated.isActive } : item
        )
      );
      setFeedback({
        type: "success",
        text: result.message ?? "Card status updated.",
      });
    });
  }

  function handlePreview(card: AdminDigitalCardRecord) {
    setFeedback(null);
    setBusyId(card.id);

    startTransition(async () => {
      const result = await adminPreviewCardAction(card.id);
      setBusyId(null);

      if (!result.success || !result.data) {
        setFeedback({
          type: "error",
          text: result.message ?? "Unable to load card preview.",
        });
        return;
      }

      setPreviewCard(result.data);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge>{portalLabel} · Digital Cards</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Digital Card Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search cards by customer name or slug, preview public card layouts,
            and manage publication or activation state.
          </p>
        </div>
        <p className="text-xs font-semibold text-slate-500">
          Showing {filteredCards.length} of {cards.length} cards
        </p>
      </div>

      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === "success"
              ? "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              : "rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      <SurfaceCard className="p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer name, card title, or slug..."
              className="h-10 w-full rounded-xl border border-violet-200 pr-3 pl-9 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by publish state"
            value={publishFilter}
            onChange={(e) =>
              setPublishFilter(
                e.target.value as "all" | "published" | "unpublished"
              )
            }
            className="h-10 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
          >
            <option value="all">All Publish States</option>
            <option value="published">Published Only</option>
            <option value="unpublished">Unpublished Only</option>
          </select>

          <select
            aria-label="Filter by active state"
            value={activeFilter}
            onChange={(e) =>
              setActiveFilter(e.target.value as "all" | "active" | "inactive")
            }
            className="h-10 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
          >
            <option value="all">All Active States</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated Only</option>
          </select>
        </div>
      </SurfaceCard>

      <div className="grid gap-6 xl:grid-cols-12">
        <SurfaceCard className={previewCard ? "xl:col-span-7" : "xl:col-span-12"}>
          {filteredCards.length === 0 ? (
            <p className="rounded-xl border border-dashed border-violet-200 p-6 text-center text-sm text-slate-500">
              No digital cards match your current search or filter settings.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-violet-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">Card & Slug</th>
                    <th className="py-3 pr-4">Owner / Design</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Updated</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-100">
                  {filteredCards.map((card) => {
                    const isBusy = busyId === card.id && isPending;
                    const isPubliclyLive = card.isPublished && card.isActive;

                    return (
                      <tr key={card.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900">
                            {card.title}
                          </p>
                          <p className="font-mono text-xs text-violet-700">
                            /card/{card.slug}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <p className="text-xs font-medium text-slate-800">
                            {card.ownerName ?? "Protected Customer"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {card.designName}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant={card.isPublished ? "purple" : "neutral"}>
                              {card.isPublished ? "Published" : "Unpublished"}
                            </Badge>
                            <Badge variant={card.isActive ? "outline" : "neutral"}>
                              {card.isActive ? "Active" : "Deactivated"}
                            </Badge>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          {formatDate(card.updatedAt)}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isBusy}
                              onClick={() => handlePreview(card)}
                            >
                              {isBusy ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                "Preview"
                              )}
                            </Button>

                            {isPubliclyLive ? (
                              <Link
                                href={`${ROUTES.PUBLIC_CARD_BASE}/${card.slug}`}
                                target="_blank"
                                className="inline-flex h-9 items-center gap-1 rounded-xl border border-violet-200 px-3 text-xs font-semibold text-violet-700 hover:bg-violet-50"
                              >
                                <span>Live</span>
                                <ExternalLink
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              </Link>
                            ) : null}

                            {canPublish ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() => handleTogglePublish(card)}
                              >
                                {card.isPublished ? (
                                  <>
                                    <EyeOff
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Unpublish</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Publish</span>
                                  </>
                                )}
                              </Button>
                            ) : null}

                            {canManageStatus ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() => handleToggleActive(card)}
                              >
                                {card.isActive ? (
                                  <>
                                    <PowerOff
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Deactivate</span>
                                  </>
                                ) : (
                                  <>
                                    <Power
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Activate</span>
                                  </>
                                )}
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>

        {previewCard ? (
          <SurfaceCard className="space-y-4 xl:col-span-5">
            <div className="flex items-start justify-between gap-2 border-b border-violet-100 pb-3">
              <div>
                <Badge>Public Card Preview</Badge>
                <p className="mt-1.5 font-mono text-xs text-violet-700">
                  /card/{previewCard.slug}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                aria-label="Close card preview"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-violet-50 hover:text-slate-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mx-auto max-w-sm">
              <CardTemplateRenderer
                card={previewCard}
                previewMode
                onSaveContact={() => undefined}
                onShare={() => undefined}
                onCopyUrl={() => undefined}
              />
            </div>
          </SurfaceCard>
        ) : null}
      </div>
    </div>
  );
}
