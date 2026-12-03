/**
 * Shared validation helpers and schemas (Phase 1 foundation).
 * Domain-specific schemas will live alongside their feature modules in Phase 2+.
 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}
