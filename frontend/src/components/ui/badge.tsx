import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const v = cva("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium", {
  variants: { tone: {
    neutral: "border-line bg-elevated text-muted", primary: "border-primary/30 bg-primary/12 text-primary dark:text-indigo-300",
    success: "border-success/30 bg-success/10 text-success", danger: "border-danger/30 bg-danger/10 text-danger",
    warning: "border-warning/30 bg-warning/10 text-warning" } },
  defaultVariants: { tone: "neutral" },
});
export const Badge = ({ tone, className, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof v>) => <span className={cn(v({ tone }), className)} {...p} />;

const STATUS: Record<string, { tone: "success" | "neutral" | "primary" | "danger" | "warning"; label: string; live?: boolean }> = {
  running: { tone: "success", label: "Running", live: true }, stopped: { tone: "neutral", label: "Stopped" },
  provisioning: { tone: "primary", label: "Provisioning", live: true }, restoring: { tone: "warning", label: "Restoring", live: true },
  failed: { tone: "danger", label: "Failed" }, paused: { tone: "warning", label: "Paused" }, missing: { tone: "danger", label: "Missing" },
  stopping: { tone: "warning", label: "Stopping", live: true }, restarting: { tone: "warning", label: "Restarting", live: true },
  online: { tone: "success", label: "Online", live: true }, offline: { tone: "danger", label: "Offline" },
  ready: { tone: "success", label: "Ready" }, downloading: { tone: "primary", label: "Downloading", live: true },
  verifying: { tone: "primary", label: "Verifying", live: true }, uploading: { tone: "primary", label: "Uploading", live: true },
  pending: { tone: "neutral", label: "Pending" }, dead: { tone: "danger", label: "Disconnected" },
  installed: { tone: "neutral", label: "Installed" }, installing: { tone: "primary", label: "Installing", live: true },
  starting: { tone: "primary", label: "Starting", live: true }, not_installed: { tone: "neutral", label: "Not installed" },
};
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? { tone: "neutral" as const, label: status };
  const dot = { success: "bg-success", neutral: "bg-muted/60", primary: "bg-primary", danger: "bg-danger", warning: "bg-warning" }[s.tone];
  return (
    <Badge tone={s.tone} className={className}>
      <span className={cn("size-1.5 rounded-full", dot, s.live && "animate-pulse2")} />
      {s.label}
    </Badge>
  );
}
