import { z } from "zod";
import { STAFF_ROLES } from "@/constants";

export const staffRoleSchema = z.enum([
  STAFF_ROLES[0],
  STAFF_ROLES[1],
  STAFF_ROLES[2],
  STAFF_ROLES[3],
  STAFF_ROLES[4],
  STAFF_ROLES[5],
]);

export const assignStaffSchema = z.object({
  email: z.string().trim().email("Enter a valid user email address.").toLowerCase(),
  fullName: z
    .string()
    .trim()
    .max(120, "Full name must be 120 characters or fewer.")
    .optional()
    .default(""),
  role: staffRoleSchema,
});

export const updateStaffRoleSchema = z.object({
  staffId: z.string().min(1, "Staff record ID is required."),
  role: staffRoleSchema,
});

export const updateStaffStatusSchema = z.object({
  staffId: z.string().min(1, "Staff record ID is required."),
  isActive: z.boolean(),
});

export type AssignStaffInput = z.infer<typeof assignStaffSchema>;
export type UpdateStaffRoleInput = z.infer<typeof updateStaffRoleSchema>;
export type UpdateStaffStatusInput = z.infer<typeof updateStaffStatusSchema>;
