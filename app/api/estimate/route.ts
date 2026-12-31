import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateEstimate } from "@/lib/calculator";

const workloadSchema = z.object({
  name: z.string().trim().min(1).max(100),
  users: z.number().int().min(1).max(10_000_000),
  storageGb: z.number().finite().min(0).max(1_000_000),
  dataOutGb: z.number().finite().min(0).max(1_000_000),
  osControlNeeded: z.boolean(),
  dataOnCampus: z.boolean(),
  sharedCompliance: z.boolean().default(false),
  hourlyRps: z.array(z.number().finite().min(0).max(1_000_000)).length(24),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = workloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workload input.", details: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(calculateEstimate(parsed.data));
  } catch (error) {
    console.error("Estimate calculation failed:", error);
    return NextResponse.json({ error: "Unable to calculate this estimate." }, { status: 500 });
  }
}
