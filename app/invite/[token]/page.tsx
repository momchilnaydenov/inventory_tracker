import Link from "next/link";
import { db } from "@/lib/db";
import { ROLE_HINTS, ROLE_LABELS, type Role } from "@/lib/permissions";
import { AcceptForm } from "./AcceptForm";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await db.invite.findUnique({
    where: { token },
    include: { tenant: { select: { businessName: true } } },
  });
  const valid = invite && !invite.acceptedAt && invite.expiresAt > new Date();

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
        <p className="text-2xl font-semibold tracking-tight text-terracotta">StockLine</p>
        {valid ? (
          <>
            <p className="mt-3 text-base">
              Поканени сте в <span className="font-semibold">{invite.tenant.businessName}</span> като{" "}
              <span className="font-semibold">{ROLE_LABELS[invite.role as Role]}</span>.
            </p>
            <p className="mt-1 text-sm text-fg-muted">{ROLE_HINTS[invite.role as Role]}</p>
            <div className="mt-6">
              <AcceptForm token={token} />
            </div>
          </>
        ) : (
          <>
            <p className="mt-3 text-base">Тази покана е изтекла или вече е използвана.</p>
            <p className="mt-1 text-sm text-fg-muted">Помолете управителя за нов линк.</p>
            <Link href="/login" className="mt-6 inline-flex min-h-11 items-center font-medium text-terracotta">
              Към входа
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
