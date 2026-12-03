import Link from "next/link";
import { MARKETING_NAV_ITEMS, siteConfig } from "@/config";
import { ROUTES } from "@/constants";
import { BrandLogo } from "@/components/shared";

export function MarketingFooter() {
  return (
    <footer className="border-t border-violet-100 bg-gradient-to-b from-white to-violet-50/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2">
            <BrandLogo />
            <p className="max-w-sm text-sm leading-relaxed text-slate-600">
              {siteConfig.description}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {MARKETING_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-violet-700"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-900">
              Portals
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link
                  href={ROUTES.LOGIN}
                  className="transition-colors hover:text-violet-700"
                >
                  Customer Sign In
                </Link>
              </li>
              <li>
                <Link
                  href={ROUTES.REGISTER}
                  className="transition-colors hover:text-violet-700"
                >
                  Create Account
                </Link>
              </li>
              <li>
                <Link
                  href={ROUTES.DASHBOARD}
                  className="transition-colors hover:text-violet-700"
                >
                  Customer Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-violet-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>{siteConfig.fullName} — Phase 1 Foundation</p>
          <p>{siteConfig.supportEmail}</p>
        </div>
      </div>
    </footer>
  );
}
