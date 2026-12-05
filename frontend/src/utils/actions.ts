const L: Record<string, string> = {
  "auth.login": "Signed in", "auth.login_failed": "Failed sign-in attempt",
  "machine.create": "Machine created", "machine.delete": "Machine deleted", "machine.start": "Machine started",
  "machine.stop": "Machine stopped", "machine.restart": "Machine restarted", "machine.rebuild": "Machine rebuilt",
  "sshx.install": "SSHX installed", "sshx.start": "SSHX session started", "sshx.stop": "SSHX session stopped", "sshx.restart": "SSHX session restarted",
  "backup.create": "Backup created", "backup.restore": "Backup restored", "backup.delete": "Backup deleted",
  "snapshot.create": "Snapshot created", "snapshot.restore": "Snapshot restored", "snapshot.delete": "Snapshot deleted",
  "iso.upload": "ISO uploaded", "iso.download": "ISO download started", "iso.delete": "ISO deleted",
  "node.create": "Node added", "node.delete": "Node removed", "node.rotate_token": "Node token rotated",
  "user.create": "User created", "user.update": "User updated", "user.delete": "User deleted",
  "settings.update": "Settings changed", "allocation.create_range": "Ports allocated",
};
export const actionLabel = (a: string) => L[a] ?? a.replace(/[._]/g, " ");
