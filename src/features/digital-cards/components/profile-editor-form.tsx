"use client";

import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { Camera, CheckCircle2, Loader2, User } from "lucide-react";
import { Button, SurfaceCard } from "@/components/ui";
import {
  ALLOWED_AVATAR_MIME_TYPES,
  avatarFileSchema,
  profileFormSchema,
  type ProfileFormInput,
} from "../schemas";
import { saveProfileAction, uploadProfilePhotoAction } from "../services/actions";
import type { CustomerProfileData } from "../types";

interface ProfileEditorFormProps {
  initialProfile: CustomerProfileData | null;
  userEmail: string;
}

export function ProfileEditorForm({
  initialProfile,
  userEmail,
}: ProfileEditorFormProps) {
  const [form, setForm] = useState<ProfileFormInput>({
    fullName: initialProfile?.fullName ?? "",
    designation: initialProfile?.designation ?? "",
    companyName: initialProfile?.companyName ?? "",
    phone: initialProfile?.phone ?? "",
    whatsapp: initialProfile?.whatsapp ?? "",
    email: initialProfile?.email || userEmail,
    website: initialProfile?.website ?? "",
    address: initialProfile?.address ?? "",
    bio: initialProfile?.bio ?? "",
  });

  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialProfile?.avatarUrl ?? null
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [isSaving, startSaveTransition] = useTransition();
  const [isUploading, startUploadTransition] = useTransition();

  function updateField<K extends keyof ProfileFormInput>(
    key: K,
    value: ProfileFormInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatusMessage(null);
    const validation = avatarFileSchema.safeParse({
      type: file.type,
      size: file.size,
    });

    if (!validation.success) {
      setStatusMessage({
        type: "error",
        text: validation.error.issues[0]?.message ?? "Invalid image file.",
      });
      return;
    }

    const body = new FormData();
    body.set("file", file);

    startUploadTransition(async () => {
      const result = await uploadProfilePhotoAction(body);
      if (result.success && result.data) {
        setAvatarUrl(result.data.avatarUrl);
        setStatusMessage({
          type: "success",
          text: result.message ?? "Profile photo updated.",
        });
      } else {
        setStatusMessage({
          type: "error",
          text: result.message ?? "Failed to upload profile photo.",
        });
      }
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage(null);

    const parsed = profileFormSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setStatusMessage({
        type: "error",
        text: "Please fix the highlighted profile fields.",
      });
      return;
    }

    startSaveTransition(async () => {
      const result = await saveProfileAction(parsed.data);
      if (result.success) {
        setFieldErrors({});
        setStatusMessage({
          type: "success",
          text: result.message ?? "Profile saved.",
        });
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setStatusMessage({
          type: "error",
          text: result.message ?? "Failed to save profile.",
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <SurfaceCard className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={form.fullName || "Profile photo"}
              className="h-20 w-20 rounded-2xl border border-violet-200 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-violet-200 bg-violet-50 text-violet-700">
              <User className="h-8 w-8" aria-hidden="true" />
            </div>
          )}

          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Profile Photo
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              JPG, PNG, or WebP up to 2 MB. Displayed across your digital cards.
            </p>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm font-semibold text-violet-900 transition-colors hover:bg-violet-100">
          {isUploading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Camera className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isUploading ? "Uploading..." : "Upload Photo"}</span>
          <input
            type="file"
            accept={ALLOWED_AVATAR_MIME_TYPES.join(",")}
            onChange={handleAvatarChange}
            disabled={isUploading}
            className="sr-only"
          />
        </label>
      </SurfaceCard>

      <SurfaceCard>
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {statusMessage ? (
            <div
              role="status"
              className={
                statusMessage.type === "success"
                  ? "flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                  : "rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
              }
            >
              {statusMessage.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : null}
              <span>{statusMessage.text}</span>
            </div>
          ) : null}

          <div className="grid gap-5 sm:grid-cols-2">
            <FieldInput
              id="fullName"
              label="Full Name *"
              value={form.fullName}
              onChange={(val) => updateField("fullName", val)}
              error={fieldErrors.fullName?.[0]}
              placeholder="e.g. Ayesha Perera"
            />
            <FieldInput
              id="designation"
              label="Designation"
              value={form.designation}
              onChange={(val) => updateField("designation", val)}
              error={fieldErrors.designation?.[0]}
              placeholder="e.g. Product Director"
            />
            <FieldInput
              id="companyName"
              label="Company Name"
              value={form.companyName}
              onChange={(val) => updateField("companyName", val)}
              error={fieldErrors.companyName?.[0]}
              placeholder="e.g. TapToSaveMe"
            />
            <FieldInput
              id="email"
              label="Email"
              type="email"
              value={form.email}
              onChange={(val) => updateField("email", val)}
              error={fieldErrors.email?.[0]}
              placeholder="you@company.com"
            />
            <FieldInput
              id="phone"
              label="Phone Number"
              type="tel"
              value={form.phone}
              onChange={(val) => updateField("phone", val)}
              error={fieldErrors.phone?.[0]}
              placeholder="+94 77 123 4567"
            />
            <FieldInput
              id="whatsapp"
              label="WhatsApp Number"
              type="tel"
              value={form.whatsapp}
              onChange={(val) => updateField("whatsapp", val)}
              error={fieldErrors.whatsapp?.[0]}
              placeholder="+94 77 123 4567"
            />
            <FieldInput
              id="website"
              label="Website"
              value={form.website}
              onChange={(val) => updateField("website", val)}
              error={fieldErrors.website?.[0]}
              placeholder="https://example.com"
            />
            <FieldInput
              id="address"
              label="Address"
              value={form.address}
              onChange={(val) => updateField("address", val)}
              error={fieldErrors.address?.[0]}
              placeholder="City, Country"
            />
          </div>

          <div>
            <label
              htmlFor="bio"
              className="block text-sm font-medium text-slate-800"
            >
              Short Bio
            </label>
            <textarea
              id="bio"
              rows={3}
              value={form.bio}
              onChange={(e) => updateField("bio", e.target.value)}
              placeholder="Brief introduction shown on your digital card..."
              className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
            />
            {fieldErrors.bio?.[0] ? (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.bio[0]}</p>
            ) : null}
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                "Save Profile"
              )}
            </Button>
          </div>
        </form>
      </SurfaceCard>
    </div>
  );
}

function FieldInput({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  type = "text",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  error?: string;
  placeholder?: string;
  type?: "text" | "email" | "tel";
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1.5 h-11 w-full rounded-xl border border-violet-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
      />
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
