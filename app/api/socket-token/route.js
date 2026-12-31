import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import access from "@/lib/access.cjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.status !== "active") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const token = access.createSocketTicket(session.user);
  if (!token) return NextResponse.json({ message: "Realtime is not configured" }, { status: 503 });
  return NextResponse.json({ token }, { headers: { "Cache-Control": "no-store" } });
}
