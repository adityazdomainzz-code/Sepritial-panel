export type SocketStatus = "idle" | "connecting" | "open" | "closed" | "error";

/** WebSocket with an async URL factory (so every (re)connect can fetch a fresh one-time ticket). */
export class ManagedSocket {
  private ws: WebSocket | null = null;
  status: SocketStatus = "idle";
  closeReason = "";
  constructor(private urlFactory: () => Promise<string>, private onMessage: (d: string) => void, private onStatus: (s: SocketStatus, reason?: string) => void) {}

  private set(s: SocketStatus, reason = "") { this.status = s; this.closeReason = reason; this.onStatus(s, reason); }

  async open() {
    this.close();
    this.set("connecting");
    let url: string;
    try { url = await this.urlFactory(); } catch (e) { this.set("error", e instanceof Error ? e.message : "Could not start session"); return; }
    const ws = new WebSocket(url);
    this.ws = ws;
    ws.onopen = () => this.set("open");
    ws.onmessage = (e) => this.onMessage(typeof e.data === "string" ? e.data : "");
    ws.onerror = () => { if (this.ws === ws) this.set("error", "Connection error"); };
    ws.onclose = (e) => { if (this.ws === ws) this.set("closed", e.code === 4403 || e.code === 4401 ? "Not authorised" : e.code === 4429 ? "Too many open terminals" : ""); };
  }
  send(data: unknown) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(typeof data === "string" ? data : JSON.stringify(data)); }
  close() { const w = this.ws; this.ws = null; if (w) { w.onclose = null; w.close(); } }
}

export const wsBase = () => `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/api/v1`;
