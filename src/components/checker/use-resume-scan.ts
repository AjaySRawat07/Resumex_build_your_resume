import { useEffect, useRef, useState } from "react";
import { clearDraft, redirectExpiredSession } from "@/lib/access";
import { readScanResponse } from "@/lib/scan-response";
import type { ScoreDetails } from "@/lib/scorecard";
import type { RecommendedRole } from "@/server/ai/role-matcher";
import type { AtsReportState, ScanError, ScanResult } from "./report";

import {
  scanEndpoint,
  usePublicSession,
  type ScanSession,
} from "@/components/layout/PublicSession";

type ResponseData = Partial<ScanSession> & {
  code?: string;
  error?: string;
  warning?: string;
  atsReport?: Omit<AtsReportState, "isLiveScan">;
  recommendedRoles?: RecommendedRole[];
  parsedResume?: ScanResult["parsedResume"];
};

export function useResumeScan() {
  const { session, refreshSession, updateAllowance } = usePublicSession();
  const [result, setResult] = useState<ScanResult>();
  const [error, setError] = useState<ScanError>();
  const [preliminary, setPreliminary] = useState<ScoreDetails>();
  const [busy, setBusy] = useState(false);
  const [unlocked, setUnlocked] = useState(new Set<string>());
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function scan(source: File | string, job: string, role?: RecommendedRole) {
    if (request.current) return;
    if (role && !session.authenticated && session.guestAllowance?.remaining === 0) {
      setError({ code: "FREE_LIMIT_REACHED", message: "No free checks left." });
      return;
    }
    const body = new FormData();
    if (typeof source === "string") body.append("resumeText", source);
    else body.append("file", source);
    body.append("jobDescription", role?.targetJobDescription ?? job);

    const controller = new AbortController();
    request.current = controller;
    setPreliminary(undefined);
    setError(undefined);
    setBusy(true);
    try {
      const response = await fetch(scanEndpoint, {
        method: "POST",
        headers: { Accept: "application/x-ndjson" },
        body,
        signal: controller.signal,
      });
      const data: ResponseData = await readScanResponse(response, setPreliminary);
      if (controller.signal.aborted) return;
      if (data.guestAllowance) updateAllowance(data.guestAllowance);
      if (response.status === 401 && data.code === "UNAUTHORIZED" && session.authenticated) {
        clearDraft();
        redirectExpiredSession(location.pathname + location.search);
        return;
      }
      if (!response.ok || !data.atsReport) {
        setError({
          code: data.code ?? "SERVICE_UNAVAILABLE",
          message: data.error ?? "Scan unavailable. Please retry.",
        });
        return;
      }
      setUnlocked((previous) => (role ? new Set(previous).add(role.id) : new Set()));
      setResult({
        report: { ...data.atsReport, isLiveScan: true },
        parsedResume: data.parsedResume,
        roles: data.recommendedRoles ?? [],
        warning: data.warning,
      });
      return true;
    } catch {
      if (!controller.signal.aborted)
        setError({
          code: "NETWORK",
          message: "Connection lost. Check your network and retry.",
        });
    } finally {
      request.current = null;
      setBusy(false);
    }
  }

  return {
    session,
    scan,
    result,
    setResult,
    error,
    setError,
    unlocked,
    preliminary,
    busy,
    cancel: () => {
      request.current?.abort();
      refreshSession();
    },
  };
}
