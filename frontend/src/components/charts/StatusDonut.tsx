import { Cell, Pie, PieChart } from "recharts";

export function StatusDonut({ running, stopped, failed }: { running: number; stopped: number; failed: number }) {
  const total = running + stopped + failed;
  const data = total ? [{ n: "Running", v: running, c: "#22C55E" }, { n: "Stopped", v: stopped, c: "#64748B" }, { n: "Failed", v: failed, c: "#EF4444" }].filter((d) => d.v) : [{ n: "None", v: 1, c: "rgb(30 41 59)" }];
  return (
    <div className="relative size-[148px] shrink-0">
      <PieChart width={148} height={148}>
        <Pie data={data} dataKey="v" innerRadius={52} outerRadius={70} paddingAngle={data.length > 1 ? 3 : 0} stroke="none" cornerRadius={4} isAnimationActive={false}>
          {data.map((d) => <Cell key={d.n} fill={d.c} />)}
        </Pie>
      </PieChart>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><div className="num text-3xl font-semibold leading-none">{total}</div><div className="mt-1 text-xs text-muted">machines</div></div></div>
    </div>
  );
}
