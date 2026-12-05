import { useQuery } from "@tanstack/react-query";
import { Activity, Cpu, HardDrive, MemoryStick, PlugZap, Plus, Waypoints } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusDonut } from "@/components/charts/StatusDonut";
import { StatTile } from "@/components/dashboard/StatTile";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, Meter, Skeleton } from "@/components/ui/misc";
import { api } from "@/services/api";
import { useAuth } from "@/store/auth";
import type { Dashboard as D } from "@/types";
import { bytes, mb, relTime } from "@/utils/format";
import { actionLabel } from "@/utils/actions";

export default function Dashboard() {
  const isAdmin = useAuth((s) => s.user?.role === "admin");
  const { data: d } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<D>("/dashboard"), refetchInterval: 8000 });
  if (!d) return <><PageHeader title="Overview" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div></>;
  const total = d.total_vps + d.total_vds;
  const s = d.storage;
  return (
    <>
      <PageHeader title="Overview" description="Live state of your machines and nodes." actions={<Button asChild><Link to="/create"><Plus />New machine</Link></Button>} />
      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <Card className="flex flex-wrap items-center gap-8 p-6">
          <StatusDonut running={d.running} stopped={d.stopped} failed={d.failed} />
          <div className="grid flex-1 grid-cols-2 gap-x-8 gap-y-5 min-w-[260px]">
            <Figure label="VPS containers" value={d.total_vps} />
            <Figure label="VDS virtual machines" value={d.total_vds} />
            <Figure label="Running" value={d.running} dot="bg-success" />
            <Figure label="Stopped" value={d.stopped} dot="bg-muted/60" />
            {d.failed > 0 && <Figure label="Failed" value={d.failed} dot="bg-danger" />}
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-4">
          <StatTile icon={MemoryStick} label="Allocated RAM" value={mb(d.allocated_ram_mb)} sub={`across ${total} machine${total === 1 ? "" : "s"}`} />
          <StatTile icon={Cpu} label="Allocated CPU" value={`${d.allocated_cpu % 1 ? d.allocated_cpu.toFixed(1) : d.allocated_cpu} cores`} sub="reserved vCPUs" />
          <StatTile icon={HardDrive} label="Storage" value={s.used_bytes != null ? bytes(s.used_bytes, 0) : `${s.allocated_gb} GB`}
            meter={s.total_bytes ? { value: s.used_bytes ?? 0, max: s.total_bytes } : undefined}
            sub={s.total_bytes ? `of ${bytes(s.total_bytes, 0)} · ${s.allocated_gb} GB allocated` : "allocated to machines"} />
          <StatTile icon={PlugZap} label="SSHX sessions" value={d.active_sshx} sub="active tunnels" />
        </div>
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[1.25fr_1fr]">
        {isAdmin && (
          <Card>
            <CardHeader><CardTitle>Node health</CardTitle><Button asChild variant="ghost" size="sm"><Link to="/nodes">Manage</Link></Button></CardHeader>
            {d.nodes.length === 0 ? <EmptyState icon={Waypoints} title="No nodes yet" /> : (
              <ul className="divide-y divide-line">
                {d.nodes.map((n) => (
                  <li key={n.id} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-5 py-3.5 sm:grid-cols-[1.1fr_1fr_1fr_auto]">
                    <div className="font-medium">{n.name}</div>
                    <Usage label="CPU" v={n.cpu_percent} />
                    <Usage label="RAM" v={n.mem_total ? ((n.mem_used ?? 0) / n.mem_total) * 100 : null} />
                    <StatusBadge status={n.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
        <Card className={isAdmin ? "" : "xl:col-span-2"}>
          <CardHeader><CardTitle>Recent activity</CardTitle><Button asChild variant="ghost" size="sm"><Link to="/activity">View all</Link></Button></CardHeader>
          {d.recent_activity.length === 0 ? <EmptyState icon={Activity} title="Nothing yet" body="Actions you take will show up here." /> : (
            <ul className="px-5 pb-4">
              {d.recent_activity.slice(0, 7).map((a, i) => (
                <li key={i} className="relative flex gap-3 py-2.5 pl-5 before:absolute before:left-[3px] before:top-[18px] before:size-[7px] before:rounded-full before:bg-primary/70 after:absolute after:left-[6px] after:top-7 after:bottom-[-10px] after:w-px after:bg-line last:after:hidden">
                  <div className="min-w-0 flex-1 text-sm">{actionLabel(a.action)}{a.machine_id && <Link to={`/machines/${a.machine_id}`} className="ml-1.5 text-primary hover:underline dark:text-indigo-300">#{a.machine_id}</Link>}</div>
                  <time className="shrink-0 text-xs text-muted">{relTime(a.at)}</time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Figure({ label, value, dot }: { label: string; value: number; dot?: string }) {
  return <div><div className="flex items-center gap-2 text-[13px] text-muted">{dot && <span className={`size-2 rounded-full ${dot}`} />}{label}</div><div className="num mt-1 text-3xl font-semibold tracking-tight">{value}</div></div>;
}
function Usage({ label, v }: { label: string; v: number | null }) {
  return (
    <div className="hidden sm:block">
      <div className="mb-1 flex justify-between text-xs text-muted"><span>{label}</span><span className="num">{v == null ? "—" : `${Math.round(v)}%`}</span></div>
      <Meter value={v ?? 0} />
    </div>
  );
}
