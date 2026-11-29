import { guardArea } from "@/lib/guard";
import { redirect } from "next/navigation";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await guardArea("sales");
  await params;
  redirect("/orders");
}
