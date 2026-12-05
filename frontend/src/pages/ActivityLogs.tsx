import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { EmptyState, Table, Td, Th } from "@/components/ui/misc";
import { api } from "@/services/api";
import { useAuth } from "@/store/auth";
import type { ActivityItem } from "@/types";
import { actionLabel } from "@/utils/actions";
import { date } from "@/utils/format";

const PAGE = 50;
export default function ActivityLogs() {
  const admin = useAuth((s) => s.user?.role === "admin");
  const [off, setOff] = useState(0); const [kind, setKind] = useState("");
  const { data } = useQuery({ queryKey: ["activity", off, kind], queryFn: () => api.get<{ total: number; items: ActivityItem[] }>(`/activity?limit=${PAGE}&offset=${off}${kind ? `&action=${kind}` : ""}`), refetchInterval: 10000 });
  return (<><PageHeader title="Activity Logs" description="Audit trail of sensitive actions. Secrets such as SSHX links and passwords are never recorded." actions={
    <Select className="w-44" value={kind} onChange={(e) => { setKind(e.target.value); setOff(0); }}><option value="">All actions</option>{["auth", "machine", "sshx", "backup", "snapshot", "iso", "node", "user", "settings"].map((k) => <option key={k} value={k}>{k}</option>)}</Select>} />
    <Card>{!data?.items.length ? <EmptyState icon={ScrollText} title="No activity" /> : <>
      <Table><thead><tr className="border-b border-line"><Th>Time</Th><Th>User</Th><Th>Action</Th><Th>Machine</Th>{admin && <Th>IP</Th>}</tr></thead><tbody>
        {data.items.map((a) => <tr key={a.id} className="border-b border-line/60 last:border-0"><Td className="whitespace-nowrap text-muted">{date(a.at)}</Td><Td>{a.user ?? <span className="text-muted">anonymous</span>}</Td>
          <Td><span className={a.action.includes("failed") ? "text-danger" : ""}>{actionLabel(a.action)}</span>{a.detail?.name && <span className="ml-2 text-muted">{String(a.detail.name)}</span>}</Td>
          <Td>{a.machine_id ? <Link to={`/machines/${a.machine_id}`} className="text-primary hover:underline dark:text-indigo-300">#{a.machine_id}</Link> : "—"}</Td>{admin && <Td className="font-mono text-xs text-muted">{a.ip ?? "—"}</Td>}</tr>)}</tbody></Table>
      <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-muted"><span>{off + 1}–{Math.min(off + PAGE, data.total)} of {data.total}</span>
        <div className="flex gap-2"><Button variant="secondary" size="sm" disabled={off === 0} onClick={() => setOff(Math.max(0, off - PAGE))}>Previous</Button><Button variant="secondary" size="sm" disabled={off + PAGE >= data.total} onClick={() => setOff(off + PAGE)}>Next</Button></div></div></>}</Card></>);
}
