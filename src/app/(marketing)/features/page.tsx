import type { Metadata } from "next";
import { PlatformOverview } from "@/components/marketing";
import { SectionHeader } from "@/components/shared";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Explore TapToSaveMe digital card designs, tiered packages, and NFC profile capabilities.",
};

export default function FeaturesPage() {
  return (
    <div className="pt-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Features"
          title="Everything needed for smart digital cards"
          description="Modular architecture supporting five card designs, four package tiers, NFC profile URLs, and multi-role governance."
        />
      </div>
      <PlatformOverview />
    </div>
  );
}
