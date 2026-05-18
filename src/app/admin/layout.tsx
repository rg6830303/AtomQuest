import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { requireUser } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  try {
    const user = await requireUser();
    if (user.role !== "ADMIN") redirect("/");
    return <Shell user={user}>{children}</Shell>;
  } catch {
    redirect("/login");
  }
}
