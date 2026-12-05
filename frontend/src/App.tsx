import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import AuthLayout from "@/layouts/AuthLayout";
import DashboardLayout from "@/layouts/DashboardLayout";
import ActivityLogs from "@/pages/ActivityLogs";
import Allocations from "@/pages/Allocations";
import Backups from "@/pages/Backups";
import CreateMachine from "@/pages/CreateMachine";
import Dashboard from "@/pages/Dashboard";
import ImagesTemplates from "@/pages/ImagesTemplates";
import ISOManager from "@/pages/ISOManager";
import Login from "@/pages/Login";
import MachineDetails from "@/pages/MachineDetails";
import Nodes from "@/pages/Nodes";
import Settings from "@/pages/Settings";
import Users from "@/pages/Users";
import VDS from "@/pages/VDS";
import VPS from "@/pages/VPS";
import { api } from "@/services/api";
import { useAuth } from "@/store/auth";
import type { User } from "@/types";

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 2000, refetchOnWindowFocus: false, retry: 1 } } });

function Guard({ admin, children }: { admin?: boolean; children: React.ReactNode }) {
  const { token, user, setUser } = useAuth();
  useEffect(() => { if (token && !user) api.get<User>("/auth/me").then(setUser).catch(() => {}); }, [token, user, setUser]);
  useEffect(() => { if (!token) return; const t = setInterval(() => api.post<{ access_token: string }>("/auth/refresh").then((r) => useAuth.getState().setToken(r.access_token)).catch(() => {}), 10 * 60_000); return () => clearInterval(t); }, [token]);
  if (!token) return <Navigate to="/login" replace />;
  if (!user) return <div className="grid min-h-screen place-items-center text-sm text-muted">Loading…</div>;
  if (admin && user.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route element={<AuthLayout />}><Route path="/login" element={<Login />} /></Route>
          <Route element={<Guard><DashboardLayout /></Guard>}>
            <Route index element={<Dashboard />} /><Route path="vps" element={<VPS />} /><Route path="vds" element={<VDS />} />
            <Route path="machines/:id" element={<MachineDetails />} /><Route path="create" element={<CreateMachine />} />
            <Route path="images" element={<ImagesTemplates />} /><Route path="backups" element={<Backups />} /><Route path="activity" element={<ActivityLogs />} />
            <Route path="iso" element={<Guard admin><ISOManager /></Guard>} /><Route path="nodes" element={<Guard admin><Nodes /></Guard>} />
            <Route path="allocations" element={<Guard admin><Allocations /></Guard>} /><Route path="users" element={<Guard admin><Users /></Guard>} />
            <Route path="settings" element={<Guard admin><Settings /></Guard>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </QueryClientProvider>
  );
}
