import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Camera, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, Skeleton, Table, Td, Th } from "@/components/ui/misc";
import { api } from "@/services/api";
import { notify } from "@/store/ui";
import type { BackupItem } from "@/types";
import { bytes, relTime } from "@/utils/format";

export default function BackupTable({ machineId, showMachine }: { machineId?: number; showMachine?: boolean }) {
  const qc = useQueryClient();
  const key = ["backups", machineId ?? "all"];
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => api.get<BackupItem[]>(`/backups${machineId ? `?machine_id=${machineId}` : ""}`), refetchInterval: (q) => (q.state.data?.some((b) => b.status === "running") ? 1500 : 6000) });
  const [confirm, setConfirm] = useState<{ b: BackupItem; kind: "restore" | "delete" } | null>(null);
  const run = useMutation({
    mutationFn: ({ b, kind }: { b: BackupItem; kind: "restore" | "delete" }) => (kind === "restore" ? api.post(`/backups/${b.id}/restore`) : api.del(`/backups/${b.id}`)),
    onSuccess: (_r, v) => { notify.ok(v.kind === "restore" ? "Restore started" : "Deleted"); qc.invalidateQueries({ queryKey: ["backups"] }); qc.invalidateQueries({ queryKey: ["machine"] }); setConfirm(null); },
    onError: (e) => { notify.err(e); setConfirm(null); },
  });
  if (isLoading) return <div className="space-y-2 p-4"><Skeleton className="h-10" /><Skeleton className="h-10" /></div>;
  if (!data?.length) return <EmptyState icon={Archive} title="No backups or snapshots" body="Create one to be able to roll this machine back." />;
  return (
    <>
      <Table>
        <thead><tr className="border-b border-line"><Th>Name</Th>{showMachine && <Th>Machine</Th>}<Th>Type</Th><Th>Status</Th><Th>Size</Th><Th>Created</Th><Th className="text-right">Actions</Th></tr></thead>
        <tbody>
          {data.map((b) => (
            <tr key={b.id} className="border-b border-line/60 last:border-0">
              <Td><div className="font-medium">{b.name}</div>{b.error && <div className="mt-0.5 max-w-xs text-xs text-danger">{b.error}</div>}</Td>
              {showMachine && <Td><Link to={`/machines/${b.machine_id}`} className="text-primary hover:underline dark:text-indigo-300">{b.machine_name}</Link></Td>}
              <Td><span className="inline-flex items-center gap-1.5 text-muted">{b.kind === "snapshot" ? <Camera className="size-4" /> : <Archive className="size-4" />}{b.kind === "snapshot" ? "Snapshot" : "Backup"}</span></Td>
              <Td><StatusBadge status={b.status === "running" ? "pending" : b.status} /></Td>
              <Td className="num text-muted">{b.kind === "backup" ? bytes(b.size_bytes) : "—"}</Td>
              <Td className="text-muted">{relTime(b.created_at)}</Td>
              <Td><div className="flex justify-end gap-1.5">
                <Button variant="secondary" size="sm" disabled={b.status !== "ready"} onClick={() => setConfirm({ b, kind: "restore" })}><RotateCcw />Restore</Button>
                <Button variant="ghost" size="icon" className="size-8 hover:text-danger" disabled={b.status === "running"} onClick={() => setConfirm({ b, kind: "delete" })} aria-label="Delete"><Trash2 /></Button>
              </div></Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        {confirm && (
          <DialogContent title={confirm.kind === "restore" ? `Restore “${confirm.b.name}”?` : `Delete “${confirm.b.name}”?`}
            description={confirm.kind === "restore" ? "The machine returns to the state captured here. Changes made since then are lost." : "This permanently removes the data."}>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button>
              <Button variant={confirm.kind === "delete" ? "danger" : "default"} loading={run.isPending} onClick={() => run.mutate(confirm)}>{confirm.kind === "restore" ? "Restore" : "Delete"}</Button></div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
