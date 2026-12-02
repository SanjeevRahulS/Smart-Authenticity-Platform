"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { OnlineBarcodeReport } from "@/components/OnlineBarcodeReport";
import { VerificationResultView } from "@/components/VerificationResultView";
import { MESSAGES } from "@/lib/messages";
import type { OnlineBarcodeLookup, VerificationResponse } from "@/lib/types";

function extractSerialFromToken(token: string): string | null {
  const cleaned = token.trim();
  if (!cleaned) return null;
  const dotIndex = cleaned.indexOf(".");
  const rawSerial = dotIndex === -1 ? cleaned : cleaned.slice(0, dotIndex);
  return rawSerial.trim().toUpperCase() || null;
}

function extractBarcode(token: string): string | null {
  const cleaned = token.trim();
  if (/^\d{8,14}$/.test(cleaned)) return cleaned;

  try {
    const pathname = new URL(cleaned).pathname;
    const match = pathname.match(/(?:^|\/)01\/(\d{8,14})(?=\/|$)/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function TokenVerifyClient({ token }: { token: string }) {
  const fetchedTokenRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResponse | null>(null);
  const [onlineLookup, setOnlineLookup] = useState<OnlineBarcodeLookup | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const barcode = extractBarcode(token);

  const runVerification = useCallback(async (targetToken: string) => {
    setLoading(true);
    setError(null);
    setResult(null);
    setOnlineLookup(null);
    setOnlineError(null);

    const verificationRequest = (async () => {
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: targetToken }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || MESSAGES.common.genericError);
      }
      if (!data) throw new Error(MESSAGES.common.genericError);
      return data as VerificationResponse;
    })();

    const barcode = extractBarcode(targetToken);
    const lookupRequest = barcode
      ? (async () => {
          const response = await fetch(`/api/lookup?barcode=${encodeURIComponent(barcode)}`);
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data?.error || "Online catalog lookup failed.");
          }
          return data as OnlineBarcodeLookup;
        })()
      : null;

    const [verificationOutcomes, lookupOutcomes] = await Promise.all([
      Promise.allSettled([verificationRequest]),
      lookupRequest ? Promise.allSettled([lookupRequest]) : Promise.resolve(null),
    ]);
    const verificationOutcome = verificationOutcomes[0];

    if (verificationOutcome.status === "fulfilled") {
      setResult(verificationOutcome.value);
    } else {
      setError(
        verificationOutcome.reason instanceof Error
          ? verificationOutcome.reason.message
          : MESSAGES.common.genericError
      );
    }

    if (lookupRequest) {
      const outcome = lookupOutcomes?.[0];
      if (outcome?.status === "fulfilled") {
        setOnlineLookup(outcome.value as OnlineBarcodeLookup);
      } else if (outcome?.status === "rejected") {
        setOnlineError(
          outcome.reason instanceof Error
            ? outcome.reason.message
            : "Online catalog lookup failed."
        );
      }
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    if (fetchedTokenRef.current === token) return;
    fetchedTokenRef.current = token;
    void runVerification(token);
  }, [runVerification, token]);

  if (loading) {
    return (
      <div aria-live="polite" className="rounded-lg border border-slate-300 bg-white p-6 space-y-2">
        <h1 className="text-xl font-bold text-slate-900">{MESSAGES.tokenPage.heading}</h1>
        <p className="text-base text-slate-700">
          {barcode
            ? "Checking manufacturer records and online product catalogs..."
            : MESSAGES.tokenPage.loadingMessage}
        </p>
      </div>
    );
  }

  if (error && !result) {
    return (
      <div className="space-y-5">
        <div role="alert" className="rounded-lg border-2 border-amber-700 bg-amber-50 p-6 space-y-4 text-amber-950">
          <h1 className="text-xl font-bold">Manufacturer verification unavailable</h1>
          <p className="text-base">{error}</p>
          {barcode && (
            <p className="text-sm">
              The online catalog can identify a listed product, but it cannot confirm that this physical item is genuine.
            </p>
          )}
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
        {onlineLookup && <OnlineBarcodeReport lookup={onlineLookup} />}
        {onlineError && <p role="status" className="rounded-lg border border-amber-300 bg-white p-4 text-sm text-slate-700">{onlineError}</p>}
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="space-y-5">
      <VerificationResultView
        result={result}
        queriedSerial={extractSerialFromToken(token)}
        headingLevel="h1"
        secondaryActionHref="/scan"
        secondaryActionLabel={MESSAGES.result.actions.scanAnother}
      />
      {onlineLookup && <OnlineBarcodeReport lookup={onlineLookup} />}
      {onlineError && (
        <p role="status" className="rounded-lg border border-amber-300 bg-white p-4 text-sm text-slate-700">
          Online catalog lookup failed: {onlineError}
        </p>
      )}
    </div>
  );
}
