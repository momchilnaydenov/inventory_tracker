import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { RegisterForm } from "./RegisterForm";
import { DemoLoginButton } from "./DemoLoginButton";

export default async function RegisterPage() {
  const userId = await getSessionUserId();
  if (userId) redirect("/");

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
        <p className="text-2xl font-semibold tracking-tight text-terracotta">StockLine</p>
        <p className="mt-1 text-base text-fg-muted">Създайте акаунт</p>
        <div className="mt-6">
          <RegisterForm />
          <DemoLoginButton />
        </div>
        <p className="mt-4 text-center text-sm text-fg-muted">
          Вече имате акаунт?{" "}
          <Link href="/login" className="font-medium text-terracotta hover:text-terracotta-dark">
            Влезте
          </Link>
        </p>
      </div>
    </div>
  );
}
