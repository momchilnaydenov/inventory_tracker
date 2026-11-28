"use client";

import { X } from "lucide-react";
import { useState, useTransition } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Input, Select, Label, PrimaryButton, SecondaryButton } from "@/components/ui";
import {
  runForecastAction,
  updateCityAction,
  addEventAction,
  deleteEventAction,
} from "./actions";

export type ChartDay = {
  date: string;
  label: string;
  value: number;
  baseline: number;
  band: [number, number];
  upliftPct: number;
  events: string[];
};

export type EventRow = {
  id: string;
  name: string;
  date: string; // formatted
  venue: string | null;
  distanceKm: number | null;
  expectedAttendance: number | null;
  upliftPct: number | null;
  reasoning: string | null;
  sourceUrl: string | null;
  origin: string;
  type: string;
};

const TYPE_LABEL: Record<string, string> = {
  concert: "Концерт",
  sport: "Спорт",
  festival: "Фестивал",
  conference: "Конференция",
  holiday: "Празник",
  private: "Частно",
  other: "Друго",
};

export function RunHeader({
  city,
  lastRun,
  hasKey,
}: {
  city: string;
  lastRun: string | null;
  hasKey: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [cityVal, setCityVal] = useState(city);
  const [pending, start] = useTransition();
  const [running, startRun] = useTransition();
  const [msg, setMsg] = useState<{ text: string; warn?: boolean } | null>(null);

  const saveCity = () =>
    start(async () => {
      const r = await updateCityAction(cityVal);
      if (r.ok) setEditing(false);
      else setMsg({ text: r.message ?? "Грешка", warn: true });
    });

  const run = () =>
    startRun(async () => {
      setMsg(null);
      const r = await runForecastAction();
      if (!r.ok) setMsg({ text: r.message ?? "Грешка", warn: true });
      // Missing key is already shown permanently above; don't repeat it.
      else if (r.agentError && hasKey) setMsg({ text: r.agentError, warn: true });
      else setMsg({ text: "Прогнозата е обновена." });
    });

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium uppercase tracking-wider text-fg-muted">Град</p>
          {editing ? (
            <div className="mt-1 flex items-center gap-2">
              <Input
                value={cityVal}
                onChange={(e) => setCityVal(e.target.value)}
                className="max-w-[12rem]"
                aria-label="Град"
              />
              <PrimaryButton onClick={saveCity} disabled={pending}>
                Запази
              </PrimaryButton>
            </div>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="mt-1 min-h-11 text-left text-lg font-semibold text-fg underline decoration-dotted underline-offset-4"
            >
              {cityVal} <span className="text-sm font-normal text-fg-muted">(промени)</span>
            </button>
          )}
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <PrimaryButton onClick={run} disabled={running}>
            {running ? "Агентът работи… (до 45 сек)" : "Пусни агента"}
          </PrimaryButton>
          <span className="text-sm text-fg-muted">
            {lastRun ? `последно пускане: ${lastRun}` : "още не е пускан"}
          </span>
        </div>
      </div>
      {!hasKey && (
        <p className="mt-3 rounded-xl bg-amber/15 px-3 py-2 text-sm text-fg">
          Агентът не е конфигуриран (липсва ANTHROPIC_API_KEY) — използват се запазените събития
        </p>
      )}
      {msg && (
        <p
          className={`mt-3 rounded-xl px-3 py-2 text-sm ${
            msg.warn ? "bg-amber/15 text-fg" : "bg-sage/15 text-fg"
          }`}
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: ChartDay }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-white p-3 text-sm shadow-md">
      <p className="font-semibold">{d.label}</p>
      <p>Прогноза: {Math.round(d.value)} €</p>
      <p className="text-fg-muted">Обичайно: {Math.round(d.baseline)} €</p>
      <p className="text-fg-muted">
        Диапазон: {Math.round(d.band[0])}–{Math.round(d.band[1])} €
      </p>
      {d.upliftPct !== 0 && (
        <p className="mt-1 font-medium text-terracotta">
          {d.upliftPct > 0 ? "+" : ""}
          {d.upliftPct}% · {d.events.join(", ")}
        </p>
      )}
    </div>
  );
}

export function RevenueChart({ data }: { data: ChartDay[] }) {
  return (
    <div>
      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
          <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-35} textAnchor="end" height={50} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip content={<ChartTooltip />} />
          <Area dataKey="band" stroke="none" fill="#C1633B" fillOpacity={0.15} isAnimationActive={false} />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.upliftPct >= 10 ? "#C1633B" : d.upliftPct < 0 ? "#B4483A" : "#7A8B6F"} />
            ))}
          </Bar>
          <Line dataKey="baseline" stroke="#736A5E" strokeDasharray="4 3" dot={false} strokeWidth={1.5} />
        </ComposedChart>
      </ResponsiveContainer>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-muted">
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm bg-sage" /> обичаен ден</span>
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm bg-terracotta" /> ден със събитие</span>
        <span>пунктир: без събития · сянка: диапазон</span>
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {data
          .filter((d) => d.events.length > 0)
          .map((d) => (
            <li key={d.date}>
              <span className="font-medium">{d.label}:</span> {d.events.join(", ")}
            </li>
          ))}
      </ul>
    </div>
  );
}

export function EventList({ events }: { events: EventRow[] }) {
  const [pending, start] = useTransition();
  if (events.length === 0) {
    return <p className="text-sm text-fg-muted">Няма събития за следващите 14 дни.</p>;
  }
  return (
    <ul className="space-y-3">
      {events.map((e) => (
        <li key={e.id} className="rounded-xl border border-border bg-card-alt p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium">{e.name}</p>
              <p className="text-sm text-fg-muted">
                {e.date} · {TYPE_LABEL[e.type] ?? e.type}
                {e.venue ? ` · ${e.venue}` : ""}
                {e.distanceKm != null ? ` · ${e.distanceKm} км` : ""}
                {e.expectedAttendance != null ? ` · ~${e.expectedAttendance} души` : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {e.upliftPct != null && (
                <span className="rounded-full bg-terracotta/10 px-2.5 py-1 text-sm font-semibold text-terracotta">
                  {e.upliftPct > 0 ? "+" : ""}
                  {e.upliftPct}%
                </span>
              )}
              <button
                aria-label="Изтрий събитието"
                disabled={pending}
                onClick={() => start(async () => void (await deleteEventAction(e.id)))}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-fg-muted hover:bg-border/50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          {e.reasoning && <p className="mt-1 text-sm">{e.reasoning}</p>}
          <div className="mt-1 text-sm">
            {e.sourceUrl ? (
              <a href={e.sourceUrl} target="_blank" rel="noreferrer" className="text-terracotta underline">
                източник
              </a>
            ) : (
              <span className="rounded-full bg-border/60 px-2 py-0.5 text-fg-muted">
                {e.origin === "seed" ? "демо" : e.origin === "manual" ? "ръчно" : "агент"}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AddEventForm({ minDate }: { minDate: string }) {
  const [name, setName] = useState("");
  const [date, setDate] = useState(minDate);
  const [type, setType] = useState("other");
  const [uplift, setUplift] = useState("20");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      const r = await addEventAction({ name, date, type, upliftPct: Number(uplift) });
      if (r.ok) {
        setName("");
        setErr(null);
      } else setErr(r.message ?? "Грешка");
    });

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Label>Име на събитие</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="напр. Концерт в Арена" />
      </div>
      <div>
        <Label>Дата</Label>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div>
        <Label>Тип</Label>
        <Select value={type} onChange={(e) => setType(e.target.value)}>
          {Object.entries(TYPE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label>Очаквана промяна в продажбите (%)</Label>
        <Input type="number" inputMode="numeric" value={uplift} onChange={(e) => setUplift(e.target.value)} />
      </div>
      <div className="flex items-end">
        <SecondaryButton onClick={submit} disabled={pending} className="w-full">
          Добави събитие
        </SecondaryButton>
      </div>
      {err && <p className="text-sm text-brick sm:col-span-2">{err}</p>}
    </div>
  );
}
