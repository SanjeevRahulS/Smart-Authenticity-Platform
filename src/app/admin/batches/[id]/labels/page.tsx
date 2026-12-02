import Link from "next/link";
import QRCode from "qrcode";
import { PrintButton } from "@/components/PrintButton";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { buildQrUrl } from "@/lib/crypto";
import { ensureDb } from "@/lib/db";
import { MESSAGES } from "@/lib/messages";

export const dynamic = "force-dynamic";

export default async function BatchLabelsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return (
      <section className="rounded-lg border-2 border-red-700 bg-red-50 p-6 space-y-4 text-red-900">
        <h1 className="text-xl font-bold">{MESSAGES.admin.heading}</h1>
        <p>Unauthorized. Please sign in on the admin portal first.</p>
        <Link
          href="/admin"
          className="min-h-[44px] px-4 py-2 inline-flex items-center rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
        >
          {MESSAGES.admin.labelsPage.backToAdmin}
        </Link>
      </section>
    );
  }

  const { id } = await params;
  const batchId = Number.parseInt(id, 10);
  if (!Number.isFinite(batchId) || batchId < 1 || String(batchId) !== id) {
    return (
      <section className="space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Invalid batch id</h1>
        <Link
          href="/admin"
          className="min-h-[44px] px-4 py-2 inline-flex items-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
        >
          {MESSAGES.admin.labelsPage.backToAdmin}
        </Link>
      </section>
    );
  }

  const db = await ensureDb();
  const batchRs = await db.execute({
    sql: `
      SELECT b.id, b.batch_no, p.name AS product_name
      FROM batches b
      JOIN products p ON p.id = b.product_id
      WHERE b.id = ?
      LIMIT 1
    `,
    args: [batchId],
  });

  if (batchRs.rows.length === 0) {
    return (
      <section className="space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Batch not found</h1>
        <Link
          href="/admin"
          className="min-h-[44px] px-4 py-2 inline-flex items-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
        >
          {MESSAGES.admin.labelsPage.backToAdmin}
        </Link>
      </section>
    );
  }

  const batch = batchRs.rows[0];
  const unitsRs = await db.execute({
    sql: `SELECT serial FROM units WHERE batch_id = ? ORDER BY serial ASC`,
    args: [batchId],
  });

  const labels = await Promise.all(
    unitsRs.rows.map(async (row) => {
      const serial = String(row.serial);
      const url = buildQrUrl(serial);
      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 160,
        margin: 1,
        errorCorrectionLevel: "M",
      });
      return { serial, qrDataUrl };
    })
  );

  return (
    <div className="space-y-6">
      <style>{`
        .label-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: 12px;
        }
        .label-cell {
          border: 1px solid #94a3b8;
          background: #ffffff;
          padding: 10px;
          text-align: center;
          break-inside: avoid;
        }
        .label-img {
          margin: 0 auto;
          display: block;
        }
        .label-serial {
          font-family: monospace;
          font-size: 13px;
          font-weight: 700;
          color: #0f172a;
          margin-top: 6px;
        }
        @media print {
          header, footer, .no-print {
            display: none !important;
          }
          .label-grid {
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
          }
        }
      `}</style>

      <div className="no-print space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Batch Labels: {String(batch.product_name)} ({String(batch.batch_no)})
            </h1>
            <p className="text-sm text-slate-700">
              Total units: {labels.length}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <PrintButton />
            <Link
              href="/admin"
              className="min-h-[44px] px-4 py-2 inline-flex items-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
            >
              {MESSAGES.admin.labelsPage.backToAdmin}
            </Link>
          </div>
        </div>
      </div>

      <div className="label-grid">
        {labels.map((label) => (
          <div key={label.serial} className="label-cell">
            <img
              src={label.qrDataUrl}
              alt={`QR code for ${label.serial}`}
              width={140}
              height={140}
              className="label-img"
            />
            <div className="label-serial">{label.serial}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
