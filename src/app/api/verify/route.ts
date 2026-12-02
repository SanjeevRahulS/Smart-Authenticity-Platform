import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, zodErrorResponse } from "@/lib/http";
import { verifySingleAndRecord } from "@/lib/verify-service";

const verifySchema = z
  .object({
    token: z.string().trim().min(1).max(512).optional(),
    serial: z.string().trim().min(1).max(64).optional(),
    batch_no: z.string().trim().min(1).max(64).optional(),
  })
  .refine((v) => Boolean(v.token || v.serial || v.batch_no), {
    message: "Provide at least one of token, serial, or batch_no",
  });

export async function POST(request: Request) {
  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = verifySchema.safeParse(body.data);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const result = await verifySingleAndRecord(parsed.data);
  return NextResponse.json(result);
}
