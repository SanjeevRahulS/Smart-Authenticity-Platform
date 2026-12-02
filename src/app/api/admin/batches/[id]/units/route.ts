import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { buildQrUrl, generateSerial } from "@/lib/crypto";
import { ensureDb } from "@/lib/db";
import { badRequest, parseJsonBody, zodErrorResponse } from "@/lib/http";

const generateUnitsSchema = z.object({
  count: z.number().int().min(1).max(500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  const batchId = Number.parseInt(id, 10);
  if (!Number.isFinite(batchId) || batchId < 1 || String(batchId) !== id) {
    return badRequest("Invalid batch id");
  }

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = generateUnitsSchema.safeParse(body.data);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const db = await ensureDb();
  const batchCheck = await db.execute({
    sql: `SELECT id FROM batches WHERE id = ? LIMIT 1`,
    args: [batchId],
  });
  if (batchCheck.rows.length === 0) {
    return NextResponse.json({ error: "Batch not found" }, { status: 404 });
  }

  const createdUnits: { serial: string; url: string }[] = [];
  const seenInBatch = new Set<string>();

  const tx = await db.transaction("write");
  try {
    for (let i = 0; i < parsed.data.count; i++) {
      let inserted = false;
      for (let attempt = 0; attempt < 10; attempt++) {
        const serial = generateSerial();
        if (seenInBatch.has(serial)) continue;
        try {
          await tx.execute({
            sql: `INSERT INTO units (serial, batch_id, scan_count) VALUES (?, ?, 0)`,
            args: [serial, batchId],
          });
          seenInBatch.add(serial);
          createdUnits.push({ serial, url: buildQrUrl(serial) });
          inserted = true;
          break;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "";
          if (!msg.includes("UNIQUE constraint failed")) {
            throw err;
          }
        }
      }
      if (!inserted) {
        throw new Error("Failed to generate unique serial after retries");
      }
    }
    await tx.commit();
  } catch (err) {
    await tx.rollback();
    throw err;
  } finally {
    tx.close();
  }

  return NextResponse.json(
    {
      batch_id: batchId,
      count: createdUnits.length,
      units: createdUnits,
    },
    { status: 201 }
  );
}
