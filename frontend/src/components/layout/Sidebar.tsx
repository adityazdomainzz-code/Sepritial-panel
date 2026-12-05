import { Archive, Container, Disc3, Layers, LayoutDashboard, Network, Plug, ScrollText, Server, Settings2, Users, Waypoints, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/store/auth";
import { cn } from "@/utils/cn";
import { Logo } from "./Logo";

interface NavItem { to: string; label: string; icon: React.ElementType; end?: boolean; admin?: boolean }
const groups: { label: string; admin?: boolean; items: NavItem[] }[] = [
  { label: "Compute", items: [
    { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/vps", label: "VPS", icon: Container },
    { to: "/vds", label: "VDS", icon: Server },
  ] },
  { label: "Library", items: [
    { to: "/iso", label: "ISO Manager", icon: Disc3, admin: true },
    { to: "/images", label: "Images & Templates", icon: Layers },
    { to: "/backups", label: "Backups", icon: Archive },
  ] },
  { label: "Infrastructure", admin: true, items: [
    { to: "/allocations", label: "Allocations", icon: Plug },
    { to: "/nodes", label: "Nodes", icon: Waypoints },
  ] },
  { label: "Administration", items: [
    { to: "/users", label: "Users", icon: Users, admin: true },
    { to: "/activity", label: "Activity Logs", icon: ScrollText },
    { to: "/settings", label: "Settings", icon: Settings2, admin: true },
  ] },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const isAdmin = useAuth((s) => s.user?.role === "admin");
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={onClose} />}
      <aside className={cn("fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-sidebar transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-2.5">
            <Logo />
            <div className="leading-none"><div className="text-[15px] font-semibold tracking-tight">Sepritial</div><div className="mt-0.5 text-[11px] text-muted">Virtualization panel</div></div>
          </div>
          <button className="rounded-md p-1 text-muted hover:bg-elevated lg:hidden" onClick={onClose} aria-label="Close menu"><X className="size-4" /></button>
        </div>
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3">
          {groups.filter((g) => isAdmin || !g.admin).map((g) => {
            const items = g.items.filter((i) => isAdmin || !i.admin);
            if (!items.length) return null;
            return (
              <div key={g.label}>
                <div className="px-3 pb-1.5 text-xs font-medium text-muted/80">{g.label}</div>
                <div className="space-y-0.5">
                  {items.map(({ to, label, icon: Icon, end }) => (
                    <NavLink key={to} to={to} end={end} onClick={onClose}
                      className={({ isActive }) => cn("group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-elevated/70 hover:text-fg",
                        isActive && "bg-primary/10 text-fg before:absolute before:-left-3 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r before:bg-primary")}>
                      {({ isActive }) => (<><Icon className={cn("size-[18px]", isActive ? "text-primary dark:text-indigo-300" : "")} />{label}</>)}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="border-t border-line p-4 text-xs text-muted"><Network className="mr-1.5 inline size-3.5" />SSHX is the only tunnel provider</div>
      </aside>
    </>
  );
}
