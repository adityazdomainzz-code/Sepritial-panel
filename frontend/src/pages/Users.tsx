import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Users as UsersIcon } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState, Table, Td, Th } from "@/components/ui/misc";
import { Switch } from "@/components/ui/switch";
import { api } from "@/services/api";
import { useAuth } from "@/store/auth";
import { notify } from "@/store/ui";
import { relTime } from "@/utils/format";

interface U { id: number; email: string; role: string; is_active: boolean; machines: number; created_at: string }
export default function Users() {
  const me = useAuth((s) => s.user);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["users"], queryFn: () => api.get<U[]>("/users") });
  const [open, setOpen] = useState(false); const [f, setF] = useState({ email: "", password: "", role: "user" });
  const inv = () => qc.invalidateQueries({ queryKey: ["users"] });
  const create = useMutation({ mutationFn: () => api.post("/users", f), onSuccess: () => { setOpen(false); setF({ email: "", password: "", role: "user" }); inv(); notify.ok("User created"); }, onError: notify.err });
  const patch = useMutation({ mutationFn: ({ id, ...b }: any) => api.patch(`/users/${id}`, b), onSuccess: inv, onError: notify.err });
  const del = useMutation({ mutationFn: (id: number) => api.del(`/users/${id}`), onSuccess: inv, onError: notify.err });
  return (<><PageHeader title="Users" description="Accounts and roles." actions={<Button onClick={() => setOpen(true)}><Plus />Add user</Button>} />
    <Card>{!data?.length ? <EmptyState icon={UsersIcon} title="No users" /> : <Table><thead><tr className="border-b border-line"><Th>Email</Th><Th>Role</Th><Th>Machines</Th><Th>Active</Th><Th>Joined</Th><Th className="text-right" /></tr></thead><tbody>
      {data.map((u) => <tr key={u.id} className="border-b border-line/60 last:border-0"><Td className="font-medium">{u.email}{u.id === me?.id && <Badge className="ml-2" tone="primary">You</Badge>}</Td>
        <Td><Select className="h-8 w-28" value={u.role} disabled={u.id === me?.id} onChange={(e) => patch.mutate({ id: u.id, role: e.target.value })}><option>user</option><option>admin</option></Select></Td>
        <Td className="num text-muted">{u.machines}</Td><Td><Switch checked={u.is_active} disabled={u.id === me?.id} onCheckedChange={(c) => patch.mutate({ id: u.id, is_active: c })} /></Td><Td className="text-muted">{relTime(u.created_at)}</Td>
        <Td className="text-right"><Button variant="ghost" size="icon" className="size-8 hover:text-danger" disabled={u.id === me?.id} onClick={() => del.mutate(u.id)} aria-label="Delete"><Trash2 /></Button></Td></tr>)}</tbody></Table>}</Card>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent title="Add user"><div className="space-y-4"><Field label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Password" hint="At least 12 characters."><Input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
      <Field label="Role"><Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option>user</option><option>admin</option></Select></Field>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button loading={create.isPending} disabled={!f.email || f.password.length < 12} onClick={() => create.mutate()}>Create</Button></div></div></DialogContent></Dialog></>);
}
