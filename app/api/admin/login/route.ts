import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  ADMIN_MAX_AGE,
  adminConfigured,
  createToken,
  passwordMatches,
} from "@/lib/admin";
import { allow, clientKey, tooMany } from "@/lib/limits";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!adminConfigured) {
    return NextResponse.json(
      { error: "Wala pang naka-set na ADMIN_PASSWORD. Ilagay ito sa environment variables." },
      { status: 503 },
    );
  }

  if (!allow(clientKey(request, "login"), 8, 5 * 60_000)) return tooMany(60);

  let password = "";
  try {
    const body = await request.json();
    password = String(body?.password ?? "");
  } catch {
    password = "";
  }

  if (!password || !passwordMatches(password)) {
    return NextResponse.json({ error: "Mali ang password." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: createToken(),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_MAX_AGE,
  });
  return response;
}
