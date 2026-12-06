import { NextResponse } from "next/server";
import { authenticateEmail } from "@/lib/auth/login";
import { getSession } from "@/lib/session";
import { jsonError } from "@/lib/api/errors";

export async function POST(req: Request) {
  const body = (await req.json()) as { email?: string; password?: string };
  if (!body.email || !body.password) {
    return jsonError("Email and password required", 400);
  }
  const user = await authenticateEmail(body.email, body.password);
  if (!user) return jsonError("Invalid credentials", 401);

  const session = await getSession();
  session.user = user;
  await session.save();

  return NextResponse.json({ user: { id: user.id, role: user.role } });
}