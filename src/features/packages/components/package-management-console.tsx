"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Lock, Package, Save } from "lucide-react";
import { CARD_DESIGNS, type CardDesignId, type PackageTierId } from "@/constants";
import { Badge, Button, SurfaceCard } from "@/components/ui";
import { updatePackageConfigAction } from "../services/actions";
import type { ManagedPackageConfig } from "../types";

interface PackageManagementConsoleProps {
  initialPackages: ManagedPackageConfig[];
  canManagePackages: boolean;
}

export function PackageManagementConsole({
  initialPackages,
  canManagePackages,
}: PackageManagementConsoleProps) {
  const [packages, setPackages] =
    useState<ManagedPackageConfig[]>(initialPackages);
  const [savingId, setSavingId] = useState<PackageTierId | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function updateDraft(
    packageId: PackageTierId,
    updater: (pkg: ManagedPackageConfig) => ManagedPackageConfig
  ) {
    setPackages((prev) =>
      prev.map((pkg) => (pkg.packageId === packageId ? updater(pkg) : pkg))
    );
  }

  function toggleDesign(packageId: PackageTierId, designId: CardDesignId) {
    updateDraft(packageId, (pkg) => {
      const exists = pkg.allowedDesigns.includes(designId);
      if (exists && pkg.allowedDesigns.length <= 1) {
        return pkg;
      }
      return {
        ...pkg,
        allowedDesigns: exists
          ? pkg.allowedDesigns.filter((d) => d !== designId)
          : [...pkg.allowedDesigns, designId],
      };
    });
  }

  function handleSave(pkg: ManagedPackageConfig) {
    setFeedback(null);
    setSavingId(pkg.packageId);

    startTransition(async () => {
      const result = await updatePackageConfigAction({
        packageId: pkg.packageId,
        maxCards: pkg.maxCards,
        allowedDesigns: pkg.allowedDesigns,
        allowQrDownload: pkg.allowQrDownload,
        allowSocialLinks: pkg.allowSocialLinks,
        allowCustomSlug: pkg.allowCustomSlug,
      });
      setSavingId(null);

      if (!result.success || !result.data) {
        setFeedback({ type: "error", text: result.message });
        return;
      }

      const updated = result.data;
      setPackages((prev) =>
        prev.map((item) =>
          item.packageId === updated.packageId
            ? { ...updated, customerCount: item.customerCount }
            : item
        )
      );
      setFeedback({ type: "success", text: result.message });
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge>Super Admin · Packages</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Package Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Centrally configure capabilities for Core, Core Plus, Core Pro, and
          Select. Customer Dashboard access rules remain locked per business
          policy.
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

      <div className="grid gap-6 lg:grid-cols-2">
        {packages.map((pkg) => {
          const isSaving = savingId === pkg.packageId && isPending;

          return (
            <SurfaceCard key={pkg.packageId} className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-100 pb-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                    <Package className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">
                        {pkg.name}
                      </h2>
                      <code className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                        {pkg.packageId}
                      </code>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {pkg.tagline}
                    </p>
                  </div>
                </div>

                <Badge variant="outline">
                  {pkg.customerCount} customer{pkg.customerCount === 1 ? "" : "s"}
                </Badge>
              </div>

              {/* Locked Dashboard Access Policy */}
              <div className="flex items-center justify-between rounded-xl border border-violet-100 bg-violet-50/40 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-violet-700" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Customer Dashboard Access
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Policy rule locked by package tier
                    </p>
                  </div>
                </div>
                <Badge variant={pkg.allowCustomerDashboard ? "purple" : "neutral"}>
                  {pkg.allowCustomerDashboard
                    ? "Included"
                    : "Not Included"}
                </Badge>
              </div>

              {/* Configurable Capabilities */}
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`max-cards-${pkg.packageId}`}
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Max Digital Cards
                    </label>
                    <input
                      id={`max-cards-${pkg.packageId}`}
                      type="number"
                      min={1}
                      max={100}
                      disabled={!canManagePackages || isSaving}
                      value={pkg.maxCards}
                      onChange={(e) => {
                        const parsed = Number.parseInt(e.target.value, 10);
                        updateDraft(pkg.packageId, (curr) => ({
                          ...curr,
                          maxCards: Number.isNaN(parsed)
                            ? 1
                            : Math.max(1, Math.min(100, parsed)),
                        }));
                      }}
                      className="h-10 w-full rounded-xl border border-violet-200 px-3 text-sm text-slate-900 disabled:bg-slate-50"
                    />
                  </div>

                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-semibold text-slate-700">
                      Capability Switches
                    </p>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          disabled={!canManagePackages || isSaving}
                          checked={pkg.allowQrDownload}
                          onChange={(e) =>
                            updateDraft(pkg.packageId, (curr) => ({
                              ...curr,
                              allowQrDownload: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-violet-300 text-violet-700"
                        />
                        <span>Allow QR Code Download</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          disabled={!canManagePackages || isSaving}
                          checked={pkg.allowSocialLinks}
                          onChange={(e) =>
                            updateDraft(pkg.packageId, (curr) => ({
                              ...curr,
                              allowSocialLinks: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-violet-300 text-violet-700"
                        />
                        <span>Allow Social Links</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          disabled={!canManagePackages || isSaving}
                          checked={pkg.allowCustomSlug}
                          onChange={(e) =>
                            updateDraft(pkg.packageId, (curr) => ({
                              ...curr,
                              allowCustomSlug: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-violet-300 text-violet-700"
                        />
                        <span>Allow Custom Card Slug</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Allowed Card Designs ({pkg.allowedDesigns.length}/
                    {CARD_DESIGNS.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {CARD_DESIGNS.map((design) => {
                      const active = pkg.allowedDesigns.includes(design.id);
                      return (
                        <button
                          key={design.id}
                          type="button"
                          disabled={!canManagePackages || isSaving}
                          onClick={() => toggleDesign(pkg.packageId, design.id)}
                          className={
                            active
                              ? "inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-100 px-3 py-1.5 text-xs font-semibold text-violet-900"
                              : "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          }
                        >
                          {active ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : null}
                          <span>{design.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {canManagePackages ? (
                <div className="flex justify-end border-t border-violet-100 pt-4">
                  <Button
                    size="sm"
                    disabled={isSaving}
                    onClick={() => handleSave(pkg)}
                  >
                    {isSaving ? (
                      <>
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Package Rules</span>
                      </>
                    )}
                  </Button>
                </div>
              ) : null}
            </SurfaceCard>
          );
        })}
      </div>
    </div>
  );
}
