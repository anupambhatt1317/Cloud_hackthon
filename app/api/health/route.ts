import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    roll_no: process.env.ROLL_NO || "YOUR_ROLL_NO",
    problem: 2,
    commit: process.env.COMMIT_SHA || "dev",
  });
}
