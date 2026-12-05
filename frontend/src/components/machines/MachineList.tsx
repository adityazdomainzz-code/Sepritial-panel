import { useQuery } from "@tanstack/react-query";
import { Container, Plus, Search, Server } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, Skeleton, Table, Td, Th } from "@/components/ui/misc";
import { api } from "@/services/api";
import type { Machine, NodeInfo, Product } from "@/types";
import { relTime } from "@/utils/format";
import { EngineBadge, specLine } from "./bits";
import { PowerButtons } from "./PowerButtons";

const FILTERS = ["all", "running", "stopped", "failed"] as const;

export default function MachineList({ product }: { product: Product }) {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [f, setF] = useState<(typeof FILTERS)[number]>("all");
  const { data, isLoading } = useQuery({ queryKey: ["machines", product], queryFn: () => api.get<Machine[]>(`/${product}`), refetchInterval: 5000 });
  const { data: nodes } = useQuery({ queryKey: ["nodes"], queryFn: () => api.get<NodeInfo[]>("/nodes") });
  const nodeName = (id: number) => nodes?.find((n) => n.id === id)?.name ?? `#${id}`;
  const rows = useMemo(() => (data ?? []).filter((m) => (f === "all" || m.status === f) && (!q || `${m.name} ${m.ip_address ?? ""} ${m.image ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [data, q, f]);
  const label = product === "vps" ? "VPS" : "VDS";
  const Icon = product === "vps" ? Container : Server;
  return (
    <>
      <PageHeader title={label} description={product === "vps" ? "Containers running on Docker or Podman." : "Full virtual machines running on QEMU or KVM."}
        actions={<Button asChild><Link to={`/create?product=${product}`}><Plus />New {label}</Link></Button>} />
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-3">
          <div className="relative min-w-52 flex-1 sm:max-w-xs"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted" /><Input className="pl-9" placeholder={`Search ${label}…`} value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="flex gap-1 rounded-lg border border-line bg-bg/50 p-1">
            {FILTERS.map((x) => <button key={x} onClick={() => setF(x)} className={`rounded-md px-3 py-1 text-[13px] font-medium capitalize transition-colors ${f === x ? "bg-elevated text-fg" : "text-muted hover:text-fg"}`}>{x}</button>)}
          </div>
        </div>
        {isLoading ? <div className="space-y-2 p-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          : rows.length === 0 ? <EmptyState icon={Icon} title={data?.length ? "No matches" : `No ${label} yet`} body={data?.length ? "Try a different search or filter." : "Create your first machine to see it here."}
              action={!data?.length && <Button asChild><Link to={`/create?product=${product}`}><Plus />Create {label}</Link></Button>} />
          : (
            <Table>
              <thead><tr className="border-b border-line"><Th>Name</Th><Th>Status</Th><Th>Engine</Th><Th>Resources</Th><Th>Node</Th><Th>Created</Th><Th className="text-right">Power</Th></tr></thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id} onClick={() => nav(`/machines/${m.id}`)} className="cursor-pointer border-b border-line/60 transition-colors last:border-0 hover:bg-elevated/50">
                    <Td><div className="font-medium">{m.name}</div>{m.status === "failed" && m.status_detail ? <div className="max-w-[18rem] truncate text-xs text-danger" title={m.status_detail}>{m.status_detail}</div> : <div className="font-mono text-xs text-muted">{m.ip_address ?? m.image ?? "no address yet"}</div>}</Td>
                    <Td><StatusBadge status={m.status} /></Td>
                    <Td><EngineBadge engine={m.engine} /></Td>
                    <Td className="num text-muted">{specLine(m)}</Td>
                    <Td className="text-muted">{nodeName(m.node_id)}</Td>
                    <Td className="text-muted">{relTime(m.created_at)}</Td>
                    <Td className="text-right"><div className="flex justify-end"><PowerButtons m={m} size="sm" compact /></div></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
      </Card>
    </>
  );
}
