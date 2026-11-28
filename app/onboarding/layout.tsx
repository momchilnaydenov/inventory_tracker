import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  return (
    <div className="min-h-screen bg-bg px-4 py-6">
      <div className="mx-auto max-w-xl">{children}</div>
    </div>
  );
}
