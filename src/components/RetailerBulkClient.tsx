"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StatusIcon } from "@/components/StatusIcon";
import { MESSAGES } from "@/lib/messages";
import type { BulkVerificationItem, VerificationStatus } from "@/lib/types";

const MAX_SERIALS = 50;

const BADGE_CLASSES: Record<VerificationStatus, string> = {
  Verified: "bg-emerald-50 text-emerald-900 border-emerald-700",
  Unverified: "bg-amber-50 text-amber-900 border-amber-700",
  Suspicious: "bg-red-50 text-red-900 border-red-700",
};

function parseSerialList(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function RetailerBulkClient() {
  const [rawInput, setRawInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<BulkVerificationItem[] | null>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  const parsedSerials = useMemo(() => parseSerialList(rawInput), [rawInput]);

  useEffect(() => {
    if (results) {
      resultsHeadingRef.current?.focus();
    }
  }, [results]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (parsedSerials.length === 0) {
      setError(MESSAGES.retailer.emptyError);
      return;
    }
    if (parsedSerials.length > MAX_SERIALS) {
      setError(MESSAGES.retailer.tooManyError(MAX_SERIALS));
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/verify/bulk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ serials: parsedSerials }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || MESSAGES.common.genericError);
        return;
      }

      setResults(data as BulkVerificationItem[]);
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
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="bulk-serials"
              className="block text-sm font-bold text-slate-900"
            >
              {MESSAGES.retailer.textareaLabel}
            </label>
            <span
              className={`text-sm font-semibold ${
                parsedSerials.length > MAX_SERIALS
                  ? "text-red-800"
                  : "text-slate-700"
              }`}
            >
              {MESSAGES.retailer.counterText(parsedSerials.length, MAX_SERIALS)}
            </span>
          </div>
          <p id="bulk-serials-hint" className="text-sm text-slate-700">
            {MESSAGES.retailer.textareaHint}
          </p>
          <textarea
            id="bulk-serials"
            name="serials"
            rows={6}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            aria-describedby="bulk-serials-hint"
            spellCheck={false}
            className="w-full rounded-md border border-slate-400 bg-white p-3 text-base font-mono text-slate-900"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] px-5 py-2.5 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800 disabled:opacity-60"
        >
          {submitting
            ? MESSAGES.retailer.submittingButton
            : MESSAGES.retailer.submitButton}
        </button>
      </form>

      {results && (
        <section
          aria-labelledby="bulk-results-heading"
          className="rounded-lg border border-slate-300 bg-white p-5 space-y-4"
        >
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {MESSAGES.retailer.resultsHeading(results.length)}
          </div>

          <div className="space-y-1">
            <h2
              id="bulk-results-heading"
              ref={resultsHeadingRef}
              tabIndex={-1}
              className="text-xl font-bold text-slate-900 focus:outline-none"
            >
              {MESSAGES.retailer.resultsHeading(results.length)}
            </h2>
            <p className="text-sm text-slate-700">
              {MESSAGES.retailer.readOnlyNote}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                {MESSAGES.retailer.tableCaption}
              </caption>
              <thead>
                <tr className="border-b-2 border-slate-300 text-slate-900">
                  <th scope="col" className="py-2.5 pr-3 font-bold">
                    {MESSAGES.retailer.columns.serial}
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-bold">
                    {MESSAGES.retailer.columns.status}
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-bold">
                    {MESSAGES.retailer.columns.productBatch}
                  </th>
                  <th scope="col" className="py-2.5 pr-3 font-bold">
                    {MESSAGES.retailer.columns.reason}
                  </th>
                  <th scope="col" className="py-2.5 font-bold">
                    {MESSAGES.retailer.columns.priorScans}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {results.map((item, idx) => (
                  <tr key={`${item.serial}-${idx}`} className="align-top">
                    <td className="py-3 pr-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {item.serial}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-bold ${
                          BADGE_CLASSES[item.status]
                        }`}
                      >
                        <StatusIcon status={item.status} className="w-4 h-4 shrink-0" />
                        {MESSAGES.result.statusLabels[item.status]}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-900">
                      {item.product ? (
                        <div>
                          <div className="font-medium">{item.product.name}</div>
                          {item.batch && (
                            <div className="text-xs font-mono text-slate-700">
                              {item.batch.batch_no}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-700">
                          {MESSAGES.retailer.noProductRecord}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-slate-800 min-w-[200px]">
                      {item.reasons.map((r) => r.message).join(" ")}
                    </td>
                    <td className="py-3 text-slate-900 whitespace-nowrap">
                      {item.scan ? item.scan.count : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
