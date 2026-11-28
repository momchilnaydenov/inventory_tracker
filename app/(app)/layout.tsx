import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { businessName: true, onboardingCompletedAt: true },
  });
  if (user && !user.onboardingCompletedAt) {
    const owned = await db.ingredient.count({ where: { userId } });
    if (owned === 0) redirect("/onboarding");
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar businessName={user?.businessName ?? "StockLine"} />
      <main className="flex-1 overflow-x-hidden px-6 pt-8 pb-28 md:pb-8">
        <div className="mx-auto max-w-3xl">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
