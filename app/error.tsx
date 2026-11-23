"use client";

import { PrimaryButton } from "@/components/ui";

export default function Error({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h2 className="text-xl font-semibold text-fg">Нещо се обърка</h2>
      <p className="text-sm text-fg-muted">Възникна грешка. Опитайте отново.</p>
      <PrimaryButton className="min-h-11" onClick={() => unstable_retry()}>
        Опитай отново
      </PrimaryButton>
    </div>
  );
}
