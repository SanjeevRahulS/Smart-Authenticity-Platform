export type VerificationStatus = "Verified" | "Suspicious" | "Unverified";

export type ReasonCode =
  | "SIGNATURE_INVALID"
  | "SERIAL_NOT_FOUND"
  | "BATCH_RECALLED"
  | "EXPIRED"
  | "REPEATED_SCANS"
  | "RECORD_MATCH"
  | "PREVIOUSLY_SCANNED"
  | "BATCH_MISMATCH"
  | "BATCH_ONLY"
  | "NOT_FOUND";

export interface VerificationReason {
  code: ReasonCode;
  message: string;
}

export interface VerificationDecision {
  status: VerificationStatus;
  reasons: VerificationReason[];
}

export interface VerificationRuleInput {
  hasSignature: boolean;
  signatureValid: boolean;
  serialProvided: boolean;
  unitFound: boolean;
  batchNoProvided: boolean;
  batchMatchesSerial: boolean;
  batchExists: boolean;
  recalled: boolean;
  expiryDate: string | null;
  scanCountAfter: number;
  scanThreshold: number;
  todayIsoDate?: string;
}

const REASON_MESSAGES: Record<ReasonCode, string> = {
  SIGNATURE_INVALID:
    "The security signature on this QR code is invalid or may have been tampered with.",
  SERIAL_NOT_FOUND:
    "We could not find this serial number in the manufacturer registry. Please double-check the code or contact the manufacturer.",
  BATCH_RECALLED:
    "This product batch has been recalled by the manufacturer and should not be used.",
  EXPIRED:
    "This product batch has passed its expiration date.",
  REPEATED_SCANS:
    "This serial number has been scanned more times than expected, which may indicate a copied label.",
  RECORD_MATCH:
    "This product matches an authentic manufacturer record.",
  PREVIOUSLY_SCANNED:
    "Note: This code has been scanned before. If you are not the first person opening this package, inspect the seal carefully.",
  BATCH_MISMATCH:
    "The batch number entered does not match the batch registered for this serial number.",
  BATCH_ONLY:
    "This batch number is registered, but without a serial number we cannot confirm this individual unit.",
  NOT_FOUND:
    "No matching product or batch record was found for the details entered.",
};

function reason(code: ReasonCode): VerificationReason {
  return { code, message: REASON_MESSAGES[code] };
}

/**
 * Pure verification rule evaluator.
 * Evaluates in fixed priority order; first matching terminal rule wins.
 */
export function evaluateVerification(
  input: VerificationRuleInput
): VerificationDecision {
  const today = input.todayIsoDate ?? new Date().toISOString().slice(0, 10);

  // 1. Signature present and invalid -> Suspicious, SIGNATURE_INVALID
  if (input.hasSignature && !input.signatureValid) {
    return { status: "Suspicious", reasons: [reason("SIGNATURE_INVALID")] };
  }

  // Manual entry with no serial provided
  if (!input.serialProvided) {
    if (input.batchNoProvided && input.batchExists) {
      return { status: "Unverified", reasons: [reason("BATCH_ONLY")] };
    }
    return { status: "Unverified", reasons: [reason("NOT_FOUND")] };
  }

  // 2. Serial not found -> Unverified, SERIAL_NOT_FOUND
  if (!input.unitFound) {
    return { status: "Unverified", reasons: [reason("SERIAL_NOT_FOUND")] };
  }

  // Manual entry mismatch when both serial and batch_no are provided
  if (!input.hasSignature && input.batchNoProvided && !input.batchMatchesSerial) {
    return { status: "Suspicious", reasons: [reason("BATCH_MISMATCH")] };
  }

  // 3. Batch recalled -> Suspicious, BATCH_RECALLED
  if (input.recalled) {
    return { status: "Suspicious", reasons: [reason("BATCH_RECALLED")] };
  }

  // 4. Expiry date passed -> Suspicious, EXPIRED
  if (input.expiryDate !== null && input.expiryDate < today) {
    return { status: "Suspicious", reasons: [reason("EXPIRED")] };
  }

  // 5. scan_count after this scan > SCAN_THRESHOLD -> Suspicious, REPEATED_SCANS
  if (input.scanCountAfter > input.scanThreshold) {
    return { status: "Suspicious", reasons: [reason("REPEATED_SCANS")] };
  }

  // 6. scan_count after this scan is 2..SCAN_THRESHOLD -> Verified, RECORD_MATCH + PREVIOUSLY_SCANNED
  if (
    input.scanCountAfter >= 2 &&
    input.scanCountAfter <= input.scanThreshold
  ) {
    return {
      status: "Verified",
      reasons: [reason("RECORD_MATCH"), reason("PREVIOUSLY_SCANNED")],
    };
  }

  // 7. Otherwise -> Verified, RECORD_MATCH
  return { status: "Verified", reasons: [reason("RECORD_MATCH")] };
}
