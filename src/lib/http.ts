import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function badRequest(message: string, details?: unknown) {
  return NextResponse.json(
    details !== undefined ? { error: message, details } : { error: message },
    { status: 400 }
  );
}

export function zodErrorResponse(error: ZodError) {
  const issues = error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
  return badRequest("Invalid request payload", issues);
}

export async function parseJsonBody(request: Request): Promise<
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse }
> {
  try {
    const data = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: badRequest("Request body must be valid JSON"),
    };
  }
}
