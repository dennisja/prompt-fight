import { NextResponse } from "next/server";

import { getEnv } from "@/lib/env";

type HealthResponse = {
  status: "ok" | "error";
};

export function GET(): NextResponse<HealthResponse> {
  try {
    getEnv();
    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("Healthcheck environment validation failed:", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
