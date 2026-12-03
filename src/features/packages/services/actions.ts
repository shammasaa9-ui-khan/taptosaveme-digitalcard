"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants";
import { requireStaffActionContext } from "@/lib/auth";
import {
  updatePackageConfigSchema,
  type UpdatePackageConfigInput,
} from "../schemas";
import type { ManagedPackageConfig, PackageActionResult } from "../types";
import {
  PackageRepositoryError,
  updatePackageConfiguration,
} from "./package-repository";

function formatPackageError(err: unknown, fallback: string): string {
  if (err instanceof PackageRepositoryError || err instanceof Error) {
    return err.message;
  }
  return fallback;
}

export async function updatePackageConfigAction(
  rawInput: UpdatePackageConfigInput
): Promise<PackageActionResult<ManagedPackageConfig>> {
  const ctx = await requireStaffActionContext("packages:manage");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = updatePackageConfigSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ??
        "Please review the package capability values.",
    };
  }

  try {
    const updated = await updatePackageConfiguration(
      ctx.supabase,
      ctx.user,
      parsed.data
    );

    revalidatePath(ROUTES.SUPER_ADMIN);
    revalidatePath(ROUTES.SUPER_ADMIN_PACKAGES);
    revalidatePath(ROUTES.DASHBOARD);
    revalidatePath(ROUTES.DASHBOARD_MY_CARD);

    return {
      success: true,
      message: `Updated ${updated.name} package capabilities.`,
      data: updated,
    };
  } catch (err) {
    return {
      success: false,
      message: formatPackageError(err, "Unable to update package configuration."),
    };
  }
}
