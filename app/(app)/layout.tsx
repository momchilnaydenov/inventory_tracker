import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { canOpenPath, canUseArea, homeFor } from "@/lib/permissions";
import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { TopBar } from "@/components/nav/TopBar";
import { SectionTabs } from "@/components/nav/SectionTabs";
import { QuickActions } from "@/components/nav/QuickActions";
import { RoleProvider } from "@/components/nav/RoleContext";
import { kindsForRole } from "@/lib/alerts/sync";
import AssistantPanel from "@/components/assistant/AssistantPanel";
import { PlatformIntro } from "@/components/intro/PlatformIntro";
import { INTRO_SEEN_COOKIE } from "@/components/intro/events";
import { DEMO_EMAIL } from "@/lib/demo";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/demo"); // stale or missing session: back into the demo
  const { tenantId, role } = session;

  // proxy.ts passes the path; a role that may not open it goes to its home.
  const pathname = (await headers()).get("x-pathname") ?? "/";
  const introSeen = (await cookies()).has(INTRO_SEEN_COOKIE);
  if (!canOpenPath(role, pathname)) redirect(homeFor(role));

  const [restaurant, alertCount] = await Promise.all([
    db.user.findUnique({
      where: { id: tenantId },
      select: { businessName: true, onboardingCompletedAt: true, email: true },
    }),
    canUseArea(role, "alerts")
      ? db.alert.count({ where: { tenantId, status: "open", kind: { in: kindsForRole(role) } } })
      : Promise.resolve(0),
  ]);
  if (role === "owner" && restaurant && !restaurant.onboardingCompletedAt) {
    const owned = await db.ingredient.count({ where: { userId: tenantId } });
    if (owned === 0) redirect("/onboarding");
  }

  const businessName = restaurant?.businessName ?? "StockLine";
  const isDemo = restaurant?.email === DEMO_EMAIL;
  return (
    <RoleProvider role={role} alertCount={alertCount} isDemo={isDemo}>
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
        {canUseArea(role, "assistant") && <AssistantPanel />}
        <PlatformIntro isDemo={isDemo} initialOpen={!introSeen} />
      </div>
    </RoleProvider>
  );
}
