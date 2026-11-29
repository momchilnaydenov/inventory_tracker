import { guardArea } from "@/lib/guard";
import { redirect } from "next/navigation";

export default async function NewOrderPage() {
  await guardArea("sales");
  redirect("/orders/purchase");
}

