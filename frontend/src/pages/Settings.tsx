import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { api } from "@/services/api";
import { notify } from "@/store/ui";

type S = Record<string, any>;
export default function Settings() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["settings"], queryFn: () => api.get<S>("/settings") });
  const [v, setV] = useState<S>({});
  useEffect(() => { if (data) setV(data); }, [data]);
  const save = useMutation({ mutationFn: () => api.put<S>("/settings", v), onSuccess: (r) => { qc.setQueryData(["settings"], r); notify.ok("Settings saved"); }, onError: notify.err });
  const num = (k: string, label: string, hint: string, step = 1) => <Field label={label} hint={hint}><Input type="number" step={step} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: +e.target.value })} className="max-w-40" /></Field>;
  return (<><PageHeader title="Settings" description="Panel-wide limits and storage." actions={<Button loading={save.isPending} onClick={() => save.mutate()}>Save changes</Button>} />
    <div className="grid max-w-5xl gap-4 lg:grid-cols-2">
      <Card><CardHeader><div><CardTitle>Capacity</CardTitle><CardDescription>How far a node may be over-allocated. 1.0 means no overcommit.</CardDescription></div></CardHeader><CardContent className="space-y-5">
        {num("ram_overcommit", "Memory overcommit", "Multiple of physical RAM", 0.1)}{num("cpu_overcommit", "CPU overcommit", "vCPUs per physical core", 0.5)}{num("disk_overcommit", "Disk overcommit", "Multiple of root filesystem size", 0.1)}</CardContent></Card>
      <Card><CardHeader><div><CardTitle>Users</CardTitle><CardDescription>What non-admin users may do.</CardDescription></div></CardHeader><CardContent className="space-y-5">
        <div className="flex items-center justify-between gap-6"><div><p className="text-sm font-medium">Users can create machines</p><p className="text-[13px] text-muted">Otherwise only admins can.</p></div><Switch checked={!!v.users_can_create} onCheckedChange={(c) => setV({ ...v, users_can_create: c })} /></div>
        {num("max_machines_per_user", "Machines per user", "0 means unlimited")}{num("iso_max_size_gb", "Maximum ISO size (GB)", "Applies to uploads and downloads")}</CardContent></Card>
      <Card className="lg:col-span-2"><CardHeader><div><CardTitle>Storage on this host</CardTitle><CardDescription>Remote nodes use the paths in their own agent.env.</CardDescription></div></CardHeader><CardContent className="grid gap-5 sm:grid-cols-2">
        <Field label="ISO directory"><Input value={v.iso_storage_path ?? ""} onChange={(e) => setV({ ...v, iso_storage_path: e.target.value })} className="font-mono text-xs" /></Field>
        <Field label="Backup directory"><Input value={v.backup_storage_path ?? ""} onChange={(e) => setV({ ...v, backup_storage_path: e.target.value })} className="font-mono text-xs" /></Field></CardContent></Card>
    </div></>);
}
