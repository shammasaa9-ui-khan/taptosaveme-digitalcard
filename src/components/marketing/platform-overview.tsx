import { CreditCard, Layers, Lock, Nfc } from "lucide-react";
import { CARD_DESIGNS, PACKAGE_TIERS } from "@/constants";
import { SectionHeader } from "@/components/shared";
import { Badge, SurfaceCard } from "@/components/ui";

const PLATFORM_PILLARS = [
  {
    title: "NFC Profile Sharing",
    description:
      "Every physical card links cleanly to a dedicated /card/[slug] public profile route.",
    icon: Nfc,
  },
  {
    title: "Five Card Designs",
    description:
      "Modular architecture engineered to support five distinct digital card themes and layouts.",
    icon: CreditCard,
  },
  {
    title: "Tiered Packages",
    description:
      "Structured for Core, Core Plus, Core Pro, and Select tiers without hardcoding permissions.",
    icon: Layers,
  },
  {
    title: "Strict Role Isolation",
    description:
      "Separate server-verified portals for Customers, Admins, and Super Admins.",
    icon: Lock,
  },
] as const;

export function PlatformOverview() {
  return (
    <section className="mx-auto max-w-6xl space-y-16 px-4 py-16 sm:px-6 lg:px-8">
      <div>
        <SectionHeader
          eyebrow="Architecture Foundation"
          title="Built for reliability, speed, and growth"
          description="Phase 1 establishes the clean modular foundation for public marketing, digital profiles, and secure multi-role administration."
        />

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <SurfaceCard key={pillar.title} className="flex flex-col gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {pillar.description}
                </p>
              </SurfaceCard>
            );
          })}
        </div>
      </div>

      <div>
        <SectionHeader
          eyebrow="Card Designs"
          title="Prepared for 5 signature card styles"
          description="Design templates will be activated in the Digital Card Generator phase."
        />

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CARD_DESIGNS.map((design, index) => (
            <SurfaceCard
              key={design.id}
              className="flex flex-col justify-between gap-3 bg-gradient-to-b from-white to-violet-50/40"
            >
              <div>
                <Badge variant="outline">Design {index + 1}</Badge>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  {design.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {design.description}
                </p>
              </div>
              <span className="font-mono text-[11px] text-violet-700">
                {design.id}
              </span>
            </SurfaceCard>
          ))}
        </div>
      </div>

      <div>
        <SectionHeader
          eyebrow="Packages"
          title="Four structured package tiers"
          description="Package definitions are scaffolded for Core, Core Plus, Core Pro, and Select. Feature permissions will be configured in a subsequent phase."
        />

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PACKAGE_TIERS.map((pkg) => (
            <SurfaceCard
              key={pkg.id}
              className="flex flex-col justify-between gap-4 border-violet-200/80"
            >
              <div>
                <Badge>{pkg.name}</Badge>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {pkg.tagline}
                </p>
              </div>
              <p className="border-t border-violet-100 pt-3 text-xs font-medium text-violet-700">
                Permissions finalized in Phase 2+
              </p>
            </SurfaceCard>
          ))}
        </div>
      </div>
    </section>
  );
}
