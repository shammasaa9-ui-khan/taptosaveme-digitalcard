"use server";

import { revalidatePath } from "next/cache";
import { ROUTES, USER_ROLES } from "@/constants";
import { getAuthenticatedUser } from "@/lib/auth";
import { canAccessCustomerDashboard } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  avatarFileSchema,
  digitalCardSchema,
  profileFormSchema,
  type DigitalCardInput,
  type ProfileFormInput,
} from "../schemas";
import type {
  ActionResult,
  CustomerProfileData,
  DigitalCardRecord,
} from "../types";
import {
  createDigitalCard,
  RepositoryError,
  setCardPublishStatus,
  updateDigitalCard,
  uploadProfilePhoto,
  upsertCustomerProfile,
} from "./card-repository";

async function requireCustomerContext() {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== USER_ROLES.CUSTOMER) {
    return { error: "Authentication required.", user: null, supabase: null };
  }

  if (!user.isActive) {
    return {
      error: "Your customer account is currently suspended.",
      user: null,
      supabase: null,
    };
  }

  if (!canAccessCustomerDashboard(user.packageTier ?? "core")) {
    return {
      error: "Your current package does not include Customer Dashboard access.",
      user: null,
      supabase: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error: "Supabase environment variables are not configured.",
      user: null,
      supabase: null,
    };
  }

  return { error: null, user, supabase };
}

function formatError(err: unknown, fallback: string): string {
  if (err instanceof RepositoryError || err instanceof Error) {
    return err.message;
  }
  return fallback;
}

export async function saveProfileAction(
  rawInput: ProfileFormInput
): Promise<ActionResult<CustomerProfileData>> {
  const context = await requireCustomerContext();
  if (context.error || !context.user || !context.supabase) {
    return { success: false, message: context.error ?? "Unauthorized." };
  }

  const parsed = profileFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the highlighted profile fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const saved = await upsertCustomerProfile(
      context.supabase,
      context.user.id,
      parsed.data
    );

    revalidatePath(ROUTES.DASHBOARD);
    revalidatePath(ROUTES.DASHBOARD_PROFILE);
    revalidatePath(ROUTES.DASHBOARD_MY_CARD);
    revalidatePath(ROUTES.PUBLIC_CARD_BASE, "layout");

    return {
      success: true,
      message: "Profile saved.",
      data: saved,
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err, "Failed to save customer profile."),
    };
  }
}

export async function uploadProfilePhotoAction(
  formData: FormData
): Promise<ActionResult<{ avatarUrl: string; avatarPath: string }>> {
  const context = await requireCustomerContext();
  if (context.error || !context.user || !context.supabase) {
    return { success: false, message: context.error ?? "Unauthorized." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, message: "Please select an image file to upload." };
  }

  const parsed = avatarFileSchema.safeParse({
    type: file.type,
    size: file.size,
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid image file.";
    return { success: false, message: firstIssue };
  }

  try {
    const result = await uploadProfilePhoto(
      context.supabase,
      context.user.id,
      file
    );

    revalidatePath(ROUTES.DASHBOARD);
    revalidatePath(ROUTES.DASHBOARD_PROFILE);
    revalidatePath(ROUTES.DASHBOARD_MY_CARD);
    revalidatePath(ROUTES.PUBLIC_CARD_BASE, "layout");

    return {
      success: true,
      message: "Profile photo updated.",
      data: result,
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err, "Failed to upload profile photo."),
    };
  }
}

export async function saveDigitalCardAction(
  cardId: string | null,
  rawInput: DigitalCardInput
): Promise<ActionResult<DigitalCardRecord>> {
  const context = await requireCustomerContext();
  if (context.error || !context.user || !context.supabase) {
    return { success: false, message: context.error ?? "Unauthorized." };
  }

  const parsed = digitalCardSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the highlighted card fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const card = cardId
      ? await updateDigitalCard(
          context.supabase,
          context.user.id,
          cardId,
          parsed.data
        )
      : await createDigitalCard(
          context.supabase,
          context.user.id,
          parsed.data
        );

    revalidatePath(ROUTES.DASHBOARD);
    revalidatePath(ROUTES.DASHBOARD_MY_CARD);
    revalidatePath(`${ROUTES.PUBLIC_CARD_BASE}/${card.slug}`);

    return {
      success: true,
      message: cardId ? "Digital card updated." : "Digital card created.",
      data: card,
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err, "Failed to save digital card."),
    };
  }
}

export async function toggleCardPublishAction(
  cardId: string,
  isPublished: boolean
): Promise<ActionResult<DigitalCardRecord>> {
  const context = await requireCustomerContext();
  if (context.error || !context.user || !context.supabase) {
    return { success: false, message: context.error ?? "Unauthorized." };
  }

  try {
    const card = await setCardPublishStatus(
      context.supabase,
      context.user.id,
      cardId,
      isPublished
    );

    revalidatePath(ROUTES.DASHBOARD);
    revalidatePath(ROUTES.DASHBOARD_MY_CARD);
    revalidatePath(`${ROUTES.PUBLIC_CARD_BASE}/${card.slug}`);

    return {
      success: true,
      message: isPublished
        ? "Your digital card is now published."
        : "Your digital card has been unpublished.",
      data: card,
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err, "Failed to update publish status."),
    };
  }
}
