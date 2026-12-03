import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthenticatedUser, Database, Json } from "@/types";

export interface AuditLogInput {
  action: string;
  targetType: "customer" | "digital_card" | "package" | "staff_member";
  targetId: string;
  targetLabel?: string;
  details?: Json;
}

/**
 * Persists an administrative action entry into `admin_audit_logs`.
 * Runs with the authenticated actor's user ID so RLS prevents spoofing.
 */
export async function recordAdminAuditLog(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  input: AuditLogInput
): Promise<void> {
  const { error } = await supabase.from("admin_audit_logs").insert({
    actor_user_id: actor.id,
    actor_email: actor.email,
    actor_role: actor.role,
    action: input.action,
    target_type: input.targetType,
    target_id: input.targetId,
    target_label: input.targetLabel ?? "",
    details: input.details ?? {},
  });

  if (error) {
    console.error("[audit-logger] Failed to insert admin audit log:", error.message);
  }
}
