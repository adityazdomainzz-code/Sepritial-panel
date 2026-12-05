import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, ArrowRight, Box, Check, CheckCircle2, Container, Cpu, Disc3, Eye, EyeOff, KeyRound, Plus, Rocket, Server, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { CopyButton, Meter } from "@/components/ui/misc";
import { Switch } from "@/components/ui/switch";
import { useMachineEvents } from "@/hooks/useMachineEvents";
import { api } from "@/services/api";
import { useAuth } from "@/store/auth";
import { notify } from "@/store/ui";
import type { Allocation, Engine, Iso, Machine, NodeInfo, Product, Template } from "@/types";
import { cn } from "@/utils/cn";
import { bytes, mb } from "@/utils/format";

const STEPS = ["Product", "Engine", "System", "Resources", "Configuration", "Review"];
const ENGINES: Record<Product, { id: Engine; name: string; desc: string; icon: React.ElementType }[]> = {
  vps: [{ id: "docker", name: "Docker", desc: "The most widely used container engine.", icon: Container }, { id: "podman", name: "Podman", desc: "Daemonless, rootless-friendly containers.", icon: Box }],
  vds: [{ id: "qemu", name: "QEMU", desc: "Software emulation. Runs anywhere, slower, supports ARM64 guests on x86.", icon: Cpu }, { id: "kvm", name: "KVM", desc: "Hardware-accelerated VMs. Needs /dev/kvm and a matching CPU architecture.", icon: Server }],
};
const NAME_RE = /^[a-z0-9][a-z0-9_.-]{1,62}$/;

interface Form {
  product: Product; node_id: number; engine: Engine | ""; template: Template | null; customImage: string; iso_id: number | null;
  name: string; cpu: number; ram: number; disk: number; allocs: { id: number; container_port: number }[];
  hostname: string; cred: "generate" | "custom" | "none"; password: string; sshKey: string; enableSsh: boolean;
  env: { k: string; v: string }[]; autostart: boolean; startup: string; nic: string; network: string;
}

export default function CreateMachine() {
  const [sp] = useSearchParams();
  const isAdmin = useAuth((s) => s.user?.role === "admin");
  const [step, setStep] = useState(sp.get("product") ? 1 : 0);
  const [f, setF] = useState<Form>({ product: (sp.get("product") as Product) || "vps", node_id: 0, engine: "", template: null, customImage: "", iso_id: null, name: "", cpu: 1, ram: 1024, disk: 10, allocs: [], hostname: "", cred: "generate", password: "", sshKey: "", enableSsh: false, env: [], autostart: true, startup: "", nic: "virtio", network: "" });
  const set = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }));
  const [created, setCreated] = useState<Machine | null>(null);

  const { data: nodes } = useQuery({ queryKey: ["nodes"], queryFn: () => api.get<NodeInfo[]>("/nodes") });
  const { data: templates } = useQuery({ queryKey: ["templates"], queryFn: () => api.get<Template[]>("/templates") });
  const { data: isos } = useQuery({ queryKey: ["isos"], queryFn: () => api.get<Iso[]>("/isos") });
  const { data: free } = useQuery({ queryKey: ["free-alloc", f.node_id], queryFn: () => api.get<Allocation[]>(`/allocations?node_id=${f.node_id}&free_only=true`), enabled: f.node_id > 0 && f.product === "vps" });
  const node = nodes?.find((n) => n.id === f.node_id);
  const caps = node?.capabilities ?? {};
  useEffect(() => { if (!f.node_id && nodes?.length) set({ node_id: (nodes.find((n) => n.status === "online") ?? nodes[0]).id }); }, [nodes]); // eslint-disable-line
  const maxCpu = node?.metrics?.cpu?.cores ? Math.min(128, Math.max(2, node.metrics.cpu.cores * 4)) : 8;

  const iso = isos?.find((i) => i.id === f.iso_id);
  const image = f.template?.image ?? f.customImage;
  const engineOk = (e: Engine) => !!(caps as any)[e] && (e !== "kvm" || !iso || iso.arch === caps.arch) && (e !== "qemu" || !iso || (caps.qemu_arches ?? []).includes(iso.arch));

  const stepError = (s: number): string | null => {
    if (s === 1) return !f.engine ? "Choose an engine" : !engineOk(f.engine) ? "This engine is not available on the selected node" : node?.status !== "online" ? "The selected node is offline" : null;
    if (s === 2) return f.product === "vps" ? (!/^[a-z0-9][a-zA-Z0-9._/-]*(:[A-Za-z0-9._-]+)?$/.test(image || "") ? "Pick a template or enter a valid image like ubuntu:24.04" : null) : !f.iso_id ? "Select an ISO" : null;
    if (s === 3) return !NAME_RE.test(f.name) ? "Name: 2–63 chars, lowercase letters, digits, . _ -" : null;
    if (s === 4) return f.cred === "custom" && f.password.length < 8 ? "Password must be at least 8 characters" : f.sshKey && !/^(ssh-(rsa|ed25519)|ecdsa-sha2-\S+|sk-\S+) \S+/.test(f.sshKey.trim()) ? "That doesn't look like an SSH public key" : null;
    return null;
  };

  const payload = () => ({
    name: f.name, product: f.product, engine: f.engine, node_id: f.node_id, cpu_cores: f.cpu, ram_mb: f.ram, disk_gb: f.disk,
    hostname: f.hostname || null, network: f.network || null, autostart: f.autostart,
    ...(f.product === "vps" ? {
      image, env: Object.fromEntries(f.env.filter((e) => e.k).map((e) => [e.k, e.v])), allocations: f.allocs, enable_ssh: f.enableSsh,
      ssh_public_key: f.sshKey.trim() || null, generate_password: f.cred === "generate", root_password: f.cred === "custom" ? f.password : null,
      startup_command: f.startup.trim() ? f.startup.trim().split(/\s+/) : null,
    } : { iso_id: f.iso_id, nic_model: f.nic }),
  });
  const create = useMutation({ mutationFn: () => api.post<Machine>(`/${f.product}`, payload()), onSuccess: setCreated, onError: notify.err });

  if (created) return <Provisioning initial={created} />;
  const err = stepError(step);
  return (
    <>
      <PageHeader title="New machine" description="Provision a container or a full virtual machine." />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div>
          <ol className="mb-6 grid grid-cols-6 gap-2">
            {STEPS.map((s, i) => (
              <li key={s}>
                <button disabled={i > step} onClick={() => setStep(i)} className="group block w-full text-left disabled:cursor-default">
                  <div className={cn("h-1 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-line")} />
                  <div className={cn("mt-2 flex items-center gap-1.5 text-[13px] font-medium", i === step ? "text-fg" : i < step ? "text-fg/70 group-hover:text-fg" : "text-muted")}>
                    {i < step ? <Check className="size-3.5 text-primary" /> : <span className="num text-[11px] text-muted">{i + 1}</span>}<span className="truncate">{s}</span>
                  </div>
                </button>
              </li>
            ))}
          </ol>
          <Card className="animate-fade-in" key={step}><CardContent className="space-y-6 pt-6">
            {step === 0 && <StepProduct f={f} set={(p) => set({ ...p, engine: "", template: null, iso_id: null, cpu: 1, ram: p.product === "vds" ? 2048 : 1024, disk: p.product === "vds" ? 20 : 10 })} />}
            {step === 1 && <StepEngine f={f} set={set} nodes={nodes ?? []} caps={caps} engineOk={engineOk} />}
            {step === 2 && <StepSystem f={f} set={set} templates={templates ?? []} isos={(isos ?? []).filter((i) => i.node_id === f.node_id && i.status === "ready")} isAdmin={isAdmin} caps={caps} />}
            {step === 3 && <StepResources f={f} set={set} maxCpu={maxCpu} node={node} free={free ?? []} />}
            {step === 4 && <StepConfig f={f} set={set} />}
            {step === 5 && <StepReview f={f} image={image} iso={iso} node={node} />}
            {err && step > 0 && <p className="flex items-center gap-2 text-[13px] text-muted"><AlertCircle className="size-4 text-warning" />{err}</p>}
            <div className="flex justify-between border-t border-line pt-5">
              <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft />Back</Button>
              {step < 5 ? <Button disabled={!!err} onClick={() => setStep(step + 1)}>Continue<ArrowRight /></Button>
                : <Button size="lg" loading={create.isPending} disabled={!!stepError(1) || !!stepError(2) || !!stepError(3) || !!stepError(4)} onClick={() => create.mutate()}><Rocket />Create {f.product.toUpperCase()}</Button>}
            </div>
          </CardContent></Card>
        </div>
        <Summary f={f} image={image} iso={iso} node={node} />
      </div>
    </>
  );
}

function Choice({ selected, disabled, onClick, icon: I, title, body, meta }: { selected: boolean; disabled?: boolean; onClick: () => void; icon: React.ElementType; title: string; body: string; meta?: React.ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={cn("group relative flex w-full flex-col items-start gap-3 rounded-xl border p-5 text-left transition-all", selected ? "border-primary bg-primary/[0.07] shadow-[0_0_0_3px_rgb(var(--primary)/0.15)]" : "border-line hover:border-muted/50 hover:bg-elevated/50", disabled && "cursor-not-allowed opacity-50 hover:border-line hover:bg-transparent")}>
      <div className="flex w-full items-center justify-between"><div className={cn("grid size-10 place-items-center rounded-lg border", selected ? "border-primary/40 bg-primary/15 text-primary dark:text-indigo-300" : "border-line bg-elevated text-muted")}><I className="size-5" /></div>{selected && <CheckCircle2 className="size-5 text-primary" />}</div>
      <div><div className="font-semibold">{title}</div><p className="mt-1 text-[13px] leading-relaxed text-muted">{body}</p></div>{meta}
    </button>
  );
}

function StepProduct({ f, set }: { f: Form; set: (p: Partial<Form>) => void }) {
  return (<><Head title="What do you want to create?" body="Both kinds are isolated from each other and managed the same way afterwards." />
    <div className="grid gap-4 md:grid-cols-2">
      <Choice selected={f.product === "vps"} onClick={() => set({ product: "vps" })} icon={Container} title="VPS" body="A container with its own filesystem, resource limits and ports. Starts in seconds, ideal for services and dev boxes." meta={<Badge>Docker · Podman</Badge>} />
      <Choice selected={f.product === "vds"} onClick={() => set({ product: "vds" })} icon={Server} title="VDS" body="A full virtual machine you install from an ISO. Own kernel, own disk, any operating system including Windows." meta={<Badge>QEMU · KVM</Badge>} />
    </div></>);
}

function StepEngine({ f, set, nodes, caps, engineOk }: { f: Form; set: (p: Partial<Form>) => void; nodes: NodeInfo[]; caps: any; engineOk: (e: Engine) => boolean }) {
  return (<><Head title="Where and how should it run?" body="Only engines that are installed and healthy on the chosen node can be selected." />
    <Field label="Node"><Select value={f.node_id} onChange={(e) => set({ node_id: +e.target.value, engine: "" , allocs: [], iso_id: null })}>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}{n.status !== "online" ? " (offline)" : ""}</option>)}</Select></Field>
    <div className="grid gap-4 md:grid-cols-2">
      {ENGINES[f.product].map((e) => {
        const ok = !!caps[e.id], why = caps.errors?.[e.id];
        return <Choice key={e.id} selected={f.engine === e.id} disabled={!ok} onClick={() => set({ engine: e.id })} icon={e.icon} title={e.name} body={e.desc}
          meta={ok ? <Badge tone={engineOk(e.id) ? "success" : "warning"}>{caps.versions?.[e.id] ? `Available · ${caps.versions[e.id]}` : "Available"}</Badge> : <Badge tone="danger">Unavailable{why ? ` · ${String(why).slice(0, 70)}` : ""}</Badge>} />;
      })}
    </div></>);
}

function guessFamily(n: string) { const s = n.toLowerCase(); return s.includes("win") ? "Windows" : /ubuntu|debian|alma|rocky|fedora|arch|centos|linux/.test(s) ? "Linux" : "Other"; }
function StepSystem({ f, set, templates, isos, isAdmin, caps }: { f: Form; set: (p: Partial<Form>) => void; templates: Template[]; isos: Iso[]; isAdmin: boolean; caps: any }) {
  const [fam, setFam] = useState("All");
  if (f.product === "vps") return (<><Head title="Choose an image" body="Start from a template or point to any image on a registry." />
    <div className="grid gap-3 sm:grid-cols-3">{templates.filter((t) => t.is_active).map((t) => (
      <Choice key={t.id} selected={f.template?.id === t.id} onClick={() => set({ template: t, customImage: "", cpu: t.default_cpu, ram: t.default_ram_mb, disk: t.default_disk_gb })} icon={Container} title={t.name} body={t.description ?? t.image} meta={<span className="font-mono text-xs text-muted">{t.image}</span>} />))}</div>
    <Field label="Or a custom image" hint="Example: nginx:1.27, ghcr.io/org/app:tag"><Input value={f.customImage} onChange={(e) => set({ customImage: e.target.value.trim(), template: null })} placeholder="registry/image:tag" className="font-mono" /></Field></>);
  const list = isos.filter((i) => fam === "All" || guessFamily(i.name) === fam || (fam === "Windows" && i.os_family === "windows"));
  return (<><Head title="Choose installation media" body="The VM boots from this ISO. Upload or download ISOs in the ISO Manager." />
    <div className="flex gap-1 self-start rounded-lg border border-line bg-bg/50 p-1">{["All", "Linux", "Windows", "Other"].map((x) => <button key={x} onClick={() => setFam(x)} className={cn("rounded-md px-3 py-1 text-[13px] font-medium", fam === x ? "bg-elevated" : "text-muted hover:text-fg")}>{x}</button>)}</div>
    {list.length === 0 ? <div className="rounded-xl border border-dashed border-line p-8 text-center"><Disc3 className="mx-auto size-7 text-muted" /><p className="mt-3 font-medium">No ISOs ready on this node</p><p className="mt-1 text-sm text-muted">{isAdmin ? <>Add one in the <Link to="/iso" className="text-primary underline">ISO Manager</Link>.</> : "Ask an administrator to add an ISO."}</p></div>
      : <div className="grid gap-3 sm:grid-cols-2">{list.map((i) => <Choice key={i.id} selected={f.iso_id === i.id} onClick={() => set({ iso_id: i.id, nic: i.os_family === "windows" ? "e1000e" : "virtio" })} icon={Disc3} title={i.name} body={`${bytes(i.size_bytes)} · ${i.arch.toUpperCase()} · ${i.os_family}`}
        meta={<div className="flex gap-1.5">{i.checksum_verified && <Badge tone="success">Checksum verified</Badge>}{caps.arch && i.arch !== caps.arch && <Badge tone="warning">Emulated</Badge>}</div>} />)}</div>}</>);
}

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void; fmt: (n: number) => string }) {
  return <div><div className="mb-2.5 flex items-baseline justify-between"><span className="text-[13px] font-medium">{label}</span><span className="num text-lg font-semibold">{fmt(value)}</span></div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full" aria-label={label} />
    <div className="mt-1.5 flex justify-between text-[11px] text-muted"><span>{fmt(min)}</span><span>{fmt(max)}</span></div></div>;
}
function StepResources({ f, set, maxCpu, node, free }: { f: Form; set: (p: Partial<Form>) => void; maxCpu: number; node?: NodeInfo; free: Allocation[] }) {
  const ramMax = Math.max(1024, Math.floor((node?.metrics?.memory?.total ?? 16 * 1024 ** 3) / 1048576));
  const a = node?.allocation, mt = node?.metrics;
  return (<><Head title="Size it" body="These limits are enforced by the engine." />
    <Field label="Machine name" hint="Lowercase letters, digits, dots, dashes and underscores."><Input value={f.name} onChange={(e) => set({ name: e.target.value.toLowerCase() })} placeholder="web-01" autoFocus className="max-w-sm" /></Field>
    <div className="grid gap-7 md:grid-cols-3">
      <Slider label="CPU" value={f.cpu} min={f.product === "vps" ? 0.5 : 1} max={maxCpu} step={f.product === "vps" ? 0.5 : 1} onChange={(cpu) => set({ cpu })} fmt={(n) => `${n} vCPU`} />
      <Slider label="Memory" value={f.ram} min={256} max={Math.min(ramMax, 65536)} step={256} onChange={(ram) => set({ ram })} fmt={mb} />
      <Slider label="Storage" value={f.disk} min={1} max={500} step={1} onChange={(disk) => set({ disk })} fmt={(n) => `${n} GB`} />
    </div>
    {a && mt?.memory && <div className="rounded-lg bg-elevated/70 p-3.5 text-[13px] text-muted"><div className="mb-2 flex justify-between"><span>Node memory already allocated</span><span className="num">{mb(a.ram_mb)} / {bytes(mt.memory.total, 0)}</span></div><Meter value={a.ram_mb * 1048576} max={mt.memory.total} /></div>}
    {f.product === "vps" && <div><div className="mb-2 text-[13px] font-medium">Port mappings</div>
      {free.length === 0 ? <p className="text-sm text-muted">No free ports on this node. An administrator can add some under Allocations.</p> : <>
        <div className="flex flex-wrap gap-2">{free.slice(0, 24).map((a) => { const on = f.allocs.find((x) => x.id === a.id); return <button key={a.id} onClick={() => set({ allocs: on ? f.allocs.filter((x) => x.id !== a.id) : [...f.allocs, { id: a.id, container_port: 22 }] })} className={cn("rounded-md border px-2.5 py-1 font-mono text-xs transition-colors", on ? "border-primary bg-primary/15 text-fg" : "border-line text-muted hover:text-fg")}>{a.port}</button>; })}</div>
        {f.allocs.length > 0 && <div className="mt-3 space-y-2">{f.allocs.map((x) => <div key={x.id} className="flex items-center gap-3 text-sm"><span className="font-mono text-muted">host {free.find((a) => a.id === x.id)?.port}</span><ArrowRight className="size-4 text-muted" /><Input type="number" min={1} max={65535} value={x.container_port} className="h-8 w-28" onChange={(e) => set({ allocs: f.allocs.map((y) => y.id === x.id ? { ...y, container_port: +e.target.value } : y) })} /><span className="text-xs text-muted">container port</span></div>)}</div>}</>}
    </div>}
  </>);
}

function StepConfig({ f, set }: { f: Form; set: (p: Partial<Form>) => void }) {
  const [show, setShow] = useState(false);
  return (<><Head title="Configure" body={f.product === "vps" ? "Credentials are applied inside the container right after it starts." : "Operating system credentials are set during the OS installation."} />
    <Field label="Hostname" hint="Optional."><Input value={f.hostname} onChange={(e) => set({ hostname: e.target.value.toLowerCase() })} placeholder={f.name || "host"} className="max-w-sm" /></Field>
    {f.product === "vps" ? <>
      <div><div className="mb-2 text-[13px] font-medium">Root credentials</div>
        <div className="mb-3 inline-flex rounded-lg border border-line bg-bg/50 p-1">{([["generate", "Generate for me"], ["custom", "Set a password"], ["none", "Key only"]] as const).map(([k, l]) => <button key={k} onClick={() => set({ cred: k })} className={cn("rounded-md px-3 py-1.5 text-[13px] font-medium", f.cred === k ? "bg-elevated" : "text-muted hover:text-fg")}>{l}</button>)}</div>
        {f.cred === "custom" && <div className="relative max-w-sm"><Input type={show ? "text" : "password"} value={f.password} onChange={(e) => set({ password: e.target.value })} placeholder="At least 8 characters" autoComplete="new-password" /><button type="button" className="absolute right-2.5 top-2 text-muted" onClick={() => setShow(!show)} aria-label="Toggle visibility">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div>}
        {f.cred === "generate" && <p className="text-sm text-muted">A strong password is generated and shown <span className="text-fg">once</span> after creation. It is never stored.</p>}</div>
      <Field label="SSH public key" hint="Added to root's authorized_keys."><Textarea value={f.sshKey} onChange={(e) => set({ sshKey: e.target.value })} placeholder="ssh-ed25519 AAAA… you@laptop" className="font-mono text-xs" /></Field>
      <Row title="Install an SSH server" body="Installs and starts sshd on every boot. Map a host port to container port 22 to reach it."><Switch checked={f.enableSsh} onCheckedChange={(enableSsh) => set({ enableSsh })} /></Row>
      <div><div className="mb-2 flex items-center justify-between"><span className="text-[13px] font-medium">Environment variables</span><Button variant="ghost" size="sm" onClick={() => set({ env: [...f.env, { k: "", v: "" }] })}><Plus />Add</Button></div>
        <div className="space-y-2">{f.env.map((e, i) => <div key={i} className="flex gap-2"><Input placeholder="KEY" value={e.k} className="w-44 font-mono" onChange={(ev) => set({ env: f.env.map((x, j) => j === i ? { ...x, k: ev.target.value } : x) })} /><Input placeholder="value" value={e.v} className="font-mono" onChange={(ev) => set({ env: f.env.map((x, j) => j === i ? { ...x, v: ev.target.value } : x) })} /><Button variant="ghost" size="icon" onClick={() => set({ env: f.env.filter((_, j) => j !== i) })} aria-label="Remove"><Trash2 /></Button></div>)}</div></div>
      <Row title="Start after creating" body="Credentials can only be applied to a running container."><Switch checked={f.autostart} onCheckedChange={(autostart) => set({ autostart })} /></Row>
      <Field label="Startup command" hint="Optional. Leave empty to keep the container alive with sleep."><Input value={f.startup} onChange={(e) => set({ startup: e.target.value })} placeholder="nginx -g 'daemon off;'" className="font-mono" /></Field>
    </> : <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Virtual NIC model" hint="Use e1000e for Windows installers without virtio drivers."><Select value={f.nic} onChange={(e) => set({ nic: e.target.value })}>{["virtio", "e1000", "e1000e", "rtl8139"].map((m) => <option key={m}>{m}</option>)}</Select></Field>
      <Field label="libvirt network" hint="Leave empty for “default”."><Input value={f.network} onChange={(e) => set({ network: e.target.value })} placeholder="default" /></Field></div>}
  </>);
}
const Row = ({ title, body, children }: { title: string; body: string; children: React.ReactNode }) => <div className="flex items-center justify-between gap-6 rounded-lg border border-line p-4"><div><p className="text-sm font-medium">{title}</p><p className="mt-0.5 text-[13px] text-muted">{body}</p></div>{children}</div>;
const Head = ({ title, body }: { title: string; body: string }) => <div><h2 className="text-lg font-semibold tracking-tight">{title}</h2><p className="mt-1 text-sm text-muted">{body}</p></div>;

function summaryRows(f: Form, image: string, iso?: Iso, node?: NodeInfo): [string, React.ReactNode][] {
  return [["Type", f.product.toUpperCase()], ["Engine", f.engine ? <span className="capitalize">{f.engine}</span> : "—"], ["Node", node?.name ?? "—"],
    [f.product === "vps" ? "Image" : "ISO", f.product === "vps" ? <span className="font-mono text-xs">{image || "—"}</span> : iso?.name ?? "—"],
    ["Name", f.name || "—"], ["CPU", `${f.cpu} vCPU`], ["Memory", mb(f.ram)], ["Storage", `${f.disk} GB`]];
}
function Summary({ f, image, iso, node }: { f: Form; image: string; iso?: Iso; node?: NodeInfo }) {
  return <Card className="h-fit xl:sticky xl:top-24"><CardContent className="pt-5"><div className="mb-3 text-sm font-semibold">Summary</div><dl className="space-y-2.5">{summaryRows(f, image, iso, node).map(([k, v]) => <div key={k} className="flex justify-between gap-4 text-[13px]"><dt className="text-muted">{k}</dt><dd className="min-w-0 truncate text-right font-medium">{v}</dd></div>)}</dl></CardContent></Card>;
}
function StepReview({ f, image, iso, node }: { f: Form; image: string; iso?: Iso; node?: NodeInfo }) {
  const rows = [...summaryRows(f, image, iso, node), ["Hostname", f.hostname || "—"], ...(f.product === "vps" ? [["Credentials", f.cred === "generate" ? "Generated password" : f.cred === "custom" ? "Custom password" : "Key only"], ["SSH server", f.enableSsh ? "Installed" : "Not installed"], ["Ports", f.allocs.length ? f.allocs.length + " mapped" : "None"], ["Start after create", f.autostart ? "Yes" : "No"]] : [["NIC", f.nic], ["Network", f.network || "default"]])] as [string, React.ReactNode][];
  return <><Head title="Review and create" body="Check everything. Provisioning runs in the background and you can watch it live." />
    <dl className="grid gap-x-10 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line/60 py-2.5 text-sm"><dt className="text-muted">{k}</dt><dd className="min-w-0 truncate text-right font-medium">{v}</dd></div>)}</dl></>;
}

function Provisioning({ initial }: { initial: Machine }) {
  const nav = useNavigate();
  const { data: m = initial } = useQuery({ queryKey: ["machine", initial.id], queryFn: () => api.get<Machine>(`/machines/${initial.id}`), refetchInterval: 1200, initialData: initial });
  useMachineEvents(initial.id);
  const [shown, setShown] = useState(false);
  const done = !["provisioning"].includes(m.status), ok = m.status === "running" || m.status === "stopped";
  const pw = initial.initial_password;
  const steps = useMemo(() => ["Queued", "Pulling image", "Creating", "Starting", "Setting root credentials", "Installing SSH public key"], []);
  return (<><PageHeader title={done ? (ok ? "Machine ready" : "Provisioning failed") : "Creating your machine"} description={m.name} />
    <Card className="mx-auto max-w-2xl"><CardContent className="space-y-6 pt-6">
      <div className="flex items-center justify-between"><StatusBadge status={m.status} /><span className="text-sm text-muted">{m.status_detail ?? (ok ? "All done" : "")}</span></div>
      {!done && <div className="h-1.5 overflow-hidden rounded-full bg-elevated"><div className="h-full w-1/3 animate-[slide_1.4s_ease-in-out_infinite] rounded-full bg-primary" /><style>{`@keyframes slide{0%{margin-left:-35%}100%{margin-left:100%}}`}</style></div>}
      {!done && <ul className="space-y-2 text-sm">{steps.filter((s) => s !== "Setting root credentials" && s !== "Installing SSH public key" || (m.status_detail ?? "").includes(s.split(" ")[0])).map((s) => <li key={s} className={cn("flex items-center gap-2.5", (m.status_detail ?? "").startsWith(s.split(" ")[0]) ? "text-fg" : "text-muted")}><span className={cn("size-1.5 rounded-full", (m.status_detail ?? "").startsWith(s.split(" ")[0]) ? "animate-pulse2 bg-primary" : "bg-line")} />{s}</li>)}</ul>}
      {done && !ok && <div className="rounded-lg border border-danger/30 bg-danger/[0.07] p-4 text-sm text-danger">{m.status_detail}</div>}
      {done && ok && pw && <div className="rounded-lg border border-warning/30 bg-warning/[0.06] p-4"><div className="flex items-center gap-2 text-sm font-medium"><KeyRound className="size-4 text-warning" />Root password</div><p className="mt-1 text-[13px] text-muted">Shown only now. Copy it somewhere safe.</p>
        <div className="mt-3 flex items-center gap-2"><code className="flex-1 break-all rounded-md bg-bg/70 px-3 py-2 font-mono text-sm">{shown ? pw : "•".repeat(20)}</code><Button variant="secondary" size="icon" onClick={() => setShown(!shown)} aria-label="Reveal">{shown ? <EyeOff /> : <Eye />}</Button><CopyButton value={pw} /></div></div>}
      <div className="flex justify-end gap-2">{done && <Button variant="ghost" onClick={() => nav(`/${m.product}`)}>Back to list</Button>}<Button disabled={!done && m.status === "provisioning" && false} onClick={() => nav(`/machines/${m.id}`)}>Open machine<ArrowRight /></Button></div>
    </CardContent></Card></>);
}
