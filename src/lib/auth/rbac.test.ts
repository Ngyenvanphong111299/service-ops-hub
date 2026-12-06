import { describe, expect, it } from "vitest";
import { can, canReadInvoice, assertCan, canUpdateJobStatus } from "./rbac";

describe("RBAC", () => {
  it("customer reads only own invoices", () => {
    const cust = {
      id: "u1",
      role: "customer" as const,
      organizationId: "org1",
      customerId: "c1",
    };
    expect(canReadInvoice(cust, "c1")).toBe(true);
    expect(canReadInvoice(cust, "c2")).toBe(false);
    expect(can(cust, "invoice:void")).toBe(false);
  });

  it("customer cannot list all customers", () => {
    const cust = {
      id: "u1",
      role: "customer" as const,
      organizationId: "org1",
      customerId: "c1",
    };
    expect(() => assertCan(cust, "customer:list")).toThrow();
  });

  it("technician updates assigned job only", () => {
    const tech = {
      id: "t1",
      role: "technician" as const,
      organizationId: "org1",
      technicianId: "alex",
    };
    expect(canUpdateJobStatus(tech, "alex")).toBe(true);
    expect(canUpdateJobStatus(tech, "blair")).toBe(false);
    expect(can(tech, "payment:record")).toBe(false);
  });

  it("office can issue invoices; technician cannot", () => {
    const office = { id: "o1", role: "office" as const, organizationId: "org1" };
    const tech = {
      id: "t1",
      role: "technician" as const,
      organizationId: "org1",
      technicianId: "a",
    };
    expect(can(office, "invoice:issue")).toBe(true);
    expect(can(tech, "invoice:issue")).toBe(false);
  });

  it("technician cannot read finance dashboard", () => {
    const tech = {
      id: "t1",
      role: "technician" as const,
      organizationId: "org1",
      technicianId: "a",
    };
    expect(can(tech, "dashboard:finance")).toBe(false);
    const office = { id: "o1", role: "office" as const, organizationId: "org1" };
    expect(can(office, "dashboard:finance")).toBe(true);
  });
});