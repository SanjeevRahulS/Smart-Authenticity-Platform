import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { ensureDb } from "@/lib/db";
import { badRequest, parseJsonBody, zodErrorResponse } from "@/lib/http";

const statusSchema = z.enum(["open", "reviewed", "closed"]);

const patchReportSchema = z.object({
  id: z.number().int().positive(),
  status: statusSchema,
});

export async function GET(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status");

  if (statusParam !== null) {
    const parsedStatus = statusSchema.safeParse(statusParam);
    if (!parsedStatus.success) {
      return badRequest("Invalid status filter");
    }
  }

  const db = await ensureDb();
  const rs = statusParam
    ? await db.execute({
        sql: `
          SELECT id, serial, product_text, note, contact, status, created_at
          FROM reports
          WHERE status = ?
          ORDER BY id DESC
        `,
        args: [statusParam],
      })
    : await db.execute(`
        SELECT id, serial, product_text, note, contact, status, created_at
        FROM reports
        ORDER BY id DESC
      `);

  return NextResponse.json({
    reports: rs.rows.map((r) => ({
      id: Number(r.id),
      serial: r.serial === null ? null : String(r.serial),
      product_text: String(r.product_text),
      note: String(r.note),
      contact: r.contact === null ? null : String(r.contact),
      status: String(r.status),
      created_at: String(r.created_at),
    })),
  });
}

export async function PATCH(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = patchReportSchema.safeParse(body.data);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const db = await ensureDb();
  const rs = await db.execute({
    sql: `UPDATE reports SET status = ? WHERE id = ?`,
    args: [parsed.data.status, parsed.data.id],
  });

  if (rs.rowsAffected === 0) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: parsed.data.id,
    status: parsed.data.status,
  });
}
