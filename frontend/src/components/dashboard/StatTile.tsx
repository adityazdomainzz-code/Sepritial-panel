import { Card } from "@/components/ui/card";
import { Meter } from "@/components/ui/misc";

export function StatTile({ icon: Icon, label, value, sub, meter }: { icon: React.ElementType; label: string; value: React.ReactNode; sub?: React.ReactNode; meter?: { value: number; max: number } }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between text-muted"><span className="text-[13px]">{label}</span><Icon className="size-4" /></div>
      <div className="num mt-2 text-[26px] font-semibold leading-none tracking-tight">{value}</div>
      {meter && <Meter value={meter.value} max={meter.max} className="mt-3" />}
      {sub && <div className="mt-2 text-xs text-muted">{sub}</div>}
    </Card>
  );
}
