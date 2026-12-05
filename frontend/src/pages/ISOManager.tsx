import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Disc3, Download, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState, Meter, Table, Td, Th } from "@/components/ui/misc";
import { api } from "@/services/api";
import { useAuth } from "@/store/auth";
import { notify } from "@/store/ui";
import type { Iso, NodeInfo } from "@/types";
import { bytes, relTime } from "@/utils/format";

const blank = { name: "", node_id: 0, arch: "amd64", os_family: "linux", sha256: "", url: "" };

export default function ISOManager() {
  const qc = useQueryClient();
  const { data: isos } = useQuery({ queryKey: ["isos"], queryFn: () => api.get<Iso[]>("/isos"), refetchInterval: (q) => (q.state.data?.some((i) => ["downloading", "verifying", "uploading"].includes(i.status)) ? 1000 : 8000) });
  const { data: nodes } = useQuery({ queryKey: ["nodes"], queryFn: () => api.get<NodeInfo[]>("/nodes") });
  const [mode, setMode] = useState<"" | "upload" | "url">("");
  const [f, setF] = useState(blank);
  const file = useRef<HTMLInputElement>(null);
  const [prog, setProg] = useState<number | null>(null);
  const inv = () => qc.invalidateQueries({ queryKey: ["isos"] });
  const nodeId = f.node_id || nodes?.[0]?.id || 0;
  const close = () => { setMode(""); setF(blank); setProg(null); };

  const download = useMutation({ mutationFn: () => api.post("/isos/download", { name: f.name, url: f.url, node_id: nodeId, arch: f.arch, os_family: f.os_family, sha256: f.sha256 || null }),
    onSuccess: () => { notify.ok("Download started"); close(); inv(); }, onError: notify.err });
  const del = useMutation({ mutationFn: (id: number) => api.del(`/isos/${id}`), onSuccess: () => { notify.ok("ISO deleted"); inv(); }, onError: notify.err });
  const verify = useMutation({ mutationFn: (i: Iso) => api.post<Iso>(`/isos/${i.id}/verify`, i.expected_sha256 ? { sha256: i.expected_sha256 } : {}), onSuccess: () => { notify.ok("Checksum verified"); inv(); }, onError: notify.err });

  function upload() {  // XHR, because fetch cannot report upload progress
    const file_ = file.current?.files?.[0]; if (!file_) return;
    const fd = new FormData();
    fd.set("file", file_); fd.set("name", f.name || file_.name.replace(/\.iso$/i, "")); fd.set("node_id", String(nodeId)); fd.set("arch", f.arch); fd.set("os_family", f.os_family); if (f.sha256) fd.set("sha256", f.sha256);
    const x = new XMLHttpRequest();
    x.open("POST", "/api/v1/isos/upload");
    x.setRequestHeader("Authorization", `Bearer ${useAuth.getState().token}`);
    x.upload.onprogress = (e) => e.lengthComputable && setProg(Math.round((e.loaded / e.total) * 100));
    x.onload = () => { setProg(null); if (x.status < 300) { notify.ok("ISO uploaded"); close(); inv(); } else { try { notify.err(new Error(JSON.parse(x.responseText).detail)); } catch { notify.err(new Error("Upload failed")); } } };
    x.onerror = () => { setProg(null); notify.err(new Error("Upload failed: connection lost")); };
    setProg(0); x.send(fd);
  }
  const nodeName = (id: number) => nodes?.find((n) => n.id === id)?.name ?? `#${id}`;
  const form = (<div className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Display name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ubuntu 24.04 Server" /></Field>
      <Field label="Node"><Select value={nodeId} onChange={(e) => setF({ ...f, node_id: +e.target.value })}>{nodes?.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</Select></Field>
      <Field label="Architecture"><Select value={f.arch} onChange={(e) => setF({ ...f, arch: e.target.value })}><option value="amd64">AMD64</option><option value="arm64">ARM64</option></Select></Field>
      <Field label="Operating system"><Select value={f.os_family} onChange={(e) => setF({ ...f, os_family: e.target.value })}><option value="linux">Linux</option><option value="windows">Windows</option><option value="other">Other</option></Select></Field></div>
    <Field label="SHA-256 checksum" hint="Optional but recommended. The file is rejected if it does not match."><Input value={f.sha256} onChange={(e) => setF({ ...f, sha256: e.target.value.trim() })} className="font-mono text-xs" placeholder="64 hex characters" /></Field></div>);
  return (<>
    <PageHeader title="ISO Manager" description="Installation media for VDS machines." actions={<><Button variant="secondary" onClick={() => setMode("url")}><Download />From URL</Button><Button onClick={() => setMode("upload")}><Upload />Upload ISO</Button></>} />
    <Card>{!isos?.length ? <EmptyState icon={Disc3} title="No ISO images" body="Upload a file or download one from a URL to create VDS machines." /> : (
      <Table><thead><tr className="border-b border-line"><Th>Name</Th><Th>Status</Th><Th>Size</Th><Th>Arch</Th><Th>Checksum</Th><Th>Node</Th><Th>Added</Th><Th className="text-right">Actions</Th></tr></thead><tbody>
        {isos.map((i) => { const busy = ["downloading", "verifying", "uploading"].includes(i.status); return (
          <tr key={i.id} className="border-b border-line/60 last:border-0 align-top">
            <Td><div className="font-medium">{i.name}</div>{i.source_url && <div className="max-w-60 truncate text-xs text-muted">{i.source_url}</div>}{i.error && <div className="mt-1 max-w-xs text-xs text-danger">{i.error}</div>}</Td>
            <Td><StatusBadge status={i.status} />{busy && <div className="mt-2 w-32"><Meter value={i.downloaded_bytes} max={i.size_bytes || i.downloaded_bytes || 1} /><div className="num mt-1 text-[11px] text-muted">{bytes(i.downloaded_bytes)}{i.size_bytes ? ` / ${bytes(i.size_bytes)}` : ""}</div></div>}</Td>
            <Td className="num text-muted">{i.status === "ready" ? bytes(i.size_bytes) : "—"}</Td><Td><Badge>{i.arch.toUpperCase()}</Badge></Td>
            <Td>{i.checksum_verified ? <Badge tone="success"><BadgeCheck className="size-3.5" />Verified</Badge> : i.actual_sha256 ? <span className="font-mono text-xs text-muted" title={i.actual_sha256}>{i.actual_sha256.slice(0, 12)}…</span> : "—"}</Td>
            <Td className="text-muted">{nodeName(i.node_id)}</Td><Td className="text-muted">{relTime(i.created_at)}</Td>
            <Td><div className="flex justify-end gap-1">{i.status === "ready" && <Button variant="ghost" size="icon" className="size-8" title="Re-verify checksum" onClick={() => verify.mutate(i)}><ShieldCheck /></Button>}<Button variant="ghost" size="icon" className="size-8 hover:text-danger" disabled={busy} onClick={() => del.mutate(i.id)} aria-label="Delete"><Trash2 /></Button></div></Td></tr>); })}
      </tbody></Table>)}</Card>
    <p className="mt-3 text-xs text-muted">Storage location is set per node: Settings for this host, <code className="font-mono">agent.env</code> for remote nodes. KVM needs the ISO architecture to match the host.</p>
    <Dialog open={mode === "upload"} onOpenChange={(o) => !o && prog === null && close()}><DialogContent title="Upload ISO" className="max-w-xl">{form}
      <input ref={file} type="file" accept=".iso" className="mt-4 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-elevated file:px-3 file:py-2 file:text-sm file:font-medium file:text-fg" />
      {prog !== null && <div className="mt-4"><Meter value={prog} /><p className="num mt-1.5 text-xs text-muted">Uploading… {prog}%</p></div>}
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" disabled={prog !== null} onClick={close}>Cancel</Button><Button disabled={prog !== null} onClick={upload}><Upload />Upload</Button></div></DialogContent></Dialog>
    <Dialog open={mode === "url"} onOpenChange={(o) => !o && close()}><DialogContent title="Download ISO from URL" description="Private and internal addresses are blocked." className="max-w-xl">{form}
      <Field label="URL" className="mt-4"><Input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://releases.ubuntu.com/…/ubuntu.iso" className="font-mono text-xs" /></Field>
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={close}>Cancel</Button><Button loading={download.isPending} disabled={!f.name || !f.url} onClick={() => download.mutate()}><Download />Start download</Button></div></DialogContent></Dialog>
  </>);
}
