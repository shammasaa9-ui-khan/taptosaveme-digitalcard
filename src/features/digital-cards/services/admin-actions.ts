"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ROUTES } from "@/constants";
import { requireStaffActionContext } from "@/lib/auth";
import type { ActionResult, PublicDigitalCard } from "../types";
import {
  getAdminCardPreview,
  setAdminCardActiveStatus,
  setAdminCardPublishStatus,
} from "./admin-card-repository";
import { RepositoryError } from "./card-repository";

const toggleCardSchema = z.object({
  cardId: z.string().min(1, "Card ID is required."),
  nextState: z.boolean(),
});

const previewCardSchema = z.object({
  cardId: z.string().min(1, "Card ID is required."),
});

function formatAdminCardError(err: unknown, fallback: string): string {
  if (err instanceof RepositoryError || err instanceof Error) {
    return err.message;
  }
  return fallback;
}

export async function adminToggleCardPublishAction(
  cardId: string,
  isPublished: boolean
): Promise<ActionResult<{ id: string; slug: string; isPublished: boolean }>> {
  const ctx = await requireStaffActionContext("cards:publish");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = toggleCardSchema.safeParse({ cardId, nextState: isPublished });
  if (!parsed.success) {
    return { success: false, message: "Invalid card publish request." };
  }

  try {
    const updated = await setAdminCardPublishStatus(
      ctx.supabase,
      ctx.user,
      parsed.data.cardId,
      parsed.data.nextState
    );

    revalidatePath(ROUTES.SUPER_ADMIN);
    revalidatePath(ROUTES.SUPER_ADMIN_DIGITAL_CARDS);
    revalidatePath(ROUTES.ADMIN);
    revalidatePath(ROUTES.ADMIN_DIGITAL_CARDS);
    revalidatePath(`${ROUTES.PUBLIC_CARD_BASE}/${updated.slug}`);

    return {
      success: true,
      message: updated.isPublished
        ? `Published /card/${updated.slug}.`
        : `Unpublished /card/${updated.slug}.`,
      data: updated,
    };
  } catch (err) {
    return {
      success: false,
      message: formatAdminCardError(err, "Unable to update card publish status."),
    };
  }
}

export async function adminToggleCardActiveAction(
  cardId: string,
  isActive: boolean
): Promise<ActionResult<{ id: string; slug: string; isActive: boolean }>> {
  const ctx = await requireStaffActionContext("cards:manage_status");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = toggleCardSchema.safeParse({ cardId, nextState: isActive });
  if (!parsed.success) {
    return { success: false, message: "Invalid card activation request." };
  }

  try {
    const updated = await setAdminCardActiveStatus(
      ctx.supabase,
      ctx.user,
      parsed.data.cardId,
      parsed.data.nextState
    );

    revalidatePath(ROUTES.SUPER_ADMIN);
    revalidatePath(ROUTES.SUPER_ADMIN_DIGITAL_CARDS);
    revalidatePath(ROUTES.ADMIN);
    revalidatePath(ROUTES.ADMIN_DIGITAL_CARDS);
    revalidatePath(`${ROUTES.PUBLIC_CARD_BASE}/${updated.slug}`);

    return {
      success: true,
      message: updated.isActive
        ? `Activated /card/${updated.slug}.`
        : `Deactivated /card/${updated.slug}.`,
      data: updated,
    };
  } catch (err) {
    return {
      success: false,
      message: formatAdminCardError(err, "Unable to update card active status."),
    };
  }
}

export async function adminPreviewCardAction(
  cardId: string
): Promise<ActionResult<PublicDigitalCard>> {
  const ctx = await requireStaffActionContext("cards:view");
  if (ctx.error || !ctx.user || !ctx.supabase) {
    return { success: false, message: ctx.error ?? "Unauthorized." };
  }

  const parsed = previewCardSchema.safeParse({ cardId });
  if (!parsed.success) {
    return { success: false, message: "Invalid card preview request." };
  }

  try {
    const preview = await getAdminCardPreview(
      ctx.supabase,
      ctx.user.role,
      parsed.data.cardId
    );
    if (!preview) {
      return { success: false, message: "Digital card not found." };
    }

    return {
      success: true,
      data: preview,
    };
  } catch (err) {
    return {
      success: false,
      message: formatAdminCardError(err, "Unable to load card preview."),
    };
  }
}
