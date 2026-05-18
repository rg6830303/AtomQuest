import { PrismaClient, Role, UomType, GoalSheetStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  // Thrust areas
  const thrustAreas = [
    "Revenue & Growth",
    "Operational Excellence",
    "Customer Satisfaction",
    "People & Culture",
    "Innovation & Product",
    "Safety & Compliance",
    "Cost Optimisation",
  ];

  for (const name of thrustAreas) {
    await prisma.thrustArea.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  // Cycle
  const year = parseInt(process.env.CYCLE_YEAR || "2026", 10);
  const cycle = await prisma.cycle.upsert({
    where: { name: `FY ${year}` },
    update: { active: true, goalSettingOpen: true },
    create: {
      name: `FY ${year}`,
      year,
      active: true,
      goalSettingOpen: true,
      q1Open: false,
      q2Open: false,
      q3Open: false,
      q4Open: false,
      startDate: new Date(`${year}-05-01`),
      endDate: new Date(`${year + 1}-04-30`),
    },
  });

  // Users — Admin, Manager, Employee + a couple of extras
  const admin = await prisma.user.upsert({
    where: { email: "admin@atomquest.dev" },
    update: { passwordHash, role: Role.ADMIN },
    create: {
      name: "Aarti HR",
      email: "admin@atomquest.dev",
      passwordHash,
      role: Role.ADMIN,
      department: "Human Resources",
      designation: "HR Head",
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@atomquest.dev" },
    update: { passwordHash, role: Role.MANAGER },
    create: {
      name: "Manish Manager",
      email: "manager@atomquest.dev",
      passwordHash,
      role: Role.MANAGER,
      department: "Sales",
      designation: "Sales Lead",
    },
  });

  const employee = await prisma.user.upsert({
    where: { email: "employee@atomquest.dev" },
    update: { passwordHash, role: Role.EMPLOYEE, managerId: manager.id },
    create: {
      name: "Esha Employee",
      email: "employee@atomquest.dev",
      passwordHash,
      role: Role.EMPLOYEE,
      department: "Sales",
      designation: "Account Executive",
      managerId: manager.id,
    },
  });

  await prisma.user.upsert({
    where: { email: "rahul@atomquest.dev" },
    update: { passwordHash, role: Role.EMPLOYEE, managerId: manager.id },
    create: {
      name: "Rahul Sharma",
      email: "rahul@atomquest.dev",
      passwordHash,
      role: Role.EMPLOYEE,
      department: "Sales",
      designation: "Account Executive",
      managerId: manager.id,
    },
  });

  await prisma.user.upsert({
    where: { email: "priya@atomquest.dev" },
    update: { passwordHash, role: Role.EMPLOYEE, managerId: manager.id },
    create: {
      name: "Priya Iyer",
      email: "priya@atomquest.dev",
      passwordHash,
      role: Role.EMPLOYEE,
      department: "Sales",
      designation: "Inside Sales",
      managerId: manager.id,
    },
  });

  // Sample goal sheet for employee — pre-populated draft
  const existingSheet = await prisma.goalSheet.findUnique({
    where: { userId_cycleId: { userId: employee.id, cycleId: cycle.id } },
  });

  if (!existingSheet) {
    const revenueArea = await prisma.thrustArea.findUnique({ where: { name: "Revenue & Growth" } });
    const opsArea = await prisma.thrustArea.findUnique({ where: { name: "Operational Excellence" } });
    const csatArea = await prisma.thrustArea.findUnique({ where: { name: "Customer Satisfaction" } });

    await prisma.goalSheet.create({
      data: {
        userId: employee.id,
        cycleId: cycle.id,
        status: GoalSheetStatus.DRAFT,
        goals: {
          create: [
            {
              thrustAreaId: revenueArea!.id,
              title: "Quarterly Sales Revenue",
              description: "Achieve quarterly revenue target across assigned territory.",
              uom: UomType.MIN_NUMERIC,
              targetValue: "10000000",
              unit: "INR",
              weightage: 40,
            },
            {
              thrustAreaId: opsArea!.id,
              title: "Reduce Average Order TAT",
              description: "Reduce turn-around time on customer orders.",
              uom: UomType.MAX_NUMERIC,
              targetValue: "3",
              unit: "days",
              weightage: 30,
            },
            {
              thrustAreaId: csatArea!.id,
              title: "Customer NPS",
              description: "Maintain Net Promoter Score.",
              uom: UomType.MIN_PERCENT,
              targetValue: "65",
              unit: "%",
              weightage: 30,
            },
          ],
        },
      },
    });
  }

  console.log("Seed completed:");
  console.log("  Admin    -> admin@atomquest.dev / password123");
  console.log("  Manager  -> manager@atomquest.dev / password123");
  console.log("  Employee -> employee@atomquest.dev / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
