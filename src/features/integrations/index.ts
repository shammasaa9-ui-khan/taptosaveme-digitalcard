/**
 * Placeholder contracts for future E-commerce order and webhook integrations.
 * Backend connectivity is intentionally deferred beyond Phase 1.
 */
export interface OrderWebhookEvent {
  eventId: string;
  provider: string;
  receivedAt: string;
}
