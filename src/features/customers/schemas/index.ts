import { z } from "zod";

export const packageTierSchema = z.enum(["core", "core-plus", "core-pro", "select"]);

export const updateCustomerStatusSchema = z.object({
  profileId: z.string().min(1, "Customer profile ID is required."),
  isActive: z.boolean(),
});

export const updateCustomerPackageSchema = z.object({
  profileId: z.string().min(1, "Customer profile ID is required."),
  packageTier: packageTierSchema,
});

export type UpdateCustomerStatusInput = z.infer<typeof updateCustomerStatusSchema>;
export type UpdateCustomerPackageInput = z.infer<typeof updateCustomerPackageSchema>;
