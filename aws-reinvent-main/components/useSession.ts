"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export type SessionUser = { id: string; email: string; role: "attendee" | "moderator" | "admin" };
export type Session = { user: SessionUser };

// One shared session for every component on the page.
let current: Session | null = null;
let loaded = false;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Re-reads the signed-in user from the server. Call after sign-in or sign-out. */
export function refreshSession(): Promise<void> {
  inflight = api<{ user: SessionUser | null }>("/auth/me")
    .then((r) => { current = r.user ? { user: r.user } : null; })
    .catch(() => { current = null; })
    .finally(() => { loaded = true; inflight = null; emit(); });
  return inflight;
}

export async function signOut() {
  try { await api("/auth/logout", { method: "POST" }); } catch { /* ignore */ }
  current = null;
  emit();
}

export function useSession() {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    if (!loaded && !inflight) refreshSession();
    return () => { listeners.delete(l); };
  }, []);
  return { session: current, loading: !loaded };
}
