import { auth } from "@/lib/auth";
import { isDatabaseConfigured } from "@/db";
import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";

const authHandler = toNextJsHandler(auth);

function unconfiguredResponse() {
  return NextResponse.json(
    { message: "Database is not configured. Set DATABASE_URL in .env to enable admin login." },
    { status: 503 }
  );
}

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) return unconfiguredResponse();
  return authHandler.GET(request);
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) return unconfiguredResponse();
  return authHandler.POST(request);
}
