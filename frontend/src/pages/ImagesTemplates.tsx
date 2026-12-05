import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Disc3, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { api } from "@/services/api";
import { useAuth } from "@/store/auth";
import { notify } from "@/store/ui";
import type { Template } from "@/types";
import { mb } from "@/utils/format";

const blank = { name: "", family: "custom", image: "", description: "", default_cpu: 1, default_ram_mb: 512, default_disk_gb: 10, default_env: {}, is_active: true };
export default function ImagesTemplates() {
  const admin = useAuth((s) => s.user?.role === "admin");
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["templates"], queryFn: () => api.get<Template[]>("/templates") });
  const [edit, setEdit] = useState<(Partial<Template> & typeof blank) | null>(null);
  const save = useMutation({ mutationFn: () => (edit as any).id ? api.put(`/templates/${(edit as any).id}`, edit) : api.post("/templates", edit), onSuccess: () => { setEdit(null); qc.invalidateQueries({ queryKey: ["templates"] }); notify.ok("Template saved"); }, onError: notify.err });
  const del = useMutation({ mutationFn: (id: number) => api.del(`/templates/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["templates"] }), onError: notify.err });
  return (<><PageHeader title="Images & Templates" description="Container templates with default resources. VM installation media lives in the ISO Manager." actions={admin ? <Button onClick={() => setEdit({ ...blank })}><Plus />New template</Button> : undefined} />
    {!data?.length ? <Card><EmptyState icon={Layers} title="No templates" /></Card> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data.map((t) => (
      <Card key={t.id}><CardContent className="pt-5"><div className="flex items-start justify-between"><div className="grid size-10 place-items-center rounded-lg border border-line bg-elevated text-primary dark:text-indigo-300"><Layers className="size-5" /></div>{!t.is_active && <Badge tone="warning">Hidden</Badge>}</div>
        <h3 className="mt-4 font-semibold">{t.name}</h3><p className="mt-0.5 font-mono text-xs text-muted">{t.image}</p>{t.description && <p className="mt-2 text-[13px] text-muted">{t.description}</p>}
        <p className="num mt-3 text-[13px] text-muted">{t.default_cpu} vCPU · {mb(t.default_ram_mb)} · {t.default_disk_gb} GB</p>
        <div className="mt-4 flex gap-2"><Button asChild size="sm"><Link to="/create?product=vps">Use</Link></Button>{admin && <><Button variant="secondary" size="sm" onClick={() => setEdit({ ...t, description: t.description ?? "" } as any)}><Pencil />Edit</Button><Button variant="ghost" size="icon" className="size-8 hover:text-danger" onClick={() => del.mutate(t.id)} aria-label="Delete"><Trash2 /></Button></>}</div></CardContent></Card>))}</div>}
    {admin && <Card className="mt-6"><CardContent className="flex items-center justify-between gap-4 pt-5"><div className="flex items-center gap-3"><Disc3 className="size-5 text-muted" /><div><p className="font-medium">VM installation media</p><p className="text-sm text-muted">Upload or download ISO images for VDS.</p></div></div><Button asChild variant="secondary"><Link to="/iso">Open ISO Manager</Link></Button></CardContent></Card>}
    <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}><DialogContent title={(edit as any)?.id ? "Edit template" : "New template"} className="max-w-xl">{edit && <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Name"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field><Field label="Family"><Select value={edit.family} onChange={(e) => setEdit({ ...edit, family: e.target.value })}>{["ubuntu", "debian", "alpine", "custom"].map((x) => <option key={x}>{x}</option>)}</Select></Field></div>
      <Field label="Image"><Input value={edit.image} onChange={(e) => setEdit({ ...edit, image: e.target.value })} className="font-mono" placeholder="ubuntu:24.04" /></Field>
      <Field label="Description"><Input value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-3"><Field label="vCPU"><Input type="number" step="0.5" value={edit.default_cpu} onChange={(e) => setEdit({ ...edit, default_cpu: +e.target.value })} /></Field><Field label="RAM (MB)"><Input type="number" value={edit.default_ram_mb} onChange={(e) => setEdit({ ...edit, default_ram_mb: +e.target.value })} /></Field><Field label="Disk (GB)"><Input type="number" value={edit.default_disk_gb} onChange={(e) => setEdit({ ...edit, default_disk_gb: +e.target.value })} /></Field></div>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button loading={save.isPending} disabled={!edit.name || !edit.image} onClick={() => save.mutate()}>Save</Button></div></div>}</DialogContent></Dialog></>);
}
