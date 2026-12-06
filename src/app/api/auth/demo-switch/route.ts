import { NextResponse } from "next/server";
import { DEMO_PASSWORD, authenticateEmail } from "@/lib/auth/login";
import { getSession } from "@/lib/session";
import { jsonError } from "@/lib/api/errors";
import { prisma } from "@/lib/db";
import { writeAudit } from "@/lib/services/audit";

/** Demo switcher still authenticates via password + RBAC — not a bypass. */
export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SWITCH !== "true") {
    return jsonError("Demo switcher disabled in production", 404);
  }
  const body = (await req.json()) as { email?: string };
  if (!body.email) return jsonError("Email required", 400);

  const user = await authenticateEmail(body.email, DEMO_PASSWORD);
  if (!user) return jsonError("Unknown demo account", 404);

  const session = await getSession();
  session.user = user;
  await session.save();

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (dbUser) {
    await writeAudit(
      dbUser.organizationId,
      user,
      "auth.demo_switch",
      "user",
      user.id,
      { email: body.email },
    );
  }

  return NextResponse.json({ user: { id: user.id, role: user.role } });
}