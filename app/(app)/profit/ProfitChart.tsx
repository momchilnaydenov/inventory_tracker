"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";

export function ProfitChart({
  data,
  currency,
}: {
  data: { label: string; revenue: number; cost: number }[];
  currency: string;
}) {
  const fmt = (v: number) => {
    try {
      return new Intl.NumberFormat("bg-BG", { style: "currency", currency }).format(v);
    } catch {
      return v.toFixed(2);
    }
  };
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip
          formatter={(v) => fmt(Number(v))}
          contentStyle={{ borderRadius: 12, fontSize: 12 }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="revenue" name="Оборот" fill="#C1633B" radius={[4, 4, 0, 0]} />
        <Bar dataKey="cost" name="Себестойност" fill="#7A8B6F" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
