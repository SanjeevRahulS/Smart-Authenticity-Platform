import { describe, expect, it } from "vitest";
import {
  buildQrUrl,
  CROCKFORD_ALPHABET,
  generateSerial,
  parseVerificationInput,
  SERIAL_LENGTH,
  signSerial,
  verifySignature,
} from "@/lib/crypto";

const TEST_SECRET = "unit-test-signing-secret-do-not-use-in-prod";

describe("anti-clone cryptography", () => {
  it("generates 12-character Crockford Base32 serials", () => {
    const alphabetSet = new Set(CROCKFORD_ALPHABET.split(""));
    for (let i = 0; i < 50; i++) {
      const serial = generateSerial();
      expect(serial).toHaveLength(SERIAL_LENGTH);
      for (const ch of serial) {
        expect(alphabetSet.has(ch)).toBe(true);
      }
      expect(serial).not.toMatch(/[ILOU]/);
    }
  });

  it("passes signature round-trip and normalizes serial casing", () => {
    const serial = generateSerial();
    const sig = signSerial(serial, TEST_SECRET);

    expect(sig).toMatch(/^[A-Za-z0-9_-]{14}$/);
    expect(verifySignature(serial, sig, TEST_SECRET)).toBe(true);
    expect(verifySignature(serial.toLowerCase(), sig, TEST_SECRET)).toBe(true);
  });

  it("rejects tampered signatures, modified serials, and wrong secrets", () => {
    const serial = "9F3K2M7P8Q4R";
    const sig = signSerial(serial, TEST_SECRET);

    const flippedChar = sig[0] === "A" ? "B" : "A";
    const tamperedSig = `${flippedChar}${sig.slice(1)}`;

    expect(verifySignature(serial, tamperedSig, TEST_SECRET)).toBe(false);
    expect(verifySignature("9F3K2M7P8Q4S", sig, TEST_SECRET)).toBe(false);
    expect(verifySignature(serial, sig, "different-secret")).toBe(false);
    expect(verifySignature(serial, sig.slice(0, 10), TEST_SECRET)).toBe(false);
    expect(verifySignature(serial, `${sig}!`, TEST_SECRET)).toBe(false);
  });

  it("parses full QR URLs, bare tokens, and manual inputs", () => {
    const serial = "9F3K2M7P8Q4R";
    const url = buildQrUrl(serial, "https://verify.example.com", TEST_SECRET);

    const fromUrl = parseVerificationInput({ token: url });
    expect(fromUrl.serial).toBe(serial);
    expect(fromUrl.hasSignature).toBe(true);
    expect(
      verifySignature(fromUrl.serial!, fromUrl.signature!, TEST_SECRET)
    ).toBe(true);

    const fromManual = parseVerificationInput({
      serial: " 9f3k-2m7p-8q4r ",
      batch_no: " AMX-2026-01 ",
    });
    expect(fromManual).toEqual({
      serial: "9F3K2M7P8Q4R",
      signature: null,
      hasSignature: false,
      batchNo: "AMX-2026-01",
    });
  });
});
