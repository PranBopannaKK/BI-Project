import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "./auth";

export function authenticateRequest(req: NextRequest) {
  const token = req.cookies.get("auth-token")?.value;
  if (!token) {
    return { authenticated: false, user: null };
  }
  const user = verifyToken(token);
  if (!user) {
    return { authenticated: false, user: null };
  }
  return { authenticated: true, user };
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
