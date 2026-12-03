/**
 * Public environment variables safe for both client and server bundles.
 */
export function getPublicSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();

  return {
    url: url ?? "",
    anonKey: anonKey ?? "",
    isConfigured: Boolean(url && anonKey),
  };
}

function assertServerContext(secretName: string): void {
  if (typeof window !== "undefined") {
    throw new Error(`${secretName} must never be accessed in the browser.`);
  }
}

function readRequiredServerSecret(envKey: string): string {
  assertServerContext(envKey);

  const value = process.env[envKey]?.trim();
  if (!value) {
    throw new Error(`Missing ${envKey} environment variable.`);
  }

  return value;
}

/**
 * Server-only environment variables.
 * Never import or invoke from client components.
 */
export function getServiceRoleKey(): string {
  return readRequiredServerSecret("SUPABASE_SERVICE_ROLE_KEY");
}

/**
 * Server-only secret used to verify incoming E-commerce webhook signatures.
 * Validated lazily when webhook processing is invoked.
 */
export function getEcommerceWebhookSecret(): string {
  return readRequiredServerSecret("ECOMMERCE_WEBHOOK_SECRET");
}

/**
 * Non-throwing status check for optional Phase 4 server integration secrets.
 * Returns booleans only so callers never inspect or leak secret values.
 */
export function getServerIntegrationEnvStatus() {
  assertServerContext("Server integration environment status");

  const hasServiceRoleKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
  const hasWebhookSecret = Boolean(
    process.env.ECOMMERCE_WEBHOOK_SECRET?.trim()
  );

  return {
    hasServiceRoleKey,
    hasWebhookSecret,
    isWebhookConfigured: hasServiceRoleKey && hasWebhookSecret,
  };
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}
