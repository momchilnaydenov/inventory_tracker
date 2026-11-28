import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { LoginForm } from "./LoginForm";
import { DemoLoginButton } from "@/app/register/DemoLoginButton";

export default async function LoginPage() {
  const userId = await getSessionUserId();
  if (userId) redirect("/");

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
        <LoginForm />
        <DemoLoginButton />
        <p className="mt-4 text-center text-sm text-fg-muted">
          Нямате акаунт?{" "}
          <Link href="/register" className="font-medium text-terracotta hover:text-terracotta-dark">
            Регистрирайте се
          </Link>
        </p>
      </div>
    </div>
  );
}

