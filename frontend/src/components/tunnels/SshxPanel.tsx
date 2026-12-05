import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, ExternalLink, Play, PlugZap, RotateCw, Square, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/misc";
import { api } from "@/services/api";
import { notify } from "@/store/ui";
import type { Machine, Tunnel } from "@/types";

export default function SshxPanel({ m }: { m: Machine }) {
  const qc = useQueryClient();
  const running = m.status === "running";
  const { data: t } = useQuery({ queryKey: ["sshx", m.id], queryFn: () => api.get<Tunnel>(`/machines/${m.id}/sshx`), refetchInterval: 5000 });
  const act = useMutation({
    mutationFn: (a: string) => api.post<Tunnel>(`/machines/${m.id}/sshx/${a}`),
    onSuccess: (r) => { qc.setQueryData(["sshx", m.id], r); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
    onError: notify.err,
  });
  const s = t?.status ?? "not_installed";
  const busy = act.isPending;
  const live = s === "running";
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <CardHeader>
          <div><CardTitle>SSHX session</CardTitle><CardDescription>Collaborative terminal link, started inside this machine.</CardDescription></div>
          <StatusBadge status={s} />
        </CardHeader>
        <CardContent className="space-y-4">
          {live && t?.session_url ? (
            <div className="rounded-lg border border-success/25 bg-success/[0.06] p-4">
              <div className="text-xs font-medium text-success">Session URL</div>
              <div className="mt-2 break-all rounded-md bg-bg/70 px-3 py-2.5 font-mono text-[13px]">{t.session_url}</div>
              <p className="mt-2 text-xs text-muted">Anyone with this link can use the shell. Treat it like a password.</p>
              <div className="mt-3 flex gap-2"><CopyButton value={t.session_url} label="Copy URL" /><Button asChild variant="secondary" size="sm"><a href={t.session_url} target="_blank" rel="noreferrer noopener"><ExternalLink />Open</a></Button></div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-line p-5 text-sm text-muted">{!running ? "Start the machine to use SSHX." : s === "starting" || s === "installing" ? "Working… a session URL appears here only once SSHX has actually produced one." : "No active session. Start one to get a shareable link."}</div>
          )}
          {t?.error && <div className="flex gap-2.5 rounded-lg border border-danger/30 bg-danger/[0.07] p-3 text-[13px] text-danger"><TriangleAlert className="mt-0.5 size-4 shrink-0" /><span className="break-words">{t.error}</span></div>}
          <div className="flex flex-wrap gap-2">
            {s === "not_installed" && <Button variant="secondary" disabled={!running} loading={busy && act.variables === "install"} onClick={() => act.mutate("install")}><Download />Install SSHX</Button>}
            {!live && <Button disabled={!running} loading={busy && act.variables === "start"} onClick={() => act.mutate("start")}><Play />Start session</Button>}
            {live && <>
              <Button variant="secondary" loading={busy && act.variables === "restart"} onClick={() => act.mutate("restart")}><RotateCw />Restart</Button>
              <Button variant="danger" loading={busy && act.variables === "stop"} onClick={() => act.mutate("stop")}><Square />Stop</Button>
            </>}
            {(s === "dead" || s === "failed") && <Button variant="secondary" disabled={!running} loading={busy && act.variables === "restart"} onClick={() => act.mutate("restart")}><PlugZap />Reconnect</Button>}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>How it works</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-muted">
          <p>SSHX is installed inside <span className="text-fg">this machine</span> with the official installer, never on the panel host.</p>
          <p>The panel detects the binary, starts it, and shows a link only after SSHX returns one. If the process dies, the status changes to disconnected.</p>
          {t?.binary_path && <p>Binary: <code className="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs text-fg">{t.binary_path}</code></p>}
          {m.product === "vds" && <p>VMs need <code className="font-mono text-xs text-fg">qemu-guest-agent</code> running in the guest.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
