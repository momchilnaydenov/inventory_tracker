import { guardArea } from "@/lib/guard";

export default async function Layout({ children }: { children: React.ReactNode }) {
  await guardArea("payroll");
  return children;
}
