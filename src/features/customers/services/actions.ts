"use server";

import { revalidatePath } from "next/cache";
import { ROUTES, type PackageTierId } from "@/constants";
import { requireStaffActionContext } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  updateCustomerPackageSchema,
  updateCustomerStatusSchema,
} from "../schemas";
import type { CustomerActionResult } from "../types";
import {
  CustomerRepositoryError,
  setCustomerAccessStatus,
  updateCustomerPackageTier,
} from "./customer-repository";

function formatCustomerError(err: unknown, fallback: string): string {
  if (err instanceof CustomerRepositoryError || err instanceof Error) {
    return err.message;
  }
  return fallback;
}

async function syncCustomerPackageClaim(
  userId: string,
  packageTier: PackageTierId
): Promise<void> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    return;
  }

  try {
    const adminClient = createSupabaseAdminClient();
    await adminClient.auth.admin.updateUserById(userId, {
      app_metadata: { package_tier: packageTier },
    });
  } catch {
    // Non-fatal: customer_profiles remains authoritative.
  }
}

export async function toggleCustomerAccessAction(
  profileId: string,
  isActive: boolean
): Promise<CustomerActionResult<{ id: string; isActive: boolean; suspendedAt: string | null }>> {
  const ctx = await requireStaffActionContext("customers:manage_status");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = updateCustomerStatusSchema.safeParse({ profileId, isActive });
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid customer status update request.",
    };
  }

  try {
    const updated = await setCustomerAccessStatus(
      ctx.supabase,
      ctx.user,
      parsed.data.profileId,
      parsed.data.isActive
    );

    revalidatePath(ROUTES.SUPER_ADMIN);
    revalidatePath(ROUTES.SUPER_ADMIN_CUSTOMERS);
    revalidatePath(ROUTES.ADMIN);
    revalidatePath(ROUTES.ADMIN_CUSTOMERS);

    return {
      success: true,
      message: updated.isActive
        ? "Customer access activated."
        : "Customer access suspended.",
      data: {
        id: updated.id,
        isActive: updated.isActive,
        suspendedAt: updated.suspendedAt,
      },
    };
  } catch (err) {
    return {
      success: false,
      message: formatCustomerError(err, "Unable to update customer access."),
    };
  }
}

export async function changeCustomerPackageAction(
  profileId: string,
  packageTier: PackageTierId
): Promise<CustomerActionResult<{ id: string; packageTier: PackageTierId }>> {
  const ctx = await requireStaffActionContext("customers:manage_package");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = updateCustomerPackageSchema.safeParse({ profileId, packageTier });
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid package assignment request.",
    };
  }

  try {
    const updated = await updateCustomerPackageTier(
      ctx.supabase,
      ctx.user,
      parsed.data.profileId,
      parsed.data.packageTier
    );

    await syncCustomerPackageClaim(updated.userId, updated.packageTier);

    revalidatePath(ROUTES.SUPER_ADMIN);
    revalidatePath(ROUTES.SUPER_ADMIN_CUSTOMERS);
    revalidatePath(ROUTES.SUPER_ADMIN_PACKAGES);
    revalidatePath(ROUTES.ADMIN_CUSTOMERS);
    revalidatePath(ROUTES.DASHBOARD);

    return {
      success: true,
      message: `Package updated to ${updated.packageTier.toUpperCase()}.`,
      data: {
        id: updated.id,
        packageTier: updated.packageTier,
      },
    };
  } catch (err) {
    return {
      success: false,
      message: formatCustomerError(err, "Unable to update customer package."),
    };
  }
}
