export type Role = "owner" | "office" | "technician" | "customer";

export type AuthUser = {
  id: string;
  role: Role;
  organizationId: string;
  customerId?: string | null;
  technicianId?: string | null;
};

export type Resource =
  | "customer:list"
  | "customer:read"
  | "job:create"
  | "job:read"
  | "job:update_status"
  | "job:read_all"
  | "invoice:issue"
  | "invoice:void"
  | "invoice:read_own"
  | "invoice:read_all"
  | "payment:record"
  | "dashboard:finance"
  | "inventory:override"
  | "audit:read";

const PERMISSIONS: Record<Role, Resource[]> = {
  owner: [
    "customer:list",
    "customer:read",
    "job:create",
    "job:read",
    "job:update_status",
    "job:read_all",
    "invoice:issue",
    "invoice:void",
    "invoice:read_all",
    "payment:record",
    "dashboard:finance",
    "inventory:override",
    "audit:read",
  ],
  office: [
    "customer:list",
    "customer:read",
    "job:create",
    "job:read",
    "job:read_all",
    "invoice:issue",
    "invoice:void",
    "invoice:read_all",
    "payment:record",
    "dashboard:finance",
    "inventory:override",
    "audit:read",
  ],
  technician: ["job:read", "job:update_status"],
  customer: ["job:read", "invoice:read_own"],
};

export function can(user: AuthUser, resource: Resource): boolean {
  return PERMISSIONS[user.role].includes(resource);
}

export function assertCan(user: AuthUser, resource: Resource): void {
  if (!can(user, resource)) {
    const err = new Error(`Forbidden: ${resource}`);
    (err as Error & { code: string }).code = "FORBIDDEN";
    throw err;
  }
}

export function canReadInvoice(
  user: AuthUser,
  invoiceCustomerId: string,
): boolean {
  if (can(user, "invoice:read_all")) return true;
  if (user.role === "customer" && user.customerId === invoiceCustomerId) {
    return true;
  }
  return false;
}

export function canUpdateJobStatus(
  user: AuthUser,
  jobTechnicianId: string,
): boolean {
  if (user.role === "owner" || user.role === "office") return true;
  if (user.role === "technician" && user.technicianId === jobTechnicianId) {
    return true;
  }
  return false;
}