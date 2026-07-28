import { NextResponse } from "next/server";

/**
 * POST /api/ivs/stage-token — IVS Real-Time Stage participant token (step 9).
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "Not implemented",
      message: "Stage token issuance lands in step 9.",
    },
    { status: 501 },
  );
}
