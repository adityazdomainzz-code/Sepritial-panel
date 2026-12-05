import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plug, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState, Table, Td, Th } from "@/components/ui/misc";
import { api } from "@/services/api";
import { notify } from "@/store/ui";
import type { Allocation, NodeInfo } from "@/types";

export default function Allocations() {
  const qc = useQueryClient();
  const { data: nodes } = useQuery({ queryKey: ["nodes"], queryFn: () => api.get<NodeInfo[]>("/nodes") });
  const [node, setNode] = useState(0); const [r, setR] = useState({ ip: "0.0.0.0", start_port: 25000, end_port: 25019 });
  const nid = node || nodes?.[0]?.id || 0;
  const { data } = useQuery({ queryKey: ["allocs", nid], queryFn: () => api.get<Allocation[]>(`/allocations?node_id=${nid}`), enabled: nid > 0 });
  const add = useMutation({ mutationFn: () => api.post<{ created: number }>("/allocations/range", { node_id: nid, ...r }), onSuccess: (x) => { notify.ok(`${x.created} ports added`); qc.invalidateQueries({ queryKey: ["allocs"] }); }, onError: notify.err });
  const del = useMutation({ mutationFn: (id: number) => api.del(`/allocations/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["allocs"] }), onError: notify.err });
  const used = data?.filter((a) => a.machine_id).length ?? 0;
  return (<><PageHeader title="Allocations" description="Host ports that can be mapped into containers." />
    <Card className="mb-4"><CardContent className="flex flex-wrap items-end gap-3 pt-5">
      <Field label="Node" className="w-48"><Select value={nid} onChange={(e) => setNode(+e.target.value)}>{nodes?.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</Select></Field>
      <Field label="Bind IP" className="w-40"><Input value={r.ip} onChange={(e) => setR({ ...r, ip: e.target.value })} className="font-mono" /></Field>
      <Field label="From port" className="w-32"><Input type="number" value={r.start_port} onChange={(e) => setR({ ...r, start_port: +e.target.value })} /></Field>
      <Field label="To port" className="w-32"><Input type="number" value={r.end_port} onChange={(e) => setR({ ...r, end_port: +e.target.value })} /></Field>
      <Button loading={add.isPending} onClick={() => add.mutate()}>Add range</Button></CardContent></Card>
    <Card>{!data?.length ? <EmptyState icon={Plug} title="No ports allocated" body="Add a range so users can publish container ports." /> : <>
      <div className="border-b border-line px-5 py-3 text-sm text-muted">{data.length} ports · {used} in use · {data.length - used} free</div>
      <Table><thead><tr className="border-b border-line"><Th>Address</Th><Th>Status</Th><Th>Machine</Th><Th className="text-right" /></tr></thead><tbody>
        {data.map((a) => <tr key={a.id} className="border-b border-line/60 last:border-0"><Td className="font-mono">{a.ip}:{a.port}</Td><Td>{a.machine_id ? <Badge tone="primary">In use → {a.container_port}</Badge> : <Badge>Free</Badge>}</Td>
          <Td>{a.machine_id ? <Link to={`/machines/${a.machine_id}`} className="text-primary hover:underline dark:text-indigo-300">#{a.machine_id}</Link> : "—"}</Td>
          <Td className="text-right"><Button variant="ghost" size="icon" className="size-8 hover:text-danger" disabled={!!a.machine_id} onClick={() => del.mutate(a.id)} aria-label="Delete"><Trash2 /></Button></Td></tr>)}</tbody></Table></>}</Card></>);
}
