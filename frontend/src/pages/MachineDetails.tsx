import { useQuery } from "@tanstack/react-query";
import { Activity, Archive, ChevronLeft, Cpu, Gauge, HardDrive, Network, PlugZap, Settings2, TerminalSquare, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { engineIcon, EngineBadge } from "@/components/machines/bits";
import { PowerButtons } from "@/components/machines/PowerButtons";
import { ActivityTab, BackupsTab, NetworkTab, OverviewTab, ResourcesTab, SettingsTab, StorageTab } from "@/components/machines/tabs";
import TerminalPane, { disposeTerminals } from "@/components/terminal/TerminalPane";
import SshxPanel from "@/components/tunnels/SshxPanel";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CopyButton, Skeleton } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMachineEvents } from "@/hooks/useMachineEvents";
import { api, ApiError } from "@/services/api";
import type { Machine, NodeInfo } from "@/types";
import { date } from "@/utils/format";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function MachineDetails() {
  const id = Number(useParams().id);
  const nav = useNavigate();
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") ?? "console";
  const { data: m, error } = useQuery({ queryKey: ["machine", id], queryFn: () => api.get<Machine>(`/machines/${id}`),
    refetchInterval: (q) => (["provisioning", "restoring"].includes(q.state.data?.status ?? "") ? 1500 : 5000), retry: false });
  const { data: nodes } = useQuery({ queryKey: ["nodes"], queryFn: () => api.get<NodeInfo[]>("/nodes") });
  useMachineEvents(id, !!m && ["provisioning", "restoring"].includes(m.status));
  useEffect(() => () => disposeTerminals(id), [id]);
  const start = useMutation({ mutationFn: () => api.post(`/machines/${id}/power/start`), onSuccess: () => qc.invalidateQueries({ queryKey: ["machine", id] }) });

  if (error instanceof ApiError) return <Card className="mx-auto mt-10 max-w-md p-8 text-center"><p className="font-medium">{error.status === 403 ? "You don't have access to this machine" : "Machine not found"}</p><Link to="/" className="mt-3 inline-block text-sm text-primary">Back to overview</Link></Card>;
  if (!m) return <Skeleton className="h-40" />;
  const node = nodes?.find((n) => n.id === m.node_id);
  const Icon = engineIcon(m.engine);
  const busy = ["provisioning", "restoring"].includes(m.status);
  return (
    <>
      <button onClick={() => nav(`/${m.product}`)} className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"><ChevronLeft className="size-4" />{m.product.toUpperCase()}</button>
      <Card className="mb-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="grid size-12 place-items-center rounded-xl border border-line bg-elevated text-primary dark:text-indigo-300"><Icon className="size-6" /></div>
            <div>
              <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight">{m.name}</h1><StatusBadge status={m.status} /><EngineBadge engine={m.engine} /></div>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-muted">
                <span className="font-mono">ID {m.id}</span>
                <span>Node <span className="text-fg">{node?.name ?? m.node_id}</span></span>
                <span className="inline-flex items-center gap-1.5">IP <span className="font-mono text-fg">{m.ip_address ?? "—"}</span>{m.ip_address && <CopyButton value={m.ip_address} label="" className="h-6 px-1.5" />}</span>
                <span>Created <span className="text-fg">{date(m.created_at)}</span></span>
              </div>
            </div>
          </div>
          <PowerButtons m={m} />
        </div>
        {busy && (
          <div className="mt-4 overflow-hidden rounded-lg border border-primary/25 bg-primary/[0.06] px-4 py-3">
            <div className="flex items-center gap-3 text-sm"><span className="size-2 animate-pulse2 rounded-full bg-primary" />{m.status_detail ?? "Working…"}</div>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-primary/15"><div className="h-full w-1/3 animate-[slide_1.4s_ease-in-out_infinite] rounded-full bg-primary" /></div>
            <style>{`@keyframes slide{0%{margin-left:-35%}100%{margin-left:100%}}`}</style>
          </div>
        )}
        {m.status === "failed" && <div className="mt-4 flex gap-3 rounded-lg border border-danger/30 bg-danger/[0.07] p-4 text-sm text-danger"><TriangleAlert className="mt-0.5 size-4 shrink-0" /><div><p className="font-medium">Provisioning failed</p><p className="mt-0.5 break-words text-danger/90">{m.status_detail}</p></div></div>}
        {!busy && m.status !== "failed" && m.status_detail && <p className="mt-4 rounded-lg border border-warning/30 bg-warning/[0.07] px-4 py-3 text-sm text-warning">{m.status_detail}</p>}
      </Card>
      <Tabs value={tab} onValueChange={(v) => setSp({ tab: v }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="console"><TerminalSquare />Console</TabsTrigger><TabsTrigger value="overview"><Gauge />Overview</TabsTrigger>
          <TabsTrigger value="resources"><Cpu />Resources</TabsTrigger><TabsTrigger value="network"><Network />Network</TabsTrigger>
          <TabsTrigger value="sshx"><PlugZap />SSHX Tunnel</TabsTrigger><TabsTrigger value="storage"><HardDrive />Storage</TabsTrigger>
          <TabsTrigger value="backups"><Archive />Backups</TabsTrigger><TabsTrigger value="settings"><Settings2 />Settings</TabsTrigger><TabsTrigger value="activity"><Activity />Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="console"><TerminalPane machineId={id} running={m.status === "running"} onNeedStart={() => start.mutate()} /></TabsContent>
        <TabsContent value="overview"><OverviewTab m={m} node={node} /></TabsContent>
        <TabsContent value="resources"><ResourcesTab m={m} /></TabsContent>
        <TabsContent value="network"><NetworkTab m={m} /></TabsContent>
        <TabsContent value="sshx"><SshxPanel m={m} /></TabsContent>
        <TabsContent value="storage"><StorageTab m={m} /></TabsContent>
        <TabsContent value="backups"><BackupsTab m={m} /></TabsContent>
        <TabsContent value="settings"><SettingsTab m={m} /></TabsContent>
        <TabsContent value="activity"><ActivityTab m={m} /></TabsContent>
      </Tabs>
    </>
  );
}
