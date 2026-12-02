import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, zodErrorResponse } from "@/lib/http";
import { verifyBulkReadOnly } from "@/lib/verify-service";

const bulkVerifySchema = z.object({
  serials: z
    .array(z.string().trim().min(1).max(64))
    .min(1, "Provide at least 1 serial")
    .max(50, "Cannot verify more than 50 serials per request"),
});

export async function POST(request: Request) {
  const body = await parseJsonBody(request);
  if (!body.ok) return body.response;

  const parsed = bulkVerifySchema.safeParse(body.data);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const results = await verifyBulkReadOnly(parsed.data.serials);
  return NextResponse.json(results);
}
