import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeInvoice } from "../src/lib/money/invoice";
import { INV_100_LINES, INV_101_LINES } from "../src/lib/fixtures/seed-ledger-fixture";

const prisma = new PrismaClient();

async function main() {
  await prisma.payment.deleteMany();
  await prisma.invoiceLine.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.jobPartUsage.deleteMany();
  await prisma.job.deleteMany();
  await prisma.timeOff.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.outboxMessage.deleteMany();
  await prisma.user.deleteMany();
  await prisma.part.deleteMany();
  await prisma.priceListItem.deleteMany();
  await prisma.serviceAddress.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.technician.deleteMany();
  await prisma.organization.deleteMany();

  const org = await prisma.organization.create({
    data: {
      name: "Harborline Plumbing",
      timezone: "America/Chicago",
      demoFake: true,
    },
  });

  const priceItems = [
    { sku: "LABOR-DIAG", name: "Labor — diagnostic", kind: "labor", unitPriceCents: 9000 },
    { sku: "LABOR-REPAIR", name: "Labor — repair", kind: "labor", unitPriceCents: 11000 },
    { sku: "P-TRAP-15", name: 'Part "P-TRAP-15"', kind: "part", unitPriceCents: 1850 },
    { sku: "FLOAT-VALVE", name: 'Part "FLOAT-VALVE"', kind: "part", unitPriceCents: 2400 },
    { sku: "EMERGENCY-SURCHARGE", name: "Emergency surcharge", kind: "flat", unitPriceCents: 4500 },
  ];

  for (const item of priceItems) {
    await prisma.priceListItem.create({
      data: { ...item, organizationId: org.id },
    });
  }

  await prisma.part.createMany({
    data: [
      { sku: "P-TRAP-15", name: "P-TRAP-15", quantityOnHand: 10, organizationId: org.id },
      { sku: "FLOAT-VALVE", name: "FLOAT-VALVE", quantityOnHand: 5, organizationId: org.id },
    ],
  });

  const alex = await prisma.technician.create({
    data: { slug: "alex", name: "Alex Rivera", organizationId: org.id },
  });
  const blair = await prisma.technician.create({
    data: { slug: "blair", name: "Blair Kim", organizationId: org.id },
  });

  const customers = await Promise.all(
    [
      { name: "Jordan Lee", email: "jordan.lee@example.demo" },
      { name: "Sam Patel", email: "sam.patel@example.demo" },
      { name: "Taylor Morgan", email: "taylor.morgan@example.demo" },
    ].map((c) =>
      prisma.customer.create({
        data: {
          ...c,
          phone: "555-0100",
          demoFake: true,
          organizationId: org.id,
          addresses: {
            create: {
              label: "Home",
              street: "123 Maple St",
              city: "Chicago",
              state: "IL",
              postalCode: "60601",
            },
          },
        },
        include: { addresses: true },
      }),
    ),
  );

  const passwordHash = await bcrypt.hash("demo1234", 10);

  await prisma.user.create({
    data: {
      email: "owner@harborline.demo",
      name: "Morgan Avery (Owner)",
      role: "owner",
      passwordHash,
      organizationId: org.id,
    },
  });
  await prisma.user.create({
    data: {
      email: "office@harborline.demo",
      name: "Casey Nguyen (Office)",
      role: "office",
      passwordHash,
      organizationId: org.id,
    },
  });
  await prisma.user.create({
    data: {
      email: "alex@harborline.demo",
      name: "Alex Rivera",
      role: "technician",
      passwordHash,
      organizationId: org.id,
      technicianId: alex.id,
    },
  });
  await prisma.user.create({
    data: {
      email: "jordan.lee@example.demo",
      name: "Jordan Lee",
      role: "customer",
      passwordHash,
      organizationId: org.id,
      customerId: customers[0].id,
    },
  });
  await prisma.user.create({
    data: {
      email: "sam.patel@example.demo",
      name: "Sam Patel",
      role: "customer",
      passwordHash,
      organizationId: org.id,
      customerId: customers[1].id,
    },
  });

  const jordanAddr = customers[0].addresses[0]!;

  const job100 = await prisma.job.create({
    data: {
      code: "HLP-100",
      status: "completed",
      scheduledStart: new Date("2026-11-20T09:00:00-06:00"),
      scheduledEnd: new Date("2026-11-20T11:00:00-06:00"),
      completedAt: new Date("2026-11-20T11:00:00-06:00"),
      organizationId: org.id,
      customerId: customers[0].id,
      addressId: jordanAddr.id,
      technicianId: alex.id,
      demoFake: true,
      partUsages: {
        create: [
          { quantity: 1, part: { connect: { organizationId_sku: { organizationId: org.id, sku: "P-TRAP-15" } } } },
          { quantity: 1, part: { connect: { organizationId_sku: { organizationId: org.id, sku: "FLOAT-VALVE" } } } },
        ],
      },
    },
  });

  const totals100 = computeInvoice({ lines: INV_100_LINES, discountCents: 0 });
  const inv100 = await prisma.invoice.create({
    data: {
      number: "INV-100",
      status: "paid",
      discountCents: 0,
      subtotalCents: totals100.subtotalCents,
      taxCents: totals100.taxCents,
      totalCents: totals100.totalCents,
      issuedAt: new Date("2026-11-20T12:00:00-06:00"),
      organizationId: org.id,
      customerId: customers[0].id,
      jobId: job100.id,
      demoFake: true,
      lines: {
        create: INV_100_LINES.map((l) => ({
          description: l.description,
          quantity: l.quantity,
          unitPriceCents: l.unitPriceCents,
          kind: l.kind,
        })),
      },
      payments: {
        create: {
          code: "PAY-100",
          amountCents: totals100.totalCents,
          paidAt: new Date("2026-11-20T15:00:00-06:00"),
          provider: "mock",
          externalIntentId: "pi_mock_INV-100",
          demoFake: true,
        },
      },
    },
  });

  const job101 = await prisma.job.create({
    data: {
      code: "HLP-101",
      status: "completed",
      scheduledStart: new Date("2026-12-04T13:00:00-06:00"),
      scheduledEnd: new Date("2026-12-04T15:00:00-06:00"),
      completedAt: new Date("2026-12-04T15:00:00-06:00"),
      organizationId: org.id,
      customerId: customers[1].id,
      technicianId: blair.id,
      demoFake: true,
    },
  });

  const totals101 = computeInvoice({ lines: INV_101_LINES, discountCents: 0 });
  await prisma.invoice.create({
    data: {
      number: "INV-101",
      status: "part_paid",
      discountCents: 0,
      subtotalCents: totals101.subtotalCents,
      taxCents: totals101.taxCents,
      totalCents: totals101.totalCents,
      issuedAt: new Date("2026-12-04T16:00:00-06:00"),
      organizationId: org.id,
      customerId: customers[1].id,
      jobId: job101.id,
      demoFake: true,
      lines: {
        create: INV_101_LINES.map((l) => ({
          description: l.description,
          quantity: l.quantity,
          unitPriceCents: l.unitPriceCents,
          kind: l.kind,
        })),
      },
      payments: {
        create: {
          code: "PAY-101",
          amountCents: 10000,
          paidAt: new Date("2026-12-04T16:30:00-06:00"),
          provider: "mock",
          externalIntentId: "pi_mock_INV-101_partial",
          demoFake: true,
        },
      },
    },
  });

  await prisma.job.create({
    data: {
      code: "HLP-102",
      status: "scheduled",
      scheduledStart: new Date("2026-12-07T10:00:00-06:00"),
      scheduledEnd: new Date("2026-12-07T12:00:00-06:00"),
      organizationId: org.id,
      customerId: customers[2].id,
      technicianId: alex.id,
      demoFake: true,
    },
  });

  await prisma.timeOff.create({
    data: {
      date: "2026-12-07",
      organizationId: org.id,
      technicianId: blair.id,
    },
  });

  await prisma.part.updateMany({
    where: { organizationId: org.id, sku: "P-TRAP-15" },
    data: { quantityOnHand: 9 },
  });
  await prisma.part.updateMany({
    where: { organizationId: org.id, sku: "FLOAT-VALVE" },
    data: { quantityOnHand: 4 },
  });

  console.log("Seeded Harborline Plumbing demo", { org: org.id, inv100: inv100.number });
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });