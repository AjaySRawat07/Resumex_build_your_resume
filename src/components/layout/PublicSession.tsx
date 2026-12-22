"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@clerk/nextjs";
import { useClerkMounted } from "@/components/providers/AppProviders";
import type { GuestAllowanceState } from "@/components/checker/report";

export const scanEndpoint = "/api/ai/parse-resume";
export type ScanSession = {
  authenticated: boolean;
  guestAllowance?: GuestAllowanceState | null;
};

const PublicSession = createContext<{
  session: ScanSession;
  refreshSession: () => void;
  updateAllowance: (allowance: GuestAllowanceState) => void;
}>({
  session: { authenticated: false },
  refreshSession: () => {},
  updateAllowance: () => {},
});

export const usePublicSession = () => useContext(PublicSession);

function SessionObserver({ refresh }: { refresh: (signedIn?: boolean) => void }) {
  const { isLoaded, isSignedIn } = useAuth();
  useEffect(() => {
    if (isLoaded) refresh(isSignedIn);
  }, [isLoaded, isSignedIn, refresh]);
  return null;
}

export function PublicSessionProvider({
  children,
  gated,
}: {
  children: ReactNode;
  gated: boolean;
}) {
  const clerk = useClerkMounted();
  const [session, setSession] = useState<ScanSession>({ authenticated: gated });
  const request = useRef<AbortController | null>(null);

  const refreshSession = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    fetch(scanEndpoint, { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!controller.signal.aborted && typeof data?.authenticated === "boolean")
          setSession(data);
      })
      .catch(() => {
        /* The checker can still run without an allowance preview. */
      });
  }, []);

  const syncClerk = useCallback(
    (signedIn?: boolean) => {
      request.current?.abort();
      setSession({ authenticated: !!signedIn });
      if (!signedIn) refreshSession();
    },
    [refreshSession]
  );

  useEffect(() => {
    if (!clerk && !gated) refreshSession();
    return () => request.current?.abort();
  }, [clerk, gated, refreshSession]);

  function updateAllowance(guestAllowance: GuestAllowanceState) {
    request.current?.abort();
    setSession({ authenticated: false, guestAllowance });
  }

  return (
    <PublicSession.Provider value={{ session, refreshSession, updateAllowance }}>
      {clerk && !gated && <SessionObserver refresh={syncClerk} />}
      {children}
    </PublicSession.Provider>
  );
}
