"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  Search,
  ShieldOff,
  UserCheck,
  X,
} from "lucide-react";
import { PACKAGE_TIERS, ROUTES, type PackageTierId } from "@/constants";
import { canAccessCustomerDashboard } from "@/lib/permissions";
import { Badge, Button, SurfaceCard } from "@/components/ui";
import {
  changeCustomerPackageAction,
  toggleCustomerAccessAction,
} from "../services/actions";
import type { AdminCustomerRecord } from "../types";

interface CustomerManagementConsoleProps {
  initialCustomers: AdminCustomerRecord[];
  canManageStatus: boolean;
  canManagePackage: boolean;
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

export function CustomerManagementConsole({
  initialCustomers,
  canManageStatus,
  canManagePackage,
  portalLabel,
}: CustomerManagementConsoleProps) {
  const [customers, setCustomers] =
    useState<AdminCustomerRecord[]>(initialCustomers);
  const [searchQuery, setSearchQuery] = useState("");
  const [packageFilter, setPackageFilter] = useState<PackageTierId | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">(
    "all"
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return customers.filter((customer) => {
      if (packageFilter !== "all" && customer.packageTier !== packageFilter) {
        return false;
      }
      if (statusFilter === "active" && !customer.isActive) {
        return false;
      }
      if (statusFilter === "suspended" && customer.isActive) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        customer.fullName.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query) ||
        customer.companyName.toLowerCase().includes(query) ||
        customer.cards.some((card) => card.slug.toLowerCase().includes(query))
      );
    });
  }, [customers, packageFilter, searchQuery, statusFilter]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? null,
    [customers, selectedId]
  );

  function handleToggleAccess(customer: AdminCustomerRecord) {
    setFeedback(null);
    setBusyId(customer.id);

    startTransition(async () => {
      const result = await toggleCustomerAccessAction(
        customer.id,
        !customer.isActive
      );
      setBusyId(null);

      if (!result.success || !result.data) {
        setFeedback({ type: "error", text: result.message });
        return;
      }

      const updated = result.data;
      setCustomers((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                isActive: updated.isActive,
                suspendedAt: updated.suspendedAt,
              }
            : item
        )
      );
      setFeedback({ type: "success", text: result.message });
    });
  }

  function handlePackageChange(
    customer: AdminCustomerRecord,
    nextTier: PackageTierId
  ) {
    setFeedback(null);
    setBusyId(customer.id);

    startTransition(async () => {
      const result = await changeCustomerPackageAction(customer.id, nextTier);
      setBusyId(null);

      if (!result.success || !result.data) {
        setFeedback({ type: "error", text: result.message });
        return;
      }

      const updated = result.data;
      setCustomers((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                packageTier: updated.packageTier,
                allowCustomerDashboard: canAccessCustomerDashboard(
                  updated.packageTier
                ),
              }
            : item
        )
      );
      setFeedback({ type: "success", text: result.message });
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge>{portalLabel} · Customers</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Customer Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search customers, inspect profile and package details, review digital
            cards, and manage account access.
          </p>
        </div>
        <p className="text-xs font-semibold text-slate-500">
          Showing {filteredCustomers.length} of {customers.length} customers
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

      {/* Search & Filters */}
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
              placeholder="Search name, email, company, or card slug..."
              className="h-10 w-full rounded-xl border border-violet-200 pr-3 pl-9 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by package"
            value={packageFilter}
            onChange={(e) =>
              setPackageFilter(e.target.value as PackageTierId | "all")
            }
            className="h-10 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
          >
            <option value="all">All Packages</option>
            {PACKAGE_TIERS.map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "active" | "suspended")
            }
            className="h-10 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>
      </SurfaceCard>

      <div className="grid gap-6 xl:grid-cols-12">
        <SurfaceCard className={selectedCustomer ? "xl:col-span-7" : "xl:col-span-12"}>
          {filteredCustomers.length === 0 ? (
            <p className="rounded-xl border border-dashed border-violet-200 p-6 text-center text-sm text-slate-500">
              No customers match the current search or filter criteria.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-violet-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Package</th>
                    <th className="py-3 pr-4">Cards</th>
                    <th className="py-3 pr-4">Registered</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-100">
                  {filteredCustomers.map((customer) => {
                    const isBusy = busyId === customer.id && isPending;
                    const packageMeta = PACKAGE_TIERS.find(
                      (p) => p.id === customer.packageTier
                    );

                    return (
                      <tr
                        key={customer.id}
                        className={
                          selectedCustomer?.id === customer.id
                            ? "bg-violet-50/50"
                            : undefined
                        }
                      >
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900">
                            {customer.fullName || "Unnamed Customer"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {customer.email || "No email"}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          {canManagePackage ? (
                            <select
                              aria-label={`Package for ${customer.email || customer.id}`}
                              value={customer.packageTier}
                              disabled={isBusy}
                              onChange={(e) =>
                                handlePackageChange(
                                  customer,
                                  e.target.value as PackageTierId
                                )
                              }
                              className="h-8 rounded-lg border border-violet-200 bg-white px-2 text-xs font-medium text-slate-900"
                            >
                              {PACKAGE_TIERS.map((pkg) => (
                                <option key={pkg.id} value={pkg.id}>
                                  {pkg.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <Badge variant="outline">
                              {packageMeta?.name ?? customer.packageTier}
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs font-medium text-slate-700">
                          {customer.cards.length} card
                          {customer.cards.length === 1 ? "" : "s"}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          {formatDate(customer.createdAt)}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={customer.isActive ? "purple" : "neutral"}
                          >
                            {customer.isActive ? "Active" : "Suspended"}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setSelectedId(
                                  selectedId === customer.id ? null : customer.id
                                )
                              }
                            >
                              Details
                            </Button>
                            {canManageStatus ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() => handleToggleAccess(customer)}
                              >
                                {isBusy ? (
                                  <Loader2
                                    className="h-3.5 w-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : customer.isActive ? (
                                  <>
                                    <ShieldOff
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Suspend</span>
                                  </>
                                ) : (
                                  <>
                                    <UserCheck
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

        {/* Customer Detail Drawer / Card */}
        {selectedCustomer ? (
          <SurfaceCard className="space-y-5 xl:col-span-5">
            <div className="flex items-start justify-between gap-3 border-b border-violet-100 pb-4">
              <div>
                <Badge variant={selectedCustomer.isActive ? "purple" : "neutral"}>
                  {selectedCustomer.isActive ? "Active Access" : "Suspended"}
                </Badge>
                <h2 className="mt-2 text-lg font-bold text-slate-900">
                  {selectedCustomer.fullName || "Unnamed Customer"}
                </h2>
                <p className="text-xs text-slate-500">{selectedCustomer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close customer details"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-violet-50 hover:text-slate-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-violet-50/40 p-3">
                <p className="text-slate-500">Package</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {PACKAGE_TIERS.find((p) => p.id === selectedCustomer.packageTier)
                    ?.name ?? selectedCustomer.packageTier}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  {selectedCustomer.allowCustomerDashboard
                    ? "Dashboard included"
                    : "No customer dashboard"}
                </p>
              </div>
              <div className="rounded-xl bg-violet-50/40 p-3">
                <p className="text-slate-500">Registered Date</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {formatDate(selectedCustomer.createdAt)}
                </p>
                {selectedCustomer.suspendedAt ? (
                  <p className="mt-0.5 text-[11px] text-rose-700">
                    Suspended {formatDate(selectedCustomer.suspendedAt)}
                  </p>
                ) : (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>Good standing</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <p className="font-semibold uppercase tracking-wider text-slate-500">
                Profile Details
              </p>
              <div className="space-y-1.5 rounded-xl border border-violet-100 p-3">
                <p>
                  <span className="font-semibold">Company:</span>{" "}
                  {selectedCustomer.companyName || "—"}
                </p>
                <p>
                  <span className="font-semibold">Designation:</span>{" "}
                  {selectedCustomer.designation || "—"}
                </p>
                <p>
                  <span className="font-semibold">Phone:</span>{" "}
                  {selectedCustomer.phone || "—"}
                </p>
                <p>
                  <span className="font-semibold">Website:</span>{" "}
                  {selectedCustomer.website || "—"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-violet-700" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Digital Cards ({selectedCustomer.cards.length})
                </p>
              </div>

              {selectedCustomer.cards.length === 0 ? (
                <p className="rounded-xl border border-dashed border-violet-200 p-3 text-xs text-slate-500">
                  This customer has not created any digital cards yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedCustomer.cards.map((card) => (
                    <div
                      key={card.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-violet-100 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {card.title}
                        </p>
                        <p className="truncate font-mono text-xs text-violet-700">
                          /card/{card.slug}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant={card.isPublished ? "purple" : "neutral"}>
                          {card.isPublished ? "Published" : "Draft"}
                        </Badge>
                        {!card.isActive ? (
                          <Badge variant="neutral">Inactive</Badge>
                        ) : null}
                        {card.isPublished && card.isActive ? (
                          <Link
                            href={`${ROUTES.PUBLIC_CARD_BASE}/${card.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-lg border border-violet-200 px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-50"
                          >
                            <span>View</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </SurfaceCard>
        ) : null}
      </div>
    </div>
  );
}
