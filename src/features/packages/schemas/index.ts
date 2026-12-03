import { z } from "zod";
import { CARD_DESIGNS } from "@/constants";

const designIds = CARD_DESIGNS.map((d) => d.id) as [string, ...string[]];

export const updatePackageConfigSchema = z.object({
  packageId: z.enum(["core", "core-plus", "core-pro", "select"]),
  maxCards: z.coerce
    .number()
    .int("Max cards must be a whole number.")
    .min(1, "Max cards must be at least 1.")
    .max(100, "Max cards cannot exceed 100."),
  allowedDesigns: z
    .array(z.enum(designIds))
    .min(1, "Select at least one card design template."),
  allowQrDownload: z.boolean(),
  allowSocialLinks: z.boolean(),
  allowCustomSlug: z.boolean(),
});

export type UpdatePackageConfigInput = z.infer<typeof updatePackageConfigSchema>;
