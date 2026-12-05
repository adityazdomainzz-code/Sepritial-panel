import { Check, Copy, Loader2 } from "lucide-react";
import * as React from "react";
import { notify } from "@/store/ui";
import { cn } from "@/utils/cn";
import { Button } from "./button";

export const Spinner = ({ className }: { className?: string }) => <Loader2 className={cn("size-4 animate-spin text-muted", className)} />;
export const Skeleton = ({ className }: { className?: string }) => <div className={cn("animate-pulse2 rounded-md bg-elevated", className)} />;

export function Meter({ value, max = 100, tone, className }: { value: number; max?: number; tone?: "primary" | "success" | "warning" | "danger"; className?: string }) {
  const p = Math.min(100, Math.max(0, max ? (value / max) * 100 : 0));
  const t = tone ?? (p > 90 ? "danger" : p > 75 ? "warning" : "primary");
  const c = { primary: "bg-primary", success: "bg-success", warning: "bg-warning", danger: "bg-danger" }[t];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-elevated", className)} role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", c)} style={{ width: `${p}%` }} />
    </div>
  );
}

export function CopyButton({ value, label = "Copy", className }: { value: string; label?: string; className?: string }) {
  const [done, setDone] = React.useState(false);
  return (
    <Button variant="secondary" size="sm" className={className} onClick={async () => {
      try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { notify.err(new Error("Clipboard is not available in this context")); }
    }}>
      {done ? <Check className="text-success" /> : <Copy />}{done ? "Copied" : label}
    </Button>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: React.ElementType; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-xl border border-line bg-elevated text-muted"><Icon className="size-5" /></div>
      <p className="font-medium">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const Th = ({ className, ...p }: React.ThHTMLAttributes<HTMLTableCellElement>) => <th className={cn("px-4 py-2.5 text-left text-xs font-medium text-muted", className)} {...p} />;
export const Td = ({ className, ...p }: React.TdHTMLAttributes<HTMLTableCellElement>) => <td className={cn("px-4 py-3 text-sm", className)} {...p} />;
export const Table = ({ className, ...p }: React.TableHTMLAttributes<HTMLTableElement>) => (
  <div className="overflow-x-auto"><table className={cn("w-full border-collapse", className)} {...p} /></div>
);
