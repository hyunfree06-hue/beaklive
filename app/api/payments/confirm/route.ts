import { NextResponse } from "next/server";

/**
 * POST /api/payments/confirm — Toss payment confirmation (step 8).
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "Not implemented",
      message: "Toss confirm lands in step 8.",
    },
    { status: 501 },
  );
}
