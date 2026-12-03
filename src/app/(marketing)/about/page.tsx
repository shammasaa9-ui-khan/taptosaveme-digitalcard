import type { Metadata } from "next";
import { ShieldCheck, Sparkles, Users } from "lucide-react";
import { SectionHeader } from "@/components/shared";
import { SurfaceCard } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
  description: "About the TapToSaveMe NFC and digital business card platform.",
};

const VALUES = [
  {
    title: "Instant Connections",
    description:
      "Replace paper cards with NFC-enabled digital profiles accessible from any modern smartphone browser.",
    icon: Sparkles,
  },
  {
    title: "Built for Teams & Individuals",
    description:
      "Designed from day one for solo creators, growing businesses, and enterprise staff directories.",
    icon: Users,
  },
  {
    title: "Security by Architecture",
    description:
      "Backed by Supabase Row Level Security and strict server-side separation of customer and admin portals.",
    icon: ShieldCheck,
  },
] as const;

export default function AboutPage() {
  return (
    <section className="mx-auto max-w-6xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeader
        eyebrow="About TapToSaveMe"
        title="Modern identity sharing, engineered cleanly"
        description="TapToSaveMe Digital Card combines tactile NFC hardware with a modular Next.js and Supabase web platform."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {VALUES.map((item) => {
          const Icon = item.icon;
          return (
            <SurfaceCard key={item.title} className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                {item.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </SurfaceCard>
          );
        })}
      </div>
    </section>
  );
}
