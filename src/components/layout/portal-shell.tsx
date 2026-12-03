"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CreditCard,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  Shield,
  ShoppingBag,
  User,
  Users,
  X,
} from "lucide-react";
import { useMobileMenu } from "@/hooks";
import { cn } from "@/lib/utils";
import type { PortalNavItem, UserRole } from "@/types";
import { BrandLogo } from "@/components/shared";
import { Badge } from "@/components/ui";
import { SignOutButton } from "@/features/authentication";

const PORTAL_ICONS: Record<PortalNavItem["iconKey"], typeof LayoutDashboard> = {
  "layout-dashboard": LayoutDashboard,
  user: User,
  "credit-card": CreditCard,
  users: Users,
  settings: Settings,
  package: Package,
  "shopping-bag": ShoppingBag,
  shield: Shield,
};

interface PortalShellProps {
  portalTitle: string;
  portalBadge: string;
  userEmail: string;
  userRole: UserRole;
  navItems: readonly PortalNavItem[];
  children: ReactNode;
}

export function PortalShell({
  portalTitle,
  portalBadge,
  userEmail,
  userRole,
  navItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const { isOpen, toggle, close } = useMobileMenu();

  const renderLinks = (onNavigate?: () => void) =>
    navItems.map((item) => {
      const Icon = PORTAL_ICONS[item.iconKey];
      const isActive = pathname === item.href;

      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
            isActive
              ? "bg-violet-700 text-white shadow-sm shadow-violet-700/20"
              : "text-slate-700 hover:bg-violet-50 hover:text-violet-900"
          )}
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{item.label}</span>
        </Link>
      );
    });

  return (
    <div className="min-h-screen bg-violet-50/40 text-slate-900 lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-violet-100 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-violet-100 px-5">
          <BrandLogo />
        </div>
        <div className="px-4 pt-5 pb-2">
          <Badge>{portalBadge}</Badge>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {portalTitle}
          </p>
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label={portalTitle}>
          {renderLinks()}
        </nav>
        <div className="space-y-3 border-t border-violet-100 p-4 text-xs text-slate-600">
          <div>
            <p className="truncate font-medium text-slate-900">{userEmail}</p>
            <p className="mt-0.5 capitalize text-violet-700">
              Role: {userRole.replace("_", " ")}
            </p>
          </div>
          <SignOutButton />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-violet-100 bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggle}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-100 text-slate-700 hover:bg-violet-50 lg:hidden"
              aria-label={isOpen ? "Close portal menu" : "Open portal menu"}
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {portalTitle}
              </p>
              <p className="text-xs text-slate-500 lg:hidden">{userEmail}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Badge variant="outline">{portalBadge}</Badge>
            <SignOutButton compact className="lg:hidden" />
          </div>
        </header>

        {isOpen ? (
          <nav
            className="space-y-1 border-b border-violet-100 bg-white p-3 lg:hidden"
            aria-label={`${portalTitle} mobile navigation`}
          >
            {renderLinks(close)}
          </nav>
        ) : null}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
