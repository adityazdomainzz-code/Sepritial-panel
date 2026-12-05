import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Play, RotateCw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/services/api";
import { notify } from "@/store/ui";
import type { Machine } from "@/types";

export function PowerButtons({ m, size = "default", compact }: { m: Machine; size?: "default" | "sm"; compact?: boolean }) {
  const qc = useQueryClient();
  const act = useMutation({
    mutationFn: (a: string) => api.post<Machine>(`/machines/${m.id}/power/${a}`),
    onSuccess: (r, a) => { qc.invalidateQueries({ queryKey: ["machine", m.id] }); qc.invalidateQueries({ queryKey: ["machines"] }); notify.ok(`${m.name}: ${a} done`); },
    onError: notify.err,
  });
  const busy = ["provisioning", "restoring"].includes(m.status) || act.isPending;
  const running = m.status === "running";
  return (
    <div className="flex items-center gap-1.5">
      {!running ? (
        <Button variant="success" size={size} disabled={busy || m.status === "failed"} loading={act.isPending && act.variables === "start"} onClick={(e) => { e.stopPropagation(); act.mutate("start"); }}><Play />{!compact && "Start"}</Button>
      ) : (
        <Button variant="secondary" size={size} disabled={busy} loading={act.isPending && act.variables === "stop"} onClick={(e) => { e.stopPropagation(); act.mutate("stop"); }}><Square />{!compact && "Stop"}</Button>
      )}
      {!compact && <Button variant="secondary" size={size} disabled={busy || !running} loading={act.isPending && act.variables === "restart"} onClick={() => act.mutate("restart")}><RotateCw />Restart</Button>}
    </div>
  );
}
