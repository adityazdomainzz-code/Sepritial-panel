import { LogOut, Menu, Moon, Plus, Sun } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/store/auth";
import { useUi } from "@/store/ui";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useUi();
  const { pathname } = useLocation();
  const hasOwnCta = ["/", "/vps", "/vds", "/create"].includes(pathname);
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur-md sm:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu /></Button>
      <div className="flex-1" />
      {!hasOwnCta && <Button asChild size="sm"><Link to="/create"><Plus />New machine</Link></Button>}
      <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">{theme === "dark" ? <Sun /> : <Moon />}</Button>
      <div className="mx-1 h-6 w-px bg-line" />
      <div className="hidden text-right leading-tight sm:block">
        <div className="text-[13px] font-medium">{user?.email}</div>
        <div className="text-[11px] capitalize text-muted">{user?.role}</div>
      </div>
      <Button variant="ghost" size="icon" onClick={logout} aria-label="Sign out"><LogOut /></Button>
    </header>
  );
}
