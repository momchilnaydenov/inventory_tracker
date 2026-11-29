import { guardArea } from "@/lib/guard";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  // Only the owner sets the restaurant up; staff go to their home page.
  await guardArea("restaurant");
  return (
    <div className="min-h-screen bg-bg px-4 py-6">
      <div className="mx-auto max-w-xl">{children}</div>
    </div>
  );
}
