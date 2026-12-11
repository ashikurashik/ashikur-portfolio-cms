import { NextResponse } from "next/server";
import { isAuthenticated, getAuthenticatedEmail } from "@/lib/auth";
export async function GET() {
  if (!(await isAuthenticated())) return NextResponse.json({ authenticated: false }, { status: 401 });
  return NextResponse.json({ authenticated: true, email: await getAuthenticatedEmail() });
}
