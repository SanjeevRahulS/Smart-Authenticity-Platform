"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MESSAGES } from "@/lib/messages";

export function ReportFormClient({
  initialSerial = "",
  initialProduct = "",
}: {
  initialSerial?: string;
  initialProduct?: string;
}) {
  const [serial, setSerial] = useState(initialSerial);
  const [productText, setProductText] = useState(initialProduct);
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);

  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (createdId !== null) {
      successHeadingRef.current?.focus();
    }
  }, [createdId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedProduct = productText.trim();
    const trimmedNote = note.trim();

    if (!trimmedProduct) {
      setError(MESSAGES.report.productRequiredError);
      return;
    }
    if (!trimmedNote) {
      setError(MESSAGES.report.noteRequiredError);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload: {
        serial?: string;
        product_text: string;
        note: string;
        contact?: string;
      } = {
        product_text: trimmedProduct,
        note: trimmedNote,
      };
      if (serial.trim()) payload.serial = serial.trim();
      if (contact.trim()) payload.contact = contact.trim();

      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.status === 429) {
        setError(MESSAGES.report.rateLimitError);
        return;
      }
      if (!res.ok) {
        setError(data?.error || MESSAGES.common.genericError);
        return;
      }

      setCreatedId(Number(data.id));
    } catch {
      setError(MESSAGES.common.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  if (createdId !== null) {
    return (
      <section
        aria-labelledby="report-success-heading"
        className="rounded-lg border-2 border-emerald-700 bg-emerald-50 p-6 space-y-4 text-emerald-950"
      >
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {MESSAGES.report.successBody(createdId)}
        </div>
        <h2
          id="report-success-heading"
          ref={successHeadingRef}
          tabIndex={-1}
          className="text-xl font-bold focus:outline-none"
        >
          {MESSAGES.report.successHeading}
        </h2>
        <p className="text-base">{MESSAGES.report.successBody(createdId)}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setCreatedId(null);
              setNote("");
            }}
            className="min-h-[44px] px-4 py-2 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
          >
            {MESSAGES.report.submitAnother}
          </button>
          <Link
            href="/"
            className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
          >
            {MESSAGES.report.backHome}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-lg border border-slate-300 bg-white p-5 space-y-4"
    >
      <p className="text-sm text-slate-700">{MESSAGES.common.requiredNotice}</p>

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
          htmlFor="report-serial"
          className="block text-sm font-bold text-slate-900"
        >
          {MESSAGES.report.serialLabel} {MESSAGES.common.optionalSuffix}
        </label>
        <p id="report-serial-hint" className="text-sm text-slate-700">
          {MESSAGES.report.serialHint}
        </p>
        <input
          id="report-serial"
          name="serial"
          type="text"
          value={serial}
          onChange={(e) => setSerial(e.target.value)}
          aria-describedby="report-serial-hint"
          spellCheck={false}
          className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base font-mono text-slate-900"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="report-product"
          className="block text-sm font-bold text-slate-900"
        >
          {MESSAGES.report.productLabel}
        </label>
        <p id="report-product-hint" className="text-sm text-slate-700">
          {MESSAGES.report.productHint}
        </p>
        <input
          id="report-product"
          name="product_text"
          type="text"
          required
          value={productText}
          onChange={(e) => setProductText(e.target.value)}
          aria-describedby="report-product-hint"
          className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="report-note"
          className="block text-sm font-bold text-slate-900"
        >
          {MESSAGES.report.noteLabel}
        </label>
        <p id="report-note-hint" className="text-sm text-slate-700">
          {MESSAGES.report.noteHint}
        </p>
        <textarea
          id="report-note"
          name="note"
          rows={4}
          required
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-describedby="report-note-hint"
          className="w-full rounded-md border border-slate-400 bg-white p-3 text-base text-slate-900"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="report-contact"
          className="block text-sm font-bold text-slate-900"
        >
          {MESSAGES.report.contactLabel} {MESSAGES.common.optionalSuffix}
        </label>
        <p id="report-contact-hint" className="text-sm text-slate-700">
          {MESSAGES.report.contactHint}
        </p>
        <input
          id="report-contact"
          name="contact"
          type="text"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          aria-describedby="report-contact-hint"
          className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] px-5 py-2.5 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800 disabled:opacity-60"
      >
        {submitting
          ? MESSAGES.report.submittingButton
          : MESSAGES.report.submitButton}
      </button>
    </form>
  );
}
