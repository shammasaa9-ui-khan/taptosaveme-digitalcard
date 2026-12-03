import { z } from "zod";
import { CARD_DESIGNS, type CardDesignId } from "@/constants";

export const ALLOWED_AVATAR_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const CARD_DESIGN_SLUGS = CARD_DESIGNS.map((d) => d.id) as [
  CardDesignId,
  ...CardDesignId[],
];

export function normalizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-\s_]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeOptionalUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

const optionalUrlSchema = z
  .string()
  .trim()
  .max(300, "URL must be 300 characters or fewer.")
  .transform(normalizeOptionalUrl)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Please enter a valid http(s) URL." }
  );

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(30, "Phone number must be 30 characters or fewer.")
  .refine(
    (val) => !val || /^[+\d\s().-]{6,30}$/.test(val),
    { message: "Please enter a valid phone number." }
  );

export const profileFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be 100 characters or fewer."),
  designation: z
    .string()
    .trim()
    .max(100, "Designation must be 100 characters or fewer."),
  companyName: z
    .string()
    .trim()
    .max(120, "Company name must be 120 characters or fewer."),
  phone: optionalPhoneSchema,
  whatsapp: optionalPhoneSchema,
  email: z
    .string()
    .trim()
    .max(160, "Email must be 160 characters or fewer.")
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      { message: "Please enter a valid email address." }
    ),
  website: optionalUrlSchema,
  address: z
    .string()
    .trim()
    .max(240, "Address must be 240 characters or fewer."),
  bio: z
    .string()
    .trim()
    .max(400, "Short bio must be 400 characters or fewer."),
});

export const socialLinksSchema = z.object({
  instagram: optionalUrlSchema,
  facebook: optionalUrlSchema,
  linkedin: optionalUrlSchema,
  youtube: optionalUrlSchema,
});

export const slugSchema = z
  .string()
  .transform(normalizeSlug)
  .refine((val) => val.length >= 3, {
    message: "Card slug must be at least 3 characters.",
  })
  .refine((val) => val.length <= 64, {
    message: "Card slug must be 64 characters or fewer.",
  })
  .refine((val) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val), {
    message: "Slug can only contain lowercase letters, numbers, and hyphens.",
  });

export const digitalCardSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Card title must be at least 2 characters.")
    .max(80, "Card title must be 80 characters or fewer."),
  slug: slugSchema,
  designSlug: z.enum(CARD_DESIGN_SLUGS),
  isPublished: z.boolean(),
  socialLinks: socialLinksSchema,
});

export const avatarFileSchema = z.object({
  type: z.enum(ALLOWED_AVATAR_MIME_TYPES, {
    message: "Profile photo must be a JPG, PNG, or WebP image.",
  }),
  size: z
    .number()
    .positive("Profile photo cannot be empty.")
    .max(
      MAX_AVATAR_SIZE_BYTES,
      "Profile photo must be 2 MB or smaller."
    ),
});

export type ProfileFormInput = z.infer<typeof profileFormSchema>;
export type SocialLinksInput = z.infer<typeof socialLinksSchema>;
export type DigitalCardInput = z.infer<typeof digitalCardSchema>;
