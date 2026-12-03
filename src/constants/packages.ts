export type PackageTierId = "core" | "core-plus" | "core-pro" | "select";

export interface PackageSummary {
  id: PackageTierId;
  name: string;
  tagline: string;
}

/**
 * Package tier catalog identifiers for TapToSaveMe.
 * Package-level feature permissions are intentionally deferred to Phase 2.
 */
export const PACKAGE_TIERS: readonly PackageSummary[] = [
  {
    id: "core",
    name: "Core",
    tagline: "Essential NFC and digital profile foundation.",
  },
  {
    id: "core-plus",
    name: "Core Plus",
    tagline: "Expanded profile customization for active professionals.",
  },
  {
    id: "core-pro",
    name: "Core Pro",
    tagline: "Advanced branding and lead capture capabilities.",
  },
  {
    id: "select",
    name: "Select",
    tagline: "Tailored digital card experience for teams and executives.",
  },
] as const;
