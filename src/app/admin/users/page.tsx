import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { PageHeader } from "@/components/PageHeader";
import { UsersManager } from "./UsersManager";

export default async function UsersPage() {
  await requireRole(["ADMIN"]);
  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      department: true,
      designation: true,
      managerId: true,
    },
  });
  return (
    <div>
      <PageHeader title="Users & Org Hierarchy" subtitle="Add users, assign roles & managers." />
      <UsersManager users={users} />
    </div>
  );
}
