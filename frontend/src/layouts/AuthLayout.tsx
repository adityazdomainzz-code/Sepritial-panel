import { Container, Server, Terminal } from "lucide-react";
import { Outlet } from "react-router-dom";
import { Logo } from "@/components/layout/Logo";

const points = [
  { icon: Container, title: "Containers on Docker or Podman", body: "Limits, ports, images and snapshots per VPS." },
  { icon: Server, title: "Full VMs on QEMU or KVM", body: "ISO installs, snapshots and backups through libvirt." },
  { icon: Terminal, title: "Browser terminal and SSHX", body: "A real shell in the page, no VNC, no extra tunnels." },
];

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden border-r border-line bg-sidebar p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-[0.55]" style={{ backgroundImage: "radial-gradient(rgb(var(--line)) 1px, transparent 1px)", backgroundSize: "22px 22px", maskImage: "radial-gradient(70% 60% at 30% 40%, #000, transparent)" }} />
        <div className="pointer-events-none absolute -left-24 -top-24 size-[420px] rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3"><Logo size={34} /><span className="text-lg font-semibold tracking-tight">Sepritial Panel</span></div>
        <div className="relative max-w-md">
          <h2 className="text-[34px] font-semibold leading-[1.15] tracking-tight">Run your whole fleet from one calm place.</h2>
          <div className="mt-10 space-y-6">
            {points.map(({ icon: I, title, body }) => (
              <div key={title} className="flex gap-4">
                <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-card text-primary dark:text-indigo-300"><I className="size-5" /></div>
                <div><p className="font-medium">{title}</p><p className="mt-0.5 text-sm text-muted">{body}</p></div>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-muted">Every number in this panel comes from your nodes and database.</p>
      </div>
      <div className="flex items-center justify-center p-6"><div className="w-full max-w-sm animate-fade-in"><Outlet /></div></div>
    </div>
  );
}
