"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants";
import { requireStaffActionContext } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { StaffRole } from "@/types";
import {
  assignStaffSchema,
  updateStaffRoleSchema,
  updateStaffStatusSchema,
  type AssignStaffInput,
} from "../schemas";
import type { StaffActionResult, StaffMemberContract } from "../types";
import {
  assignStaffMemberByEmail,
  setStaffMemberStatus,
  StaffRepositoryError,
  updateStaffMemberRole,
  type ExternalUserResolution,
} from "./staff-repository";

function hasServiceRoleKey(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

async function resolveAuthUserByEmailServerOnly(
  email: string
): Promise<ExternalUserResolution | null> {
  if (!hasServiceRoleKey()) {
    return null;
  }

  try {
    const adminClient = createSupabaseAdminClient();
    const { data, error } = await adminClient.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });
    if (error || !data?.users) {
      return null;
    }

    const match = data.users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    );
    if (!match) {
      return null;
    }

    return {
      userId: match.id,
      email: match.email ?? email,
      fullName:
        typeof match.user_metadata?.full_name === "string"
          ? match.user_metadata.full_name
          : undefined,
    };
  } catch {
    return null;
  }
}

async function syncAuthAppMetadataRole(
  userId: string,
  role: StaffRole | "customer"
): Promise<void> {
  if (!hasServiceRoleKey()) {
    return;
  }

  try {
    const adminClient = createSupabaseAdminClient();
    await adminClient.auth.admin.updateUserById(userId, {
      app_metadata: { role },
    });
  } catch {
    // Non-fatal: DB staff_members remains the authoritative RBAC source.
  }
}

function formatStaffError(err: unknown, fallback: string): string {
  if (err instanceof StaffRepositoryError || err instanceof Error) {
    return err.message;
  }
  return fallback;
}

export async function assignStaffAction(
  rawInput: AssignStaffInput
): Promise<StaffActionResult<StaffMemberContract>> {
  const ctx = await requireStaffActionContext("staff:manage");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = assignStaffSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ?? "Please review the staff form fields.",
    };
  }

  try {
    const saved = await assignStaffMemberByEmail(
      ctx.supabase,
      ctx.user,
      parsed.data,
      resolveAuthUserByEmailServerOnly
    );

    await syncAuthAppMetadataRole(saved.userId, saved.role);

    revalidatePath(ROUTES.SUPER_ADMIN);
    revalidatePath(ROUTES.SUPER_ADMIN_STAFF);
    return {
      success: true,
      message: `Assigned ${saved.email} as ${saved.role.replace("_", " ")}.`,
      data: saved,
    };
  } catch (err) {
    return {
      success: false,
      message: formatStaffError(err, "Unable to assign staff member."),
    };
  }
}

export async function updateStaffRoleAction(
  staffId: string,
  role: StaffRole
): Promise<StaffActionResult<StaffMemberContract>> {
  const ctx = await requireStaffActionContext("staff:manage");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = updateStaffRoleSchema.safeParse({ staffId, role });
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid staff role request.",
    };
  }

  try {
    const updated = await updateStaffMemberRole(
      ctx.supabase,
      ctx.user,
      parsed.data.staffId,
      parsed.data.role
    );

    await syncAuthAppMetadataRole(
      updated.userId,
      updated.isActive ? updated.role : "customer"
    );

    revalidatePath(ROUTES.SUPER_ADMIN);
    revalidatePath(ROUTES.SUPER_ADMIN_STAFF);
    return {
      success: true,
      message: `Updated role for ${updated.email}.`,
      data: updated,
    };
  } catch (err) {
    return {
      success: false,
      message: formatStaffError(err, "Unable to update staff role."),
    };
  }
}

export async function toggleStaffStatusAction(
  staffId: string,
  isActive: boolean
): Promise<StaffActionResult<StaffMemberContract>> {
  const ctx = await requireStaffActionContext("staff:manage");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = updateStaffStatusSchema.safeParse({ staffId, isActive });
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid staff status update request.",
    };
  }

  try {
    const updated = await setStaffMemberStatus(
      ctx.supabase,
      ctx.user,
      parsed.data.staffId,
      parsed.data.isActive
    );

    await syncAuthAppMetadataRole(
      updated.userId,
      updated.isActive ? updated.role : "customer"
    );

    revalidatePath(ROUTES.SUPER_ADMIN);
    revalidatePath(ROUTES.SUPER_ADMIN_STAFF);
    return {
      success: true,
      message: updated.isActive
        ? `Activated staff member ${updated.email}.`
        : `Deactivated staff member ${updated.email}.`,
      data: updated,
    };
  } catch (err) {
    return {
      success: false,
      message: formatStaffError(err, "Unable to update staff status."),
    };
  }
}
