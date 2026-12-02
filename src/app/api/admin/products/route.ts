import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { ensureDb } from "@/lib/db";
import { parseJsonBody, zodErrorResponse } from "@/lib/http";

const createProductSchema = z.object({
  manufacturer_id: z.number().int().positive(),
  name: z.string().trim().min(1).max(200),
  category: z.enum(["medicine", "branded"]),
});

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const db = await ensureDb();
  const rs = await db.execute(`
    SELECT p.id, p.manufacturer_id, p.name, p.category, m.name AS manufacturer_name
    FROM products p
    JOIN manufacturers m ON m.id = p.manufacturer_id
    ORDER BY p.id DESC
  `);

  return NextResponse.json({
    products: rs.rows.map((r) => ({
      id: Number(r.id),
      manufacturer_id: Number(r.manufacturer_id),
      name: String(r.name),
      category: String(r.category),
      manufacturer_name: String(r.manufacturer_name),
    })),
  });
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createProductSchema.safeParse(body.data);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const db = await ensureDb();
  const mfgCheck = await db.execute({
    sql: `SELECT id FROM manufacturers WHERE id = ? LIMIT 1`,
    args: [parsed.data.manufacturer_id],
  });
  if (mfgCheck.rows.length === 0) {
    return NextResponse.json(
      { error: "Manufacturer not found" },
      { status: 404 }
    );
  }

  const rs = await db.execute({
    sql: `INSERT INTO products (manufacturer_id, name, category) VALUES (?, ?, ?)`,
    args: [parsed.data.manufacturer_id, parsed.data.name, parsed.data.category],
  });

  return NextResponse.json(
    {
      id: Number(rs.lastInsertRowid),
      manufacturer_id: parsed.data.manufacturer_id,
      name: parsed.data.name,
      category: parsed.data.category,
    },
    { status: 201 }
  );
}
