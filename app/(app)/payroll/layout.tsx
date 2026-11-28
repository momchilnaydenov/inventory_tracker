import { PayrollTabs } from "./PayrollTabs";

export default function PayrollLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Заплати и персонал</h1>
      <PayrollTabs />
      {children}
    </div>
  );
}
