"use client";
import { useCallback, useSyncExternalStore } from "react";

/**
 * Hydration-safe localStorage value (server snapshot = null).
 * Writes notify every subscriber in this tab and other tabs.
 */
const EVT = "iac-local-storage";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVT, cb);
  };
}

export function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
  window.dispatchEvent(new Event(EVT));
}

/** Returns the raw string (stable for React comparisons); parse it with useMemo at the call site. */
export function useLocalStorage(key: string) {
  const raw = useSyncExternalStore(subscribe, () => readLocal(key), () => null);
  const set = useCallback((v: string) => writeLocal(key, v), [key]);
  return [raw, set] as const;
}
