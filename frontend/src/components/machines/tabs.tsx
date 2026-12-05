import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, ArrowDownToLine, ArrowUpFromLine, Camera, Cpu, HardDrive, Hammer, MemoryStick, Timer, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LiveChart } from "@/components/charts/LiveChart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState, Meter } from "@/components/ui/misc";
import { Switch } from "@/components/ui/switch";
import { actionLabel } from "@/utils/actions";
import { api } from "@/services/api";
import { notify } from "@/store/ui";
import type { ActivityItem, Iso, Machine, NodeInfo, Stats } from "@/types";
import { bytes, date, duration, mb, pct, relTime } from "@/utils/format";
import BackupTable from "./BackupTable";

const KV = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-6 border-b border-line/60 py-2.5 last:border-0"><dt className="text-[13px] text-muted">{k}</dt><dd className="min-w-0 break-words text-right text-sm font-medium">{v}</dd></div>
);

export function OverviewTab({ m, node }: { m: Machine; node?: NodeInfo }) {
  const running = m.status === "running";
  const [hist, setHist] = useState<{ t: number; cpu: number | null; mem: number }[]>([]);
  const { data: s } = useQuery({ queryKey: ["stats", m.id], queryFn: () => api.get<Stats>(`/machines/${m.id}/stats`), enabled: running, refetchInterval: 3000, retry: false });
  useEffect(() => { if (s) setHist((h) => [...h.slice(-59), { t: Date.now(), cpu: s.cpu_percent, mem: s.mem_used_bytes / 1048576 }]); }, [s]);
  if (!running) return <Card><EmptyState icon={Activity} title="No live data" body="Statistics are collected from the engine while the machine is running." /></Card>;
  const memPct = s && s.mem_limit_bytes ? (s.mem_used_bytes / s.mem_limit_bytes) * 100 : 0;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Cpu} label="CPU" value={s ? pct(s.cpu_percent) : "—"} sub={`${m.cpu_cores} vCPU limit`} meter={s?.cpu_percent != null && s.cpu_percent >= 0 ? s.cpu_percent / Math.max(m.cpu_cores, 1) : undefined} />
        <Metric icon={MemoryStick} label="Memory" value={s ? bytes(s.mem_used_bytes) : "—"} sub={s ? `of ${bytes(s.mem_limit_bytes, 0)}` : ""} meter={s ? memPct : undefined} />
        <Metric icon={HardDrive} label="Disk" value={`${m.disk_gb} GB`} sub="allocated limit" />
        <Metric icon={Timer} label="Uptime" value={duration(s?.uptime_seconds)} sub={s?.uptime_seconds == null ? "not reported by this engine" : "since last start"} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader><CardTitle>Live usage</CardTitle><CardDescription className="mt-0">Sampled every 3 seconds</CardDescription></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div><div className="mb-1 text-xs text-muted">CPU %</div><LiveChart data={hist.map((h) => ({ t: h.t, v: h.cpu != null && h.cpu >= 0 ? h.cpu : null }))} color="#6366F1" unit="%" /></div>
            <div><div className="mb-1 text-xs text-muted">Memory MB</div><LiveChart data={hist.map((h) => ({ t: h.t, v: h.mem }))} color="#22C55E" unit="MB" /></div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Machine information</CardTitle></CardHeader>
          <CardContent><dl>
            <KV k="Engine" v={<span className="capitalize">{m.engine}</span>} /><KV k="Architecture" v={m.arch} /><KV k="Node" v={node?.name ?? `#${m.node_id}`} />
            <KV k="Image" v={<span className="font-mono text-xs">{m.image ?? "ISO install"}</span>} /><KV k="Hostname" v={m.hostname ?? "—"} /><KV k="Created" v={date(m.created_at)} />
            <KV k="Network I/O" v={<span className="num inline-flex items-center gap-3"><span className="inline-flex items-center gap-1"><ArrowDownToLine className="size-3.5 text-success" />{bytes(s?.net_rx_bytes)}</span><span className="inline-flex items-center gap-1"><ArrowUpFromLine className="size-3.5 text-primary" />{bytes(s?.net_tx_bytes)}</span></span>} />
          </dl></CardContent>
        </Card>
      </div>
    </div>
  );
}
function Metric({ icon: I, label, value, sub, meter }: { icon: React.ElementType; label: string; value: React.ReactNode; sub?: string; meter?: number }) {
  return <Card className="p-4"><div className="flex items-center justify-between text-muted"><span className="text-[13px]">{label}</span><I className="size-4" /></div><div className="num mt-2 text-2xl font-semibold tracking-tight">{value}</div>{meter != null && <Meter value={meter} className="mt-3" />}<div className="mt-2 text-xs text-muted">{sub}</div></Card>;
}

export function ResourcesTab({ m }: { m: Machine }) {
  return (
    <Card className="max-w-2xl"><CardHeader><div><CardTitle>Allocated resources</CardTitle><CardDescription>Limits enforced by {m.engine === "docker" || m.engine === "podman" ? "the container engine's cgroups" : "libvirt"}.</CardDescription></div></CardHeader>
      <CardContent><dl><KV k="CPU" v={`${m.cpu_cores} vCPU`} /><KV k="Memory" v={mb(m.ram_mb)} /><KV k="Disk" v={`${m.disk_gb} GB`} /></dl>
        <p className="mt-4 rounded-lg bg-elevated px-3.5 py-3 text-[13px] text-muted">Live resizing is not available yet. To change limits, create a new machine from a backup or snapshot.</p></CardContent></Card>
  );
}

export function NetworkTab({ m }: { m: Machine }) {
  const { data: ports } = useQuery({ queryKey: ["ports", m.id], queryFn: () => api.get<{ id: number; ip: string; host_port: number; container_port: number }[]>(`/machines/${m.id}/ports`) });
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Addressing</CardTitle></CardHeader><CardContent><dl>
        <KV k="IP address" v={<span className="font-mono">{m.ip_address ?? "not assigned"}</span>} /><KV k="Hostname" v={m.hostname ?? "—"} />
        {m.product === "vds" && <KV k="NIC model" v={m.config.nic_model} />}<KV k="Network" v={m.config.network ?? "default"} /></dl></CardContent></Card>
      <Card><CardHeader><CardTitle>Port mappings</CardTitle></CardHeader>
        {m.product === "vds" ? <CardContent><p className="text-sm text-muted">VMs use the libvirt network directly; port mappings apply to containers.</p></CardContent>
          : ports?.length ? <CardContent><dl>{ports.map((p) => <KV key={p.id} k={`${p.ip}:${p.host_port}`} v={<span className="font-mono">→ {p.container_port}</span>} />)}</dl></CardContent>
          : <CardContent><p className="text-sm text-muted">No ports are mapped to this machine.</p></CardContent>}</Card>
    </div>
  );
}

export function StorageTab({ m }: { m: Machine }) {
  const { data: isos } = useQuery({ queryKey: ["isos"], queryFn: () => api.get<Iso[]>("/isos"), enabled: !!m.iso_id });
  const iso = isos?.find((i) => i.id === m.iso_id);
  return (
    <Card className="max-w-2xl"><CardHeader><CardTitle>Storage</CardTitle></CardHeader><CardContent><dl>
      <KV k="Disk limit" v={`${m.disk_gb} GB`} /><KV k="Backing" v={m.product === "vps" ? "Container filesystem" : "qcow2 disk image"} />
      {m.product === "vds" && <KV k="Install media" v={iso ? `${iso.name} (${bytes(iso.size_bytes)})` : `ISO #${m.iso_id}`} />}</dl></CardContent></Card>
  );
}

export function BackupsTab({ m }: { m: Machine }) {
  const qc = useQueryClient();
  const [kind, setKind] = useState<"backup" | "snapshot">("snapshot");
  const [name, setName] = useState("");
  const create = useMutation({
    mutationFn: () => api.post("/backups", { machine_id: m.id, kind, name }),
    onSuccess: () => { setName(""); notify.ok(`${kind === "snapshot" ? "Snapshot" : "Backup"} started`); qc.invalidateQueries({ queryKey: ["backups"] }); }, onError: notify.err,
  });
  return (
    <div className="space-y-4">
      <Card><CardContent className="flex flex-wrap items-end gap-3 pt-5">
        <Field label="Type" className="w-40"><Select value={kind} onChange={(e) => setKind(e.target.value as any)}><option value="snapshot">Snapshot</option><option value="backup">Backup</option></Select></Field>
        <Field label="Name" className="min-w-52 flex-1"><Input value={name} onChange={(e) => setName(e.target.value.toLowerCase())} placeholder="before-upgrade" /></Field>
        <Button disabled={name.length < 2} loading={create.isPending} onClick={() => create.mutate()}><Camera />Create</Button>
        {m.product === "vds" && <p className="w-full text-xs text-muted">VM backups copy the disk, so the VM must be stopped first.</p>}
      </CardContent></Card>
      <Card><BackupTable machineId={m.id} /></Card>
    </div>
  );
}

export function SettingsTab({ m }: { m: Machine }) {
  const qc = useQueryClient(); const nav = useNavigate();
  const [open, setOpen] = useState<"" | "delete" | "rebuild">(""); const [typed, setTyped] = useState("");
  const patch = useMutation({ mutationFn: (serial_getty: boolean) => api.patch(`/machines/${m.id}`, { serial_getty }), onSuccess: () => qc.invalidateQueries({ queryKey: ["machine", m.id] }), onError: notify.err });
  const rebuild = useMutation({ mutationFn: () => api.post(`/machines/${m.id}/rebuild?confirm=true`), onSuccess: () => { setOpen(""); notify.ok("Rebuilding"); qc.invalidateQueries({ queryKey: ["machine", m.id] }); }, onError: notify.err });
  const del = useMutation({ mutationFn: () => api.del(`/machines/${m.id}`), onSuccess: () => { notify.ok(`${m.name} deleted`); qc.invalidateQueries({ queryKey: ["machines"] }); nav(`/${m.product}`); }, onError: notify.err });
  return (
    <div className="max-w-2xl space-y-4">
      {m.product === "vds" && (
        <Card><CardContent className="flex items-center justify-between gap-6 pt-5">
          <div><p className="font-medium">Guest has a serial console</p><p className="mt-0.5 text-sm text-muted">Enable only if the guest runs a getty on ttyS0. This allows opening the terminal without the guest agent.</p></div>
          <Switch checked={!!m.config.serial_getty} onCheckedChange={(v) => patch.mutate(v)} /></CardContent></Card>
      )}
      {m.product === "vps" && (
        <Card><CardContent className="flex items-center justify-between gap-6 pt-5">
          <div><p className="font-medium">Rebuild</p><p className="mt-0.5 text-sm text-muted">Recreate the container from its original image. Data inside it is discarded.</p></div>
          <Button variant="secondary" onClick={() => setOpen("rebuild")}><Hammer />Rebuild</Button></CardContent></Card>
      )}
      <Card className="border-danger/30"><CardContent className="flex items-center justify-between gap-6 pt-5">
        <div><p className="font-medium text-danger">Delete machine</p><p className="mt-0.5 text-sm text-muted">Removes the machine, its backups, and any SSHX session. This cannot be undone.</p></div>
        <Button variant="danger" onClick={() => setOpen("delete")}><Trash2 />Delete</Button></CardContent></Card>
      <Dialog open={open === "rebuild"} onOpenChange={(o) => !o && setOpen("")}><DialogContent title="Rebuild this container?" description="Its filesystem will be replaced by a fresh copy of the image.">
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen("")}>Cancel</Button><Button variant="danger" loading={rebuild.isPending} onClick={() => rebuild.mutate()}>Rebuild</Button></div></DialogContent></Dialog>
      <Dialog open={open === "delete"} onOpenChange={(o) => { if (!o) { setOpen(""); setTyped(""); } }}><DialogContent title={`Delete ${m.name}?`} description="Type the machine name to confirm.">
        <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={m.name} autoFocus />
        <div className="mt-4 flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen("")}>Cancel</Button><Button variant="danger" disabled={typed !== m.name} loading={del.isPending} onClick={() => del.mutate()}>Delete permanently</Button></div></DialogContent></Dialog>
    </div>
  );
}

export function ActivityTab({ m }: { m: Machine }) {
  const { data } = useQuery({ queryKey: ["m-activity", m.id], queryFn: () => api.get<{ id: number; action: string; detail: Record<string, any>; at: string }[]>(`/machines/${m.id}/activity`), refetchInterval: 8000 });
  if (!data?.length) return <Card><EmptyState icon={Activity} title="No activity yet" /></Card>;
  return <Card><ul className="divide-y divide-line">{data.map((a) => <li key={a.id} className="flex items-center justify-between px-5 py-3 text-sm"><span>{actionLabel(a.action)}</span><time className="text-xs text-muted">{relTime(a.at)}</time></li>)}</ul></Card>;
}
export type { ActivityItem };
