"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VerificationResultView } from "@/components/VerificationResultView";
import { MESSAGES } from "@/lib/messages";
import type { VerificationResponse } from "@/lib/types";

function extractSerialFromToken(token: string): string | null {
  const cleaned = token.trim();
  if (!cleaned) return null;
  const dotIndex = cleaned.indexOf(".");
  const rawSerial = dotIndex === -1 ? cleaned : cleaned.slice(0, dotIndex);
  return rawSerial.trim().toUpperCase() || null;
}

export function TokenVerifyClient({ token }: { token: string }) {
  const fetchedTokenRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResponse | null>(null);

  const runVerification = useCallback(async (targetToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: targetToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || MESSAGES.common.genericError);
        return;
      }
      setResult(data as VerificationResponse);
    } catch {
      setError(MESSAGES.common.genericError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (fetchedTokenRef.current === token) return;
    fetchedTokenRef.current = token;
    void runVerification(token);
  }, [runVerification, token]);

  if (loading) {
    return (
      <div
        aria-live="polite"
        className="rounded-lg border border-slate-300 bg-white p-6 space-y-2"
      >
        <h1 className="text-xl font-bold text-slate-900">
          {MESSAGES.tokenPage.heading}
        </h1>
        <p className="text-base text-slate-700">
          {MESSAGES.tokenPage.loadingMessage}
        </p>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div
        role="alert"
        className="rounded-lg border-2 border-red-700 bg-red-50 p-6 space-y-4 text-red-900"
      >
        <h1 className="text-xl font-bold">{MESSAGES.tokenPage.heading}</h1>
        <p className="text-base">{error ?? MESSAGES.common.genericError}</p>
        <button
          type="button"
          onClick={() => {
            fetchedTokenRef.current = token;
            void runVerification(token);
          }}
          className="min-h-[44px] px-4 py-2 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
        >
          {MESSAGES.tokenPage.retryButton}
        </button>
      </div>
    );
  }

  return (
    <VerificationResultView
      result={result}
      queriedSerial={extractSerialFromToken(token)}
      headingLevel="h1"
      secondaryActionHref="/scan"
      secondaryActionLabel={MESSAGES.result.actions.scanAnother}
    />
  );
}
