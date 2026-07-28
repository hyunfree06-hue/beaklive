import { NextResponse } from "next/server";

/**
 * POST /api/ivs/create-channel — provision IVS channel for a broadcast (step 5).
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "Not implemented",
      message: "IVS channel provisioning lands in step 5.",
    },
    { status: 501 },
  );
}
