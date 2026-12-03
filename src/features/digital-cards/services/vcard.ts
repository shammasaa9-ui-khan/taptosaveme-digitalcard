import type { PublicDigitalCard } from "../types";

function escapeVCardText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function splitFullName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { first: "", last: "" };
  }
  if (parts.length === 1) {
    return { first: parts[0], last: "" };
  }
  const last = parts[parts.length - 1];
  const first = parts.slice(0, -1).join(" ");
  return { first, last };
}

/**
 * Generates an RFC-compliant vCard (.vcf) string for one-tap contact saving.
 */
export function generateVCard(card: PublicDigitalCard): string {
  const { profile, socialLinks, publicUrl } = card;
  const displayName = profile.fullName.trim() || card.title;
  const { first, last } = splitFullName(displayName);

  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCardText(displayName)}`,
    `N:${escapeVCardText(last)};${escapeVCardText(first)};;;`,
  ];

  if (profile.companyName.trim()) {
    lines.push(`ORG:${escapeVCardText(profile.companyName.trim())}`);
  }
  if (profile.designation.trim()) {
    lines.push(`TITLE:${escapeVCardText(profile.designation.trim())}`);
  }
  if (profile.phone.trim()) {
    lines.push(`TEL;TYPE=CELL,VOICE:${profile.phone.trim()}`);
  }
  if (profile.whatsapp.trim() && profile.whatsapp.trim() !== profile.phone.trim()) {
    lines.push(`TEL;TYPE=MSG:${profile.whatsapp.trim()}`);
  }
  if (profile.email.trim()) {
    lines.push(`EMAIL;TYPE=INTERNET,WORK:${profile.email.trim()}`);
  }
  if (profile.website.trim()) {
    lines.push(`URL:${profile.website.trim()}`);
  }
  if (publicUrl.trim()) {
    lines.push(`URL;TYPE=DIGITAL-CARD:${publicUrl.trim()}`);
  }
  if (profile.address.trim()) {
    lines.push(`ADR;TYPE=WORK:;;${escapeVCardText(profile.address.trim())};;;;`);
  }
  if (profile.bio.trim()) {
    lines.push(`NOTE:${escapeVCardText(profile.bio.trim())}`);
  }

  for (const [platform, url] of Object.entries(socialLinks)) {
    if (url.trim()) {
      lines.push(`X-SOCIALPROFILE;TYPE=${platform}:${url.trim()}`);
    }
  }

  lines.push("END:VCARD");
  return `${lines.join("\r\n")}\r\n`;
}

export function buildWhatsAppLink(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}
