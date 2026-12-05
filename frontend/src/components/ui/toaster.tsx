import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useUi } from "@/store/ui";

export function Toaster() {
  const { toasts, dismiss } = useUi();
  const icon = { success: <CheckCircle2 className="size-4 text-success" />, error: <AlertCircle className="size-4 text-danger" />, info: <Info className="size-4 text-primary" /> };
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-card p-3.5 shadow-pop animate-fade-in">
          <span className="mt-0.5">{icon[t.kind]}</span>
          <div className="min-w-0 flex-1"><p className="text-sm font-medium">{t.title}</p>{t.body && <p className="mt-0.5 break-words text-[13px] text-muted">{t.body}</p>}</div>
          <button onClick={() => dismiss(t.id)} className="text-muted hover:text-fg" aria-label="Dismiss"><X className="size-4" /></button>
        </div>
      ))}
    </div>
  );
}
