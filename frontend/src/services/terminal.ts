import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { Terminal } from "@xterm/xterm";
import { api } from "./api";
import { ManagedSocket, SocketStatus, wsBase } from "./websocket";

const theme = {
  background: "#0A0F1C", foreground: "#E2E8F0", cursor: "#818CF8", cursorAccent: "#0A0F1C", selectionBackground: "#6366F155",
  black: "#1E293B", red: "#F87171", green: "#4ADE80", yellow: "#FBBF24", blue: "#818CF8", magenta: "#C084FC", cyan: "#22D3EE", white: "#E2E8F0",
  brightBlack: "#475569", brightRed: "#FCA5A5", brightGreen: "#86EFAC", brightYellow: "#FCD34D", brightBlue: "#A5B4FC", brightMagenta: "#D8B4FE", brightCyan: "#67E8F9", brightWhite: "#F8FAFC",
};

/** One isolated terminal session = one xterm instance + one WebSocket (= one shell on the node). */
export class TerminalSession {
  term = new Terminal({ fontFamily: '"Geist Mono Variable", ui-monospace, monospace', fontSize: 13, lineHeight: 1.25, cursorBlink: true, scrollback: 5000, theme, allowProposedApi: true });
  private fit = new FitAddon();
  private socket: ManagedSocket;
  private ro?: ResizeObserver;
  status: SocketStatus = "idle";
  reason = "";

  constructor(private machineId: number, private onStatus: (s: SocketStatus, reason: string) => void) {
    this.term.loadAddon(this.fit);
    this.term.loadAddon(new WebLinksAddon());
    this.socket = new ManagedSocket(
      async () => {
        const { ticket } = await api.post<{ ticket: string }>(`/machines/${machineId}/terminal-ticket`);
        return `${wsBase()}/ws/terminal/${machineId}?ticket=${encodeURIComponent(ticket)}`;
      },
      (d) => this.term.write(d),
      (s, r) => {
        this.status = s; this.reason = r ?? "";
        if (s === "open") this.sendSize();
        if (s === "closed" || s === "error") this.term.write(`\r\n\x1b[38;5;244m[session ended${r ? ": " + r : ""}]\x1b[0m\r\n`);
        this.onStatus(s, this.reason);
      },
    );
    this.term.onData((data) => this.socket.send({ type: "input", data }));
    this.term.onResize(() => this.sendSize());
  }
  private sendSize() { this.socket.send({ type: "resize", cols: this.term.cols, rows: this.term.rows }); }
  attach(el: HTMLElement) {
    if (!this.term.element) this.term.open(el); else el.appendChild(this.term.element);
    this.ro?.disconnect();
    this.ro = new ResizeObserver(() => { try { this.fit.fit(); } catch { /* element hidden */ } });
    this.ro.observe(el);
    requestAnimationFrame(() => { try { this.fit.fit(); } catch { /* */ } this.term.focus(); });
  }
  connect() { this.term.clear(); return this.socket.open(); }
  reconnect() { this.term.write("\r\n\x1b[38;5;244m[reconnecting: this opens a new shell]\x1b[0m\r\n"); return this.socket.open(); }
  copy() { const s = this.term.getSelection(); if (s) navigator.clipboard?.writeText(s); return !!s; }
  async paste() { const t = await navigator.clipboard?.readText(); if (t) this.term.paste(t); }
  dispose() { this.ro?.disconnect(); this.socket.close(); this.term.dispose(); }
}
