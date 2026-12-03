import { describe, expect, it } from "vitest";
import {
  ALLOWED_AVATAR_MIME_TYPES,
  MAX_AVATAR_SIZE_BYTES,
  avatarFileSchema,
  buildWhatsAppLink,
  digitalCardSchema,
  generateCardQrDataUrl,
  generateCardQrSvg,
  generateVCard,
  normalizeSlug,
  profileFormSchema,
  type PublicDigitalCard,
} from "@/features/digital-cards";
import {
  PACKAGE_CAPABILITIES,
  canAccessCustomerDashboard,
  canCreateAdditionalCard,
  canUseCardDesign,
  getPackageCapabilities,
  type PackageCapabilities,
} from "@/lib/permissions";
import type { PackageTierId } from "@/constants";

describe("Digital card schemas & utilities", () => {
  it("normalizes slugs into lowercase hyphenated format", () => {
    expect(normalizeSlug("  Ayesha_Perera 2026! ")).toBe("ayesha-perera-2026");
    expect(normalizeSlug("---my--card---")).toBe("my-card");
  });

  it("validates customer profile fields and normalizes optional URLs", () => {
    const parsed = profileFormSchema.safeParse({
      fullName: "Ayesha Perera",
      designation: "Founder",
      companyName: "TapToSaveMe",
      phone: "+94 77 123 4567",
      whatsapp: "+94 77 123 4567",
      email: "ayesha@taptosaveme.com",
      website: "taptosaveme.com",
      address: "Colombo, Sri Lanka",
      bio: "Building smart NFC cards.",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.website).toBe("https://taptosaveme.com");
    }
  });

  it("rejects unsafe javascript: URLs in card social links", () => {
    const parsed = digitalCardSchema.safeParse({
      title: "Work Card",
      slug: "work-card",
      designSlug: "signature-violet",
      isPublished: true,
      socialLinks: {
        instagram: "javascript:alert(1)",
        facebook: "",
        linkedin: "https://linkedin.com/in/ayesha",
        youtube: "",
      },
    });

    expect(parsed.success).toBe(false);
  });

  it("validates profile photo MIME type and size limits", () => {
    for (const mime of ALLOWED_AVATAR_MIME_TYPES) {
      expect(avatarFileSchema.safeParse({ type: mime, size: 512_000 }).success).toBe(
        true
      );
    }

    expect(
      avatarFileSchema.safeParse({
        type: "image/svg+xml",
        size: 1024,
      }).success
    ).toBe(false);

    expect(
      avatarFileSchema.safeParse({
        type: "image/png",
        size: MAX_AVATAR_SIZE_BYTES + 1,
      }).success
    ).toBe(false);
  });

  it("builds WhatsApp links and RFC-compliant vCard output", () => {
    expect(buildWhatsAppLink("+94 77 123-4567")).toBe("https://wa.me/94771234567");

    const sampleCard: PublicDigitalCard = {
      id: "card-1",
      slug: "ayesha-perera",
      title: "Ayesha Card",
      designSlug: "signature-violet",
      publicUrl: "https://taptosaveme.com/card/ayesha-perera",
      profile: {
        fullName: "Ayesha Perera",
        designation: "Director",
        companyName: "TapToSaveMe",
        avatarUrl: null,
        phone: "+94771234567",
        whatsapp: "+94779998888",
        email: "ayesha@taptosaveme.com",
        website: "https://taptosaveme.com",
        address: "Colombo",
        bio: "Digital identity lead",
      },
      socialLinks: {
        instagram: "https://instagram.com/ayesha",
        facebook: "",
        linkedin: "https://linkedin.com/in/ayesha",
        youtube: "",
      },
    };

    const vcard = generateVCard(sampleCard);
    expect(vcard).toContain("BEGIN:VCARD");
    expect(vcard).toContain("FN:Ayesha Perera");
    expect(vcard).toContain("ORG:TapToSaveMe");
    expect(vcard).toContain("TITLE:Director");
    expect(vcard).toContain("TEL;TYPE=CELL,VOICE:+94771234567");
    expect(vcard).toContain("TEL;TYPE=MSG:+94779998888");
    expect(vcard).toContain("EMAIL;TYPE=INTERNET,WORK:ayesha@taptosaveme.com");
    expect(vcard).toContain("X-SOCIALPROFILE;TYPE=instagram:https://instagram.com/ayesha");
    expect(vcard).toContain("END:VCARD");
  });

  it("generates QR SVG and PNG data URLs", async () => {
    const url = "https://taptosaveme.com/card/ayesha-perera";
    const svg = await generateCardQrSvg(url);
    const pngDataUrl = await generateCardQrDataUrl(url);

    expect(svg).toContain("<svg");
    expect(pngDataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("enforces Core/Core Plus vs Core Pro/Select dashboard rule and configurable capabilities", () => {
    expect(canAccessCustomerDashboard("core")).toBe(false);
    expect(canAccessCustomerDashboard("core-plus")).toBe(false);
    expect(canAccessCustomerDashboard("core-pro")).toBe(true);
    expect(canAccessCustomerDashboard("select")).toBe(true);

    expect(getPackageCapabilities("core").maxCards).toBe(1);
    expect(canCreateAdditionalCard("core", 0)).toBe(true);
    expect(canCreateAdditionalCard("core", 1)).toBe(false);
    expect(canUseCardDesign("select", "royal-gradient")).toBe(true);

    const customRegistry: Record<PackageTierId, PackageCapabilities> = {
      ...PACKAGE_CAPABILITIES,
      core: {
        ...PACKAGE_CAPABILITIES.core,
        allowedDesigns: ["minimal-white"],
      },
    };

    expect(canUseCardDesign("core", "minimal-white", customRegistry)).toBe(true);
    expect(canUseCardDesign("core", "royal-gradient", customRegistry)).toBe(false);
  });
});
