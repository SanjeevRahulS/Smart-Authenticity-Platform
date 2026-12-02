import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeSerial } from "@/lib/crypto";
import { ensureDb } from "@/lib/db";
import { parseJsonBody, zodErrorResponse } from "@/lib/http";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const createReportSchema = z.object({
  serial: z.string().trim().max(64).optional().nullable(),
  product_text: z.string().trim().min(1).max(200),
  note: z.string().trim().min(1).max(2000),
  contact: z.string().trim().max(200).optional().nullable(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`reports:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many reports submitted. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = createReportSchema.safeParse(body.data);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const serial = parsed.data.serial
    ? normalizeSerial(parsed.data.serial)
    : null;
  const contact = parsed.data.contact?.trim() ? parsed.data.contact.trim() : null;
  const createdAt = new Date().toISOString();

  const db = await ensureDb();
  const rs = await db.execute({
    sql: `
      INSERT INTO reports (serial, product_text, note, contact, status, created_at)
      VALUES (?, ?, ?, ?, 'open', ?)
    `,
    args: [
      serial && serial.length > 0 ? serial : null,
      parsed.data.product_text,
      parsed.data.note,
      contact,
      createdAt,
    ],
  });

  return NextResponse.json(
    {
      id: Number(rs.lastInsertRowid),
      serial: serial && serial.length > 0 ? serial : null,
      product_text: parsed.data.product_text,
      note: parsed.data.note,
      contact,
      status: "open",
      created_at: createdAt,
    },
    { status: 201 }
  );
}
