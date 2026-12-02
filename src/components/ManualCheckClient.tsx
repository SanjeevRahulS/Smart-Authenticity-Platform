"use client";

import { useState } from "react";
import { VerificationResultView } from "@/components/VerificationResultView";
import { MESSAGES } from "@/lib/messages";
import type { VerificationResponse } from "@/lib/types";

export function ManualCheckClient({
  initialSerial = "",
  initialBatchNo = "",
}: {
  initialSerial?: string;
  initialBatchNo?: string;
}) {
  const [serial, setSerial] = useState(initialSerial);
  const [batchNo, setBatchNo] = useState(initialBatchNo);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResponse | null>(null);
  const [submittedSerial, setSubmittedSerial] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedSerial = serial.trim();
    const trimmedBatch = batchNo.trim();

    if (!trimmedSerial && !trimmedBatch) {
      setError(MESSAGES.check.missingInputError);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload: { serial?: string; batch_no?: string } = {};
      if (trimmedSerial) payload.serial = trimmedSerial;
      if (trimmedBatch) payload.batch_no = trimmedBatch;

      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || MESSAGES.common.genericError);
        return;
      }

      setSubmittedSerial(trimmedSerial || null);
      setResult(data as VerificationResponse);
    } catch {
      setError(MESSAGES.common.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg border border-slate-300 bg-white p-5 space-y-4"
      >
        {error && (
          <div
            role="alert"
            className="rounded-md border-2 border-red-700 bg-red-50 p-3 text-sm font-medium text-red-900"
          >
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="manual-serial"
            className="block text-sm font-bold text-slate-900"
          >
            {MESSAGES.check.serialLabel}
          </label>
          <p id="manual-serial-hint" className="text-sm text-slate-700">
            {MESSAGES.check.serialHint}
          </p>
          <input
            id="manual-serial"
            name="serial"
            type="text"
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
            aria-describedby="manual-serial-hint"
            autoComplete="off"
            spellCheck={false}
            className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base font-mono text-slate-900"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="manual-batch"
            className="block text-sm font-bold text-slate-900"
          >
            {MESSAGES.check.batchLabel}
          </label>
          <p id="manual-batch-hint" className="text-sm text-slate-700">
            {MESSAGES.check.batchHint}
          </p>
          <input
            id="manual-batch"
            name="batch_no"
            type="text"
            value={batchNo}
            onChange={(e) => setBatchNo(e.target.value)}
            aria-describedby="manual-batch-hint"
            autoComplete="off"
            spellCheck={false}
            className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base font-mono text-slate-900"
          />
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 py-2.5 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting
              ? MESSAGES.check.submittingButton
              : MESSAGES.check.submitButton}
          </button>

          <button
            type="button"
            onClick={() => {
              setSerial("");
              setBatchNo("");
              setError(null);
              setResult(null);
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
          >
            {MESSAGES.check.resetButton}
          </button>
        </div>
      </form>

      {result && (
        <VerificationResultView
          result={result}
          queriedSerial={submittedSerial}
          headingLevel="h2"
          secondaryActionHref="/scan"
          secondaryActionLabel={MESSAGES.result.actions.scanAnother}
        />
      )}
    </div>
  );
}
