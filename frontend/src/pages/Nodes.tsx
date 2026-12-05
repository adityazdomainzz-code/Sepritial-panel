import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cpu, KeyRound, Plus, RefreshCw, Trash2, Waypoints } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { CopyButton, EmptyState, Meter } from "@/components/ui/misc";
import { api } from "@/services/api";
import { notify } from "@/store/ui";
import type { NodeInfo } from "@/types";
import { bytes, duration, relTime } from "@/utils/format";

const ENG = ["docker", "podman", "qemu", "kvm", "libvirt"] as const;

export default function Nodes() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["nodes"], queryFn: () => api.get<NodeInfo[]>("/nodes"), refetchInterval: 10000 });
  const [add, setAdd] = useState(false);
  const [form, setForm] = useState({ name: "", agent_url: "", agent_ca: "" });
  const [secret, setSecret] = useState<{ token: string; env: string } | null>(null);
  const [rm, setRm] = useState<NodeInfo | null>(null);
  const inv = () => qc.invalidateQueries({ queryKey: ["nodes"] });
  const create = useMutation({ mutationFn: () => api.post<any>("/nodes", form), onSuccess: (r) => { setAdd(false); setSecret({ token: r.agent_token, env: r.agent_env }); setForm({ name: "", agent_url: "", agent_ca: "" }); inv(); }, onError: notify.err });
  const refresh = useMutation({ mutationFn: (id: number) => api.post(`/nodes/${id}/refresh`), onSuccess: () => { inv(); notify.ok("Node refreshed"); }, onError: notify.err });
  const rotate = useMutation({ mutationFn: (id: number) => api.post<any>(`/nodes/${id}/rotate-token`), onSuccess: (r) => setSecret({ token: r.agent_token, env: r.agent_env }), onError: notify.err });
  const remove = useMutation({ mutationFn: (id: number) => api.del(`/nodes/${id}`), onSuccess: () => { setRm(null); inv(); notify.ok("Node removed"); }, onError: (e) => { setRm(null); notify.err(e); } });
  return (<>
    <PageHeader title="Nodes" description="Hosts that provide CPU, memory and storage. Remote nodes talk to the panel through a signed agent." actions={<Button onClick={() => setAdd(true)}><Plus />Add node</Button>} />
    {!data?.length ? <Card><EmptyState icon={Waypoints} title="No nodes" /></Card> : <div className="space-y-4">{data.map((n) => {
      const m = n.metrics, c = n.capabilities;
      const root = m?.disks?.root;
      return (<Card key={n.id}><CardContent className="pt-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><div className="flex items-center gap-3"><h3 className="text-lg font-semibold">{n.name}</h3><StatusBadge status={n.status} />{n.is_local && <Badge>This host</Badge>}</div>
            <p className="mt-1 text-[13px] text-muted">{n.is_local ? "Runs on the panel server" : n.agent_url} · {m?.os ?? "no data yet"} · last seen {relTime(n.last_seen)}</p>
            {n.status_detail && <p className="mt-1.5 text-[13px] text-danger">{n.status_detail}</p>}</div>
          <div className="flex gap-1.5"><Button variant="secondary" size="sm" loading={refresh.isPending && refresh.variables === n.id} onClick={() => refresh.mutate(n.id)}><RefreshCw />Refresh</Button>
            {!n.is_local && <><Button variant="secondary" size="sm" onClick={() => rotate.mutate(n.id)}><KeyRound />Rotate token</Button><Button variant="ghost" size="icon" className="size-8 hover:text-danger" onClick={() => setRm(n)} aria-label="Remove"><Trash2 /></Button></>}</div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">{ENG.map((e) => <span key={e} title={c?.errors?.[e] ?? ""}><Badge tone={(c as any)?.[e] ? "success" : "neutral"}><span className={`size-1.5 rounded-full ${(c as any)?.[e] ? "bg-success" : "bg-muted/50"}`} />{e === "libvirt" ? "libvirt" : e.toUpperCase().replace("QEMU", "QEMU")}</Badge></span>)}{c?.hw_virt === false && <Badge tone="warning">No VT-x/AMD-V</Badge>}</div>
        {m?.cpu && <div className="mt-5 grid gap-6 md:grid-cols-4">
          <Gauge label="CPU" sub={`${m.cpu.cores} cores · load ${m.cpu.load?.[0]?.toFixed(2)}`} v={m.cpu.usage_percent} />
          <Gauge label="Memory" sub={`${bytes(m.memory?.used, 1)} of ${bytes(m.memory?.total, 0)}`} v={m.memory ? (m.memory.used / m.memory.total) * 100 : 0} />
          <Gauge label="Disk" sub={root?.total ? `${bytes(root.used, 0)} of ${bytes(root.total, 0)}` : "—"} v={root?.total ? ((root.used ?? 0) / root.total) * 100 : 0} />
          <div className="text-[13px]"><div className="mb-1.5 flex items-center justify-between"><span className="font-medium">Machines</span><span className="num text-muted">{n.allocation?.running ?? 0} running / {n.allocation?.machines ?? 0}</span></div><div className="text-muted">{n.allocation ? `${n.allocation.cpu} vCPU · ${n.allocation.ram_mb} MB · ${n.allocation.disk_gb} GB allocated` : ""}</div><div className="mt-1 text-muted">Uptime {duration(m.uptime_seconds)}</div></div>
        </div>}
        {m?.cpu && <p className="mt-4 flex items-center gap-1.5 text-xs text-muted"><Cpu className="size-3.5" />{m.cpu.model} · {Object.entries(m.network ?? {}).map(([k, v]) => `${k} ↓${bytes(v.rx_bytes, 0)} ↑${bytes(v.tx_bytes, 0)}`).slice(0, 3).join("  ·  ")}</p>}
      </CardContent></Card>);
    })}</div>}
    <Dialog open={add} onOpenChange={setAdd}><DialogContent title="Add a node" description="Install the node-agent on the host first (docs/NODE_SETUP.md), then register it here.">
      <div className="space-y-4"><Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="fra-01" /></Field>
        <Field label="Agent URL" hint="Must be https:// unless the host is loopback."><Input value={form.agent_url} onChange={(e) => setForm({ ...form, agent_url: e.target.value })} placeholder="https://10.0.0.12:8443" className="font-mono" /></Field>
        <Field label="Agent certificate (PEM)" hint="Required for self-signed agents, as printed by install-agent.sh. Leave empty if the agent has a public certificate."><Textarea value={form.agent_ca} onChange={(e) => setForm({ ...form, agent_ca: e.target.value })} className="font-mono text-[11px]" placeholder="-----BEGIN CERTIFICATE-----" /></Field>
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setAdd(false)}>Cancel</Button><Button loading={create.isPending} disabled={!form.name || !form.agent_url} onClick={() => create.mutate()}>Add node</Button></div></div></DialogContent></Dialog>
    <Dialog open={!!secret} onOpenChange={(o) => !o && setSecret(null)}><DialogContent title="Agent credentials" description="Shown once. Put this in /etc/sepritial/agent.env on the node, then restart the agent." className="max-w-xl">
      <pre className="overflow-x-auto rounded-lg bg-bg p-4 font-mono text-xs leading-relaxed">{secret?.env}</pre><div className="mt-4 flex justify-end gap-2"><CopyButton value={secret?.env ?? ""} label="Copy" /><Button onClick={() => setSecret(null)}>Done</Button></div></DialogContent></Dialog>
    <Dialog open={!!rm} onOpenChange={(o) => !o && setRm(null)}><DialogContent title={`Remove ${rm?.name}?`} description="Machines must be deleted first."><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setRm(null)}>Cancel</Button><Button variant="danger" loading={remove.isPending} onClick={() => rm && remove.mutate(rm.id)}>Remove</Button></div></DialogContent></Dialog>
  </>);
}
function Gauge({ label, sub, v }: { label: string; sub: string; v: number }) {
  return <div><div className="mb-1.5 flex items-center justify-between text-[13px]"><span className="font-medium">{label}</span><span className="num text-muted">{Math.round(v)}%</span></div><Meter value={v} /><div className="mt-1.5 text-xs text-muted">{sub}</div></div>;
}
