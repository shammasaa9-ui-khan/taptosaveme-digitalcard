import { NextResponse } from "next/server";

/**
 * Placeholder webhook endpoint for future E-commerce order integration.
 */
export async function POST() {
  return NextResponse.json(
    {
      status: "not_implemented",
      message: "Webhook integration is scheduled for a future phase.",
    },
    { status: 501 }
  );
}
