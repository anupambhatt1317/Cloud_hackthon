import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import Scenario from "@/models/Scenario";
import { connectToDatabase } from "@/lib/mongodb";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
  }

  try {
    await connectToDatabase();
    const scenario = await Scenario.findById(id).lean();
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ scenario });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database operation failed.";
    const status = message.startsWith("Database unavailable:") ? 503 : 500;
    if (status === 500) console.error("Scenario lookup failed:", error);
    return NextResponse.json({ error: message }, { status });
  }
}
