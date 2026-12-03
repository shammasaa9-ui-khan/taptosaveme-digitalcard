"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { MARKETING_NAV_ITEMS } from "@/config";
import { ROUTES } from "@/constants";
import { useMobileMenu } from "@/hooks";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/shared";
import { LinkButton } from "@/components/ui";

export function MarketingHeader() {
  const pathname = usePathname();
  const { isOpen, toggle, close } = useMobileMenu();

  return (
    <header className="sticky top-0 z-40 border-b border-violet-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {MARKETING_NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-violet-50 text-violet-800"
                    : "text-slate-600 hover:bg-violet-50/60 hover:text-violet-800"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <LinkButton href={ROUTES.LOGIN} variant="ghost" size="sm">
            Sign In
          </LinkButton>
          <LinkButton href={ROUTES.REGISTER} variant="primary" size="sm">
            Get Started
          </LinkButton>
        </div>

        <button
          type="button"
          onClick={toggle}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-100 text-slate-700 hover:bg-violet-50 md:hidden"
          aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isOpen}
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isOpen ? (
        <div className="border-t border-violet-100 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {MARKETING_NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={close}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-violet-50 text-violet-800"
                      : "text-slate-700 hover:bg-violet-50/70"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-violet-100 pt-4">
            <LinkButton
              href={ROUTES.LOGIN}
              variant="outline"
              size="sm"
              className="w-full"
            >
              Sign In
            </LinkButton>
            <LinkButton
              href={ROUTES.REGISTER}
              variant="primary"
              size="sm"
              className="w-full"
            >
              Get Started
            </LinkButton>
          </div>
        </div>
      ) : null}
    </header>
  );
}
