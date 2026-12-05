import { create } from "zustand";
import type { User } from "@/types";

interface AuthState { token: string | null; user: User | null; setToken: (t: string | null) => void; setUser: (u: User | null) => void; logout: () => void }
const KEY = "sepritial.token";
export const useAuth = create<AuthState>((set) => ({
  token: sessionStorage.getItem(KEY),  // sessionStorage: cleared when the tab closes
  user: null,
  setToken: (t) => { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); set({ token: t }); },
  setUser: (user) => set({ user }),
  logout: () => { sessionStorage.removeItem(KEY); set({ token: null, user: null }); },
}));
