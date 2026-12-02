import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { ensureDb } from "@/lib/db";
import { badRequest, parseJsonBody, zodErrorResponse } from "@/lib/http";

const updateBatchSchema = z.object({
  recalled: z.boolean(),
});

export async function PATCH(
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

  const parsed = updateBatchSchema.safeParse(body.data);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const db = await ensureDb();
  const rs = await db.execute({
    sql: `UPDATE batches SET recalled = ? WHERE id = ?`,
    args: [parsed.data.recalled ? 1 : 0, batchId],
  });

  if (rs.rowsAffected === 0) {
    return NextResponse.json({ error: "Batch not found" }, { status: 404 });
  }

  return NextResponse.json({ id: batchId, recalled: parsed.data.recalled });
}
