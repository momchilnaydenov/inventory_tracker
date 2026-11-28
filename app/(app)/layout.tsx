import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { TopBar } from "@/components/nav/TopBar";
import { SectionTabs } from "@/components/nav/SectionTabs";
import { QuickActions } from "@/components/nav/QuickActions";
import AssistantPanel from "@/components/assistant/AssistantPanel";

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

  const businessName = user?.businessName ?? "StockLine";
  return (
    <div className="flex min-h-screen">
      <Sidebar businessName={businessName} />
      <div className="min-w-0 flex-1">
        <TopBar businessName={businessName} />
        <SectionTabs />
        <main className="overflow-x-hidden px-4 pt-5 pb-40 md:px-6 md:pt-8 md:pb-24">
          <div className="mx-auto max-w-3xl">{children}</div>
        </main>
      </div>
      <BottomNav />
      <QuickActions />
      <AssistantPanel />
    </div>
  );
}
