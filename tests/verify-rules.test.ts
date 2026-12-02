import { describe, expect, it } from "vitest";
import {
  evaluateVerification,
  type VerificationRuleInput,
} from "@/lib/verify-rules";

const TODAY = "2026-12-02";

function baseInput(
  overrides: Partial<VerificationRuleInput> = {}
): VerificationRuleInput {
  return {
    hasSignature: true,
    signatureValid: true,
    serialProvided: true,
    unitFound: true,
    batchNoProvided: false,
    batchMatchesSerial: true,
    batchExists: true,
    recalled: false,
    expiryDate: "2028-01-01",
    scanCountAfter: 1,
    scanThreshold: 3,
    todayIsoDate: TODAY,
    ...overrides,
  };
}

describe("verification rules engine", () => {
  it("covers every reason code accurately", () => {
    // 1. SIGNATURE_INVALID
    expect(
      evaluateVerification(baseInput({ hasSignature: true, signatureValid: false }))
    ).toMatchObject({
      status: "Suspicious",
      reasons: [{ code: "SIGNATURE_INVALID" }],
    });

    // 2. SERIAL_NOT_FOUND
    expect(
      evaluateVerification(baseInput({ unitFound: false }))
    ).toMatchObject({
      status: "Unverified",
      reasons: [{ code: "SERIAL_NOT_FOUND" }],
    });

    // 3. BATCH_RECALLED
    expect(
      evaluateVerification(baseInput({ recalled: true }))
    ).toMatchObject({
      status: "Suspicious",
      reasons: [{ code: "BATCH_RECALLED" }],
    });

    // 4. EXPIRED
    expect(
      evaluateVerification(baseInput({ expiryDate: "2026-12-01" }))
    ).toMatchObject({
      status: "Suspicious",
      reasons: [{ code: "EXPIRED" }],
    });

    // Expiry date equal to today is not yet expired
    expect(
      evaluateVerification(baseInput({ expiryDate: TODAY }))
    ).toMatchObject({
      status: "Verified",
      reasons: [{ code: "RECORD_MATCH" }],
    });

    // 5. REPEATED_SCANS
    expect(
      evaluateVerification(baseInput({ scanCountAfter: 4, scanThreshold: 3 }))
    ).toMatchObject({
      status: "Suspicious",
      reasons: [{ code: "REPEATED_SCANS" }],
    });

    // 6. RECORD_MATCH + PREVIOUSLY_SCANNED (2..SCAN_THRESHOLD)
    expect(
      evaluateVerification(baseInput({ scanCountAfter: 2, scanThreshold: 3 }))
    ).toMatchObject({
      status: "Verified",
      reasons: [{ code: "RECORD_MATCH" }, { code: "PREVIOUSLY_SCANNED" }],
    });
    expect(
      evaluateVerification(baseInput({ scanCountAfter: 3, scanThreshold: 3 }))
    ).toMatchObject({
      status: "Verified",
      reasons: [{ code: "RECORD_MATCH" }, { code: "PREVIOUSLY_SCANNED" }],
    });

    // 7. RECORD_MATCH (first scan)
    expect(
      evaluateVerification(baseInput({ scanCountAfter: 1, scanThreshold: 3 }))
    ).toMatchObject({
      status: "Verified",
      reasons: [{ code: "RECORD_MATCH" }],
    });

    // Manual: BATCH_MISMATCH
    expect(
      evaluateVerification(
        baseInput({
          hasSignature: false,
          signatureValid: false,
          batchNoProvided: true,
          batchMatchesSerial: false,
        })
      )
    ).toMatchObject({
      status: "Suspicious",
      reasons: [{ code: "BATCH_MISMATCH" }],
    });

    // Manual: BATCH_ONLY
    expect(
      evaluateVerification(
        baseInput({
          hasSignature: false,
          signatureValid: false,
          serialProvided: false,
          unitFound: false,
          batchNoProvided: true,
          batchExists: true,
        })
      )
    ).toMatchObject({
      status: "Unverified",
      reasons: [{ code: "BATCH_ONLY" }],
    });

    // Manual: NOT_FOUND
    expect(
      evaluateVerification(
        baseInput({
          hasSignature: false,
          signatureValid: false,
          serialProvided: false,
          unitFound: false,
          batchNoProvided: true,
          batchExists: false,
        })
      )
    ).toMatchObject({
      status: "Unverified",
      reasons: [{ code: "NOT_FOUND" }],
    });
  });

  it("enforces strict rule precedence (first match wins)", () => {
    // Rule 1 (SIGNATURE_INVALID) beats unknown serial, recalled, expired, repeated scans
    expect(
      evaluateVerification(
        baseInput({
          hasSignature: true,
          signatureValid: false,
          unitFound: false,
          recalled: true,
          expiryDate: "2020-01-01",
          scanCountAfter: 99,
        })
      ).reasons.map((r) => r.code)
    ).toEqual(["SIGNATURE_INVALID"]);

    // Rule 2 (SERIAL_NOT_FOUND) beats recalled, expired, repeated scans
    expect(
      evaluateVerification(
        baseInput({
          hasSignature: true,
          signatureValid: true,
          unitFound: false,
          recalled: true,
          expiryDate: "2020-01-01",
          scanCountAfter: 99,
        })
      ).reasons.map((r) => r.code)
    ).toEqual(["SERIAL_NOT_FOUND"]);

    // Manual BATCH_MISMATCH beats recalled, expired, repeated scans
    expect(
      evaluateVerification(
        baseInput({
          hasSignature: false,
          signatureValid: false,
          batchNoProvided: true,
          batchMatchesSerial: false,
          recalled: true,
          expiryDate: "2020-01-01",
          scanCountAfter: 99,
        })
      ).reasons.map((r) => r.code)
    ).toEqual(["BATCH_MISMATCH"]);

    // Rule 3 (BATCH_RECALLED) beats EXPIRED and REPEATED_SCANS
    expect(
      evaluateVerification(
        baseInput({
          recalled: true,
          expiryDate: "2020-01-01",
          scanCountAfter: 99,
        })
      ).reasons.map((r) => r.code)
    ).toEqual(["BATCH_RECALLED"]);

    // Rule 4 (EXPIRED) beats REPEATED_SCANS
    expect(
      evaluateVerification(
        baseInput({
          recalled: false,
          expiryDate: "2020-01-01",
          scanCountAfter: 99,
        })
      ).reasons.map((r) => r.code)
    ).toEqual(["EXPIRED"]);

    // Rule 5 (REPEATED_SCANS) beats PREVIOUSLY_SCANNED and RECORD_MATCH
    expect(
      evaluateVerification(
        baseInput({
          recalled: false,
          expiryDate: "2028-01-01",
          scanCountAfter: 4,
          scanThreshold: 3,
        })
      ).reasons.map((r) => r.code)
    ).toEqual(["REPEATED_SCANS"]);
  });

  it("applies rules 2-7 for manual entry when serial and batch_no match", () => {
    const decision = evaluateVerification(
      baseInput({
        hasSignature: false,
        signatureValid: false,
        batchNoProvided: true,
        batchMatchesSerial: true,
        scanCountAfter: 2,
        scanThreshold: 3,
      })
    );
    expect(decision.status).toBe("Verified");
    expect(decision.reasons.map((r) => r.code)).toEqual([
      "RECORD_MATCH",
      "PREVIOUSLY_SCANNED",
    ]);
  });

  it("never describes Unverified results as fake", () => {
    const unverifiedCases = [
      baseInput({ unitFound: false }),
      baseInput({
        hasSignature: false,
        serialProvided: false,
        unitFound: false,
        batchNoProvided: true,
        batchExists: true,
      }),
      baseInput({
        hasSignature: false,
        serialProvided: false,
        unitFound: false,
        batchNoProvided: true,
        batchExists: false,
      }),
    ];

    for (const c of unverifiedCases) {
      const res = evaluateVerification(c);
      expect(res.status).toBe("Unverified");
      for (const r of res.reasons) {
        expect(r.message.toLowerCase()).not.toContain("fake");
        expect(r.message.trim().length).toBeGreaterThan(10);
      }
    }
  });
});
