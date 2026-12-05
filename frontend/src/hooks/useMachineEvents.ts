import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { api } from "@/services/api";
import { ManagedSocket, wsBase } from "@/services/websocket";

/** Live status pushes for one machine; React Query polling remains as the fallback. */
export function useMachineEvents(id: number | undefined, enabled = true) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!id || !enabled) return;
    const s = new ManagedSocket(
      async () => `${wsBase()}/machines/ws/${id}/events?ticket=${encodeURIComponent((await api.post<{ ticket: string }>(`/machines/${id}/events-ticket`)).ticket)}`,
      () => qc.invalidateQueries({ queryKey: ["machine", id] }),
      () => {},
    );
    s.open();
    return () => s.close();
  }, [id, enabled, qc]);
}
