import { Box, Container, Cpu, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Engine } from "@/types";

const E: Record<Engine, { label: string; icon: React.ElementType }> = {
  docker: { label: "Docker", icon: Container }, podman: { label: "Podman", icon: Box }, qemu: { label: "QEMU", icon: Cpu }, kvm: { label: "KVM", icon: Server },
};
export const EngineBadge = ({ engine }: { engine: Engine }) => { const { label, icon: I } = E[engine]; return <Badge><I className="size-3.5" />{label}</Badge>; };
export const engineIcon = (e: Engine) => E[e].icon;
export const specLine = (m: { cpu_cores: number; ram_mb: number; disk_gb: number }) =>
  `${m.cpu_cores} vCPU · ${m.ram_mb >= 1024 ? `${+(m.ram_mb / 1024).toFixed(1)} GB` : `${m.ram_mb} MB`} · ${m.disk_gb} GB`;
