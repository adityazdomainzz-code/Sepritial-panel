import BackupTable from "@/components/machines/BackupTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";

export default function Backups() {
  return (<><PageHeader title="Backups" description="Backups and snapshots across your machines. Create new ones from a machine's Backups tab." /><Card><BackupTable showMachine /></Card></>);
}
