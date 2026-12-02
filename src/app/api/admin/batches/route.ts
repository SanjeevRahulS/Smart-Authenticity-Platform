import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { ensureDb } from "@/lib/db";
import { parseJsonBody, zodErrorResponse } from "@/lib/http";

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
  .refine((val) => !Number.isNaN(Date.parse(`${val}T00:00:00Z`)), {
    message: "Invalid calendar date",
  });

const createBatchSchema = z.object({
  product_id: z.number().int().positive(),
  batch_no: z.string().trim().min(1).max(64),
  mfg_date: isoDateSchema,
  expiry_date: isoDateSchema,
  origin: z.string().trim().min(1).max(200),
  recalled: z.boolean().optional().default(false),
});

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const db = await ensureDb();
  const rs = await db.execute(`
    SELECT
      b.id,
      b.product_id,
      b.batch_no,
      b.mfg_date,
      b.expiry_date,
      b.origin,
      b.recalled,
      p.name AS product_name,
      p.category AS product_category,
      COUNT(u.serial) AS unit_count
    FROM batches b
    JOIN products p ON p.id = b.product_id
    LEFT JOIN units u ON u.batch_id = b.id
    GROUP BY b.id
    ORDER BY b.id DESC
  `);

  return NextResponse.json({
    batches: rs.rows.map((r) => ({
      id: Number(r.id),
      product_id: Number(r.product_id),
      batch_no: String(r.batch_no),
      mfg_date: String(r.mfg_date),
      expiry_date: String(r.expiry_date),
      origin: String(r.origin),
      recalled: Number(r.recalled) === 1,
      product_name: String(r.product_name),
      product_category: String(r.product_category),
      unit_count: Number(r.unit_count),
    })),
  });
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createBatchSchema.safeParse(body.data);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const db = await ensureDb();
  const productCheck = await db.execute({
    sql: `SELECT id FROM products WHERE id = ? LIMIT 1`,
    args: [parsed.data.product_id],
  });
  if (productCheck.rows.length === 0) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  try {
    const rs = await db.execute({
      sql: `
        INSERT INTO batches (product_id, batch_no, mfg_date, expiry_date, origin, recalled)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      args: [
        parsed.data.product_id,
        parsed.data.batch_no,
        parsed.data.mfg_date,
        parsed.data.expiry_date,
        parsed.data.origin,
        parsed.data.recalled ? 1 : 0,
      ],
    });

    return NextResponse.json(
      {
        id: Number(rs.lastInsertRowid),
        product_id: parsed.data.product_id,
        batch_no: parsed.data.batch_no,
        mfg_date: parsed.data.mfg_date,
        expiry_date: parsed.data.expiry_date,
        origin: parsed.data.origin,
        recalled: parsed.data.recalled,
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE constraint failed")) {
      return NextResponse.json(
        { error: "Batch number already exists for this product" },
        { status: 409 }
      );
    }
    throw err;
  }
}
