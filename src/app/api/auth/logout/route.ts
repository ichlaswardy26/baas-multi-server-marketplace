import { NextResponse } from "next/server";
import { destroySession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  const sessionId = request.headers.get("cookie")?.match(/dashboard_session=([^;]+)/)?.[1];

  if (sessionId) {
    await destroySession(sessionId);
  }

  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);

  return response;
}
