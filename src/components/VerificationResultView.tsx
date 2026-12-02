"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { StatusIcon } from "@/components/StatusIcon";
import { MESSAGES } from "@/lib/messages";
import type { VerificationResponse, VerificationStatus } from "@/lib/types";

const STATUS_STYLES: Record<
  VerificationStatus,
  { banner: string; badge: string; border: string }
> = {
  Verified: {
    banner: "bg-emerald-50 text-emerald-900 border-emerald-700",
    badge: "bg-emerald-800 text-white",
    border: "border-emerald-700",
  },
  Unverified: {
    banner: "bg-amber-50 text-amber-900 border-amber-700",
    badge: "bg-amber-800 text-white",
    border: "border-amber-700",
  },
  Suspicious: {
    banner: "bg-red-50 text-red-900 border-red-700",
    badge: "bg-red-800 text-white",
    border: "border-red-700",
  },
};

function formatDateTime(iso: string | null): string {
  if (!iso) return MESSAGES.result.fields.notRecorded;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function VerificationResultView({
  result,
  queriedSerial,
  headingLevel = "h1",
  secondaryActionHref,
  secondaryActionLabel,
}: {
  result: VerificationResponse;
  queriedSerial?: string | null;
  headingLevel?: "h1" | "h2";
  secondaryActionHref?: string;
  secondaryActionLabel?: string;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [result]);

  const style = STATUS_STYLES[result.status];
  const primaryReason = result.reasons[0]?.message ?? "";
  const statusLabel = MESSAGES.result.statusLabels[result.status];
  const bannerHeadline = MESSAGES.result.bannerHeadlines[result.status];
  const HeadingTag = headingLevel;

  const reportParams = new URLSearchParams();
  if (queriedSerial) reportParams.set("serial", queriedSerial);
  if (result.product?.name) reportParams.set("product", result.product.name);
  const reportHref = reportParams.toString()
    ? `/report?${reportParams.toString()}`
    : "/report";

  const checkParams = new URLSearchParams();
  if (queriedSerial) checkParams.set("serial", queriedSerial);
  const manualCheckHref = checkParams.toString()
    ? `/check?${checkParams.toString()}`
    : "/check";

  return (
    <section aria-labelledby="verification-result-heading" className="space-y-6">
      {/* Screen-reader live announcement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {MESSAGES.result.liveAnnouncement(result.status, primaryReason)}
      </div>

      {/* Top Status Banner */}
      <div className={`rounded-lg border-2 p-5 ${style.banner}`}>
        <div className="flex items-start gap-4">
          <StatusIcon status={result.status} className="w-10 h-10 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 space-y-1">
            <span
              className={`inline-block rounded px-2.5 py-0.5 text-sm font-bold uppercase tracking-wide ${style.badge}`}
            >
              {statusLabel}
            </span>
            <HeadingTag
              id="verification-result-heading"
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl font-bold leading-tight focus:outline-none"
            >
              {statusLabel}: {bannerHeadline}
            </HeadingTag>
          </div>
        </div>
      </div>

      {/* Plain-language reason list */}
      <div className="rounded-lg border border-slate-300 bg-white p-5 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          {MESSAGES.result.whyHeading}
        </h2>
        <ul className="space-y-2 list-disc pl-5 text-slate-900">
          {result.reasons.map((item) => (
            <li key={item.code} className="text-base">
              {item.message}
            </li>
          ))}
        </ul>

        {result.status === "Verified" && (
          <p className="rounded bg-emerald-50 border border-emerald-700 p-3 text-sm text-emerald-900">
            {MESSAGES.result.verifiedNote}
          </p>
        )}

        {result.status === "Unverified" && (
          <p className="rounded bg-amber-50 border border-amber-700 p-3 text-sm text-amber-900">
            {MESSAGES.result.unverifiedNote}
          </p>
        )}

        {result.status === "Suspicious" && (
          <p className="rounded bg-red-50 border border-red-700 p-3 text-sm font-medium text-red-900">
            {MESSAGES.result.suspiciousGuidance}
          </p>
        )}
      </div>

      {/* Product, Batch, Manufacturer, Scan History */}
      {(result.product || result.batch || result.manufacturer || result.scan) && (
        <div className="rounded-lg border border-slate-300 bg-white p-5 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            {MESSAGES.result.detailsHeading}
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {result.product && (
              <>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.product}
                  </dt>
                  <dd className="text-slate-900 text-base font-medium">
                    {result.product.name}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.category}
                  </dt>
                  <dd className="text-slate-900 text-base">
                    {result.product.category === "medicine"
                      ? MESSAGES.result.fields.categoryMedicine
                      : MESSAGES.result.fields.categoryBranded}
                  </dd>
                </div>
              </>
            )}

            {result.batch && (
              <>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.batchNo}
                  </dt>
                  <dd className="text-slate-900 font-mono text-base">
                    {result.batch.batch_no}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.origin}
                  </dt>
                  <dd className="text-slate-900 text-base">
                    {result.batch.origin}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.mfgDate}
                  </dt>
                  <dd className="text-slate-900 text-base">
                    {result.batch.mfg_date}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.expiryDate}
                  </dt>
                  <dd className="text-slate-900 text-base">
                    {result.batch.expiry_date}
                  </dd>
                </div>
              </>
            )}

            {result.manufacturer && (
              <>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.manufacturer}
                  </dt>
                  <dd className="text-slate-900 text-base">
                    {result.manufacturer.name}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.contactEmail}
                  </dt>
                  <dd className="text-slate-900 text-base break-all">
                    {result.manufacturer.contact_email}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.contactPhone}
                  </dt>
                  <dd className="text-slate-900 text-base">
                    {result.manufacturer.contact_phone}
                  </dd>
                </div>
              </>
            )}

            {result.scan && (
              <>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.scanCount}
                  </dt>
                  <dd className="text-slate-900 text-base font-medium">
                    {result.scan.count}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">
                    {MESSAGES.result.fields.firstScannedAt}
                  </dt>
                  <dd className="text-slate-900 text-base">
                    {formatDateTime(result.scan.firstAt)}
                  </dd>
                </div>
              </>
            )}
          </dl>
        </div>
      )}

      {/* Actions by status */}
      <div className="rounded-lg border border-slate-300 bg-white p-5 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          {MESSAGES.result.actionsHeading}
        </h2>
        <div className="flex flex-wrap gap-3">
          {result.status === "Suspicious" && (
            <>
              <Link
                href={reportHref}
                className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
              >
                {MESSAGES.result.actions.reportProduct}
              </Link>
              {result.manufacturer?.contact_email && (
                <a
                  href={`mailto:${result.manufacturer.contact_email}`}
                  className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
                >
                  {MESSAGES.result.actions.contactEmail}
                </a>
              )}
              {result.manufacturer?.contact_phone && (
                <a
                  href={`tel:${result.manufacturer.contact_phone}`}
                  className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
                >
                  {MESSAGES.result.actions.contactPhone}
                </a>
              )}
            </>
          )}

          {result.status === "Unverified" && (
            <>
              <Link
                href={manualCheckHref}
                className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
              >
                {MESSAGES.result.actions.manualEntry}
              </Link>
              <Link
                href={reportHref}
                className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
              >
                {MESSAGES.result.actions.reportProduct}
              </Link>
            </>
          )}

          {secondaryActionHref && secondaryActionLabel ? (
            <Link
              href={secondaryActionHref}
              className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
            >
              {secondaryActionLabel}
            </Link>
          ) : (
            <Link
              href="/scan"
              className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
            >
              {MESSAGES.result.actions.scanAnother}
            </Link>
          )}
        </div>
      </div>

      <p className="text-sm text-slate-700">{MESSAGES.common.footerNote}</p>
    </section>
  );
}
