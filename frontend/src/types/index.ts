export type Role = "admin" | "user";
export interface User { id: number; email: string; role: Role }
export type Engine = "docker" | "podman" | "qemu" | "kvm";
export type Product = "vps" | "vds";
export interface Machine {
  id: number; name: string; product: Product; engine: Engine; status: string; status_detail: string | null;
  node_id: number; owner_id: number; cpu_cores: number; ram_mb: number; disk_gb: number; arch: string;
  image: string | null; iso_id: number | null; hostname: string | null; ip_address: string | null;
  config: Record<string, any>; created_at: string; initial_password?: string | null;
}
export interface Capabilities {
  docker: boolean; podman: boolean; qemu: boolean; kvm: boolean; libvirt: boolean; arch: string; qemu_arches: string[];
  hw_virt: boolean; kvm_device: boolean; versions: Record<string, string | null>; errors: Record<string, string>;
}
export interface NodeMetrics {
  cpu: { model: string; cores: number; usage_percent: number; load: number[] };
  memory: { total: number; used: number; available: number };
  disks: Record<string, { path: string; total?: number; used?: number; free?: number; error?: string }>;
  network: Record<string, { rx_bytes: number; tx_bytes: number }>;
  uptime_seconds: number; arch: string; hostname: string; os: string;
}
export interface NodeInfo {
  id: number; name: string; status: string; is_local: boolean; capabilities: Partial<Capabilities>;
  agent_url?: string; status_detail?: string | null; metrics?: Partial<NodeMetrics>; last_seen?: string | null;
  allocation?: { cpu: number; ram_mb: number; disk_gb: number; machines: number; running: number };
}
export interface Stats {
  cpu_percent: number | null; mem_used_bytes: number; mem_limit_bytes: number; net_rx_bytes: number; net_tx_bytes: number;
  pids: number | null; uptime_seconds: number | null; cpu_limit_cores: number; disk_limit_gb: number;
}
export interface Tunnel { status: string; binary_path: string | null; session_url: string | null; error: string | null; started_at: string | null }
export interface Iso {
  id: number; name: string; node_id: number; arch: string; os_family: string; size_bytes: number; downloaded_bytes: number;
  status: string; source_url: string | null; expected_sha256: string | null; actual_sha256: string | null;
  checksum_verified: boolean; error: string | null; created_at: string;
}
export interface BackupItem {
  id: number; machine_id: number; machine_name: string; kind: "backup" | "snapshot"; name: string; size_bytes: number;
  status: string; sha256: string | null; error: string | null; created_at: string;
}
export interface Template {
  id: number; name: string; family: string; image: string; description: string | null; default_cpu: number;
  default_ram_mb: number; default_disk_gb: number; default_env: Record<string, string>; is_active: boolean;
}
export interface Allocation { id: number; node_id: number; ip: string; port: number; machine_id: number | null; container_port: number | null }
export interface Dashboard {
  total_vps: number; total_vds: number; running: number; stopped: number; failed: number; allocated_ram_mb: number;
  allocated_cpu: number; active_sshx: number; storage: { allocated_gb: number; used_bytes: number | null; total_bytes: number | null };
  nodes: { id: number; name: string; status: string; cpu_percent: number | null; mem_used: number | null; mem_total: number | null }[];
  recent_activity: { action: string; machine_id: number | null; at: string }[];
}
export interface ActivityItem { id: number; user: string | null; machine_id: number | null; action: string; detail: Record<string, any>; ip: string | null; at: string }
