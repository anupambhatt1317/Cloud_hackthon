import { NextResponse } from "next/server";
import { z } from "zod";
import Scenario from "@/models/Scenario";
import { connectToDatabase } from "@/lib/mongodb";

const saveScenarioSchema = z.object({
  name: z.string().trim().min(1).max(100),
  input: z.record(z.string(), z.unknown()),
  result: z.record(z.string(), z.unknown()),
});

function databaseError(error: unknown) {
  const message = error instanceof Error ? error.message : "Database operation failed.";
  const status = message.startsWith("Database unavailable:") ? 503 : 500;
  if (status === 500) console.error("Scenario database operation failed:", error);
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  try {
    await connectToDatabase();
    const scenarios = await Scenario.find({}, { name: 1, createdAt: 1, result: 1 })
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json({ scenarios });
  } catch (error) {
    return databaseError(error);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = saveScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid scenario.", details: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();
    const scenario = await Scenario.create(parsed.data);
    return NextResponse.json({ _id: scenario._id.toString() }, { status: 201 });
  } catch (error) {
    return databaseError(error);
  }
}
