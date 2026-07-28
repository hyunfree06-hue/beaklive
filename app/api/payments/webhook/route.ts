import { NextResponse } from "next/server";

/**
 * POST /api/payments/webhook — Toss webhook; stock decrement in transaction (step 8).
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "Not implemented",
      message: "Toss webhook lands in step 8.",
    },
    { status: 501 },
  );
}
