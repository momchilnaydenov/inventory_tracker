import { redirect } from "next/navigation";

// Legacy route — suppliers were superseded by distributors in the new model.
export default function SuppliersPage() {
  redirect("/distributors");
}
