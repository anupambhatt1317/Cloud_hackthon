import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    roll_no: "YOUR_ROLL_NO",
    problem: "CloudWise - Cloud Cost & Scaling Optimizer",
    commit: process.env.VERCEL_GIT_COMMIT_SHA || "latest",
  });
}
