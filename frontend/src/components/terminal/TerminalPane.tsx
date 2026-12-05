import { Clipboard, ClipboardCopy, Maximize2, Minimize2, Plus, RotateCw, TerminalSquare, TriangleAlert, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { TerminalSession } from "@/services/terminal";
import type { SocketStatus } from "@/services/websocket";
import { cn } from "@/utils/cn";

interface Rec { key: number; label: string; session: TerminalSession; status: SocketStatus; reason: string }
const registry = new Map<number, Rec[]>();  // survives tab switches inside the machine page
let counter = 0;

export function disposeTerminals(machineId: number) { registry.get(machineId)?.forEach((r) => r.session.dispose()); registry.delete(machineId); }

export default function TerminalPane({ machineId, running, onNeedStart }: { machineId: number; running: boolean; onNeedStart?: () => void }) {
  const [, force] = useState(0);
  const [active, setActive] = useState<number>(() => registry.get(machineId)?.[0]?.key ?? 0);
  const [full, setFull] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const recs = registry.get(machineId) ?? [];
  const current = recs.find((r) => r.key === active);

  const add = useCallback(() => {
    const key = ++counter;
    const list = registry.get(machineId) ?? [];
    const rec: Rec = { key, label: `Shell ${list.length + 1}`, status: "connecting", reason: "", session: null as unknown as TerminalSession };
    rec.session = new TerminalSession(machineId, (status, reason) => { rec.status = status; rec.reason = reason; force((n) => n + 1); });
    registry.set(machineId, [...list, rec]);
    setActive(key);
    rec.session.connect();
    force((n) => n + 1);
  }, [machineId]);

  useEffect(() => { if (running && !(registry.get(machineId)?.length)) add(); }, [running, machineId, add]);
  useEffect(() => {
    const c = registry.get(machineId)?.find((r) => r.key === active);
    if (c && host.current) { host.current.replaceChildren(); c.session.attach(host.current); }
  }, [active, machineId, recs.length, full]);
  useEffect(() => { if (!active && recs[0]) setActive(recs[0].key); }, [recs, active]);

  function close(key: number) {
    const list = registry.get(machineId) ?? [];
    list.find((r) => r.key === key)?.session.dispose();
    const next = list.filter((r) => r.key !== key);
    registry.set(machineId, next);
    if (active === key) setActive(next[0]?.key ?? 0);
    force((n) => n + 1);
  }

  if (!running && recs.length === 0)
    return <EmptyState icon={TerminalSquare} title="The machine is not running" body="Start it to open an interactive shell." action={onNeedStart && <Button onClick={onNeedStart}>Start machine</Button>} />;

  const st = current?.status ?? "idle";
  const tone = st === "open" ? "bg-success" : st === "connecting" ? "bg-warning animate-pulse2" : "bg-danger";
  return (
    <div className={cn("flex flex-col overflow-hidden rounded-xl border border-line bg-[#0A0F1C] shadow-card", full && "fixed inset-3 z-50 shadow-pop")}>
      <div className="flex items-center gap-1 border-b border-white/[0.06] bg-[#0D1322] px-2 py-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {recs.map((r) => (
            <button key={r.key} onClick={() => setActive(r.key)} className={cn("group flex items-center gap-2 rounded-md px-3 py-1.5 text-[13px] transition-colors", r.key === active ? "bg-white/[0.07] text-white" : "text-slate-400 hover:text-white")}>
              <span className={cn("size-1.5 rounded-full", r.status === "open" ? "bg-success" : r.status === "connecting" ? "bg-warning" : "bg-danger")} />{r.label}
              <X className="size-3.5 opacity-0 hover:text-danger group-hover:opacity-70" onClick={(e) => { e.stopPropagation(); close(r.key); }} aria-label="Close terminal" />
            </button>
          ))}
          <Button variant="ghost" size="sm" className="text-slate-400" onClick={add} disabled={!running} aria-label="New terminal"><Plus /></Button>
        </div>
        <div className="mr-2 hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span className={cn("size-2 rounded-full", tone)} />{st === "open" ? "Connected" : st === "connecting" ? "Connecting…" : "Disconnected"}</div>
        <Button variant="ghost" size="icon" className="size-8 text-slate-400" title="Copy selection" onClick={() => current?.session.copy()}><ClipboardCopy /></Button>
        <Button variant="ghost" size="icon" className="size-8 text-slate-400" title="Paste" onClick={() => current?.session.paste()}><Clipboard /></Button>
        <Button variant="ghost" size="icon" className="size-8 text-slate-400" title="Reconnect (opens a new shell)" onClick={() => current?.session.reconnect()}><RotateCw /></Button>
        <Button variant="ghost" size="icon" className="size-8 text-slate-400" title="Fullscreen" onClick={() => setFull((f) => !f)}>{full ? <Minimize2 /> : <Maximize2 />}</Button>
      </div>
      <div className="relative">
        <div ref={host} className={cn("w-full", full ? "h-[calc(100vh-4.5rem)]" : "h-[480px]")} />
        {current && (st === "error" || (st === "closed" && current.reason)) && current.reason && (
          <div className="absolute inset-x-4 top-4 flex gap-3 rounded-lg border border-warning/30 bg-[#1A1508]/95 p-3.5 text-sm text-amber-200 backdrop-blur">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" /><div><p className="font-medium">Terminal unavailable</p><p className="mt-0.5 text-[13px] text-amber-200/80">{current.reason}</p></div>
          </div>
        )}
      </div>
    </div>
  );
}
