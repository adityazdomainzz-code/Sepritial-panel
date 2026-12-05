import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function LiveChart({ data, color, unit, domain }: { data: { t: number; v: number | null }[]; color: string; unit: string; domain?: [number, number] }) {
  const id = `g${color.replace("#", "")}`;
  return (
    <ResponsiveContainer width="100%" height={150}>
      <AreaChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.35} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="t" hide />
        <YAxis domain={domain ?? [0, "auto"]} tick={{ fill: "rgb(var(--muted))", fontSize: 11 }} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => (v >= 100 ? String(Math.round(v)) : v.toFixed(v < 10 ? 1 : 0))} tickCount={4} />
        <Tooltip contentStyle={{ background: "rgb(var(--card))", border: "1px solid rgb(var(--line))", borderRadius: 10, fontSize: 12 }} labelFormatter={() => ""} formatter={(v: number) => [`${v.toFixed(1)} ${unit}`, ""]} separator="" />
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${id})`} isAnimationActive={false} connectNulls />
      </AreaChart>
    </ResponsiveContainer>
  );
}
