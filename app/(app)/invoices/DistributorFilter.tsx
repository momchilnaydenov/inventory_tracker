"use client";

export function DistributorFilter({
  distributors,
  value,
}: {
  distributors: { id: string; name: string }[];
  value?: string;
}) {
  return (
    <form method="get">
      <select
        name="distributorId"
        defaultValue={value ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta/40"
      >
        <option value="">All distributors</option>
        {distributors.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
    </form>
  );
}
