"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface DataPoint {
  date: string;
  quantity: number;
  risk: "red" | "yellow" | "green" | "grey";
}

function riskFill(risk: string) {
  switch (risk) {
    case "red": return "#B4483A";
    case "yellow": return "#D9A441";
    case "green": return "#7A8B6F";
    default: return "#C8BFB4";
  }
}

export function StockChart({ data, unit }: { data: DataPoint[]; unit: string }) {
  if (data.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-fg-muted">
        Все още няма данни за наличности.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip
          formatter={(value) => [`${value} ${unit}`, "Наличност"] as [string, string]}
          labelStyle={{ fontSize: 12 }}
          contentStyle={{ borderRadius: 12, fontSize: 12 }}
        />
        <Bar dataKey="quantity" radius={[4, 4, 0, 0]}>
          {data.map((entry, index) => (
            <Cell key={index} fill={riskFill(entry.risk)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
