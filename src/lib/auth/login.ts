import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import type { AuthUser } from "./rbac";

export async function authenticateEmail(
  email: string,
  password: string,
): Promise<AuthUser | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  return {
    id: user.id,
    role: user.role as AuthUser["role"],
    organizationId: user.organizationId,
    customerId: user.customerId,
    technicianId: user.technicianId,
  };
}

export async function userById(id: string): Promise<AuthUser | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return null;
  return {
    id: user.id,
    role: user.role as AuthUser["role"],
    organizationId: user.organizationId,
    customerId: user.customerId,
    technicianId: user.technicianId,
  };
}

export const DEMO_ACCOUNTS = [
  { email: "owner@harborline.demo", role: "owner", label: "Owner" },
  { email: "office@harborline.demo", role: "office", label: "Office" },
  { email: "alex@harborline.demo", role: "technician", label: "Technician (Alex)" },
  { email: "jordan.lee@example.demo", role: "customer", label: "Customer (Jordan)" },
  { email: "sam.patel@example.demo", role: "customer", label: "Customer (Sam)" },
] as const;

export const DEMO_PASSWORD = "demo1234";