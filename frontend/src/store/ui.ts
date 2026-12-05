import { create } from "zustand";

export interface Toast { id: number; kind: "success" | "error" | "info"; title: string; body?: string }
interface UiState { theme: "dark" | "light"; toggleTheme: () => void; toasts: Toast[]; toast: (t: Omit<Toast, "id">) => void; dismiss: (id: number) => void }
let n = 0;
const initial = (localStorage.getItem("sepritial.theme") as "dark" | "light") || "dark";
document.documentElement.classList.toggle("dark", initial === "dark");
export const useUi = create<UiState>((set, get) => ({
  theme: initial,
  toggleTheme: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    localStorage.setItem("sepritial.theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    set({ theme: next });
  },
  toasts: [],
  toast: (t) => {
    const id = ++n;
    set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
    setTimeout(() => get().dismiss(id), t.kind === "error" ? 7000 : 4000);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));
export const notify = {
  ok: (title: string, body?: string) => useUi.getState().toast({ kind: "success", title, body }),
  err: (e: unknown) => useUi.getState().toast({ kind: "error", title: "Something went wrong", body: e instanceof Error ? e.message : String(e) }),
  info: (title: string, body?: string) => useUi.getState().toast({ kind: "info", title, body }),
};
