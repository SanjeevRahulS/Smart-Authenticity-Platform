import crypto from "node:crypto";
import {
  buildQrUrlWithSecret,
  computeSignatureBuffer,
  CROCKFORD_ALPHABET,
  generateSerial,
  normalizeSerial,
  SERIAL_LENGTH,
  SIGNATURE_BYTES,
  signSerialWithSecret,
} from "./crypto-core.mjs";
import { getBaseUrl, getQrSigningSecret } from "./env";

export {
  CROCKFORD_ALPHABET,
  generateSerial,
  normalizeSerial,
  SERIAL_LENGTH,
  SIGNATURE_BYTES,
};

export function signSerial(serial: string, secret?: string): string {
  return signSerialWithSecret(serial, secret ?? getQrSigningSecret());
}

export function verifySignature(
  serial: string,
  signature: string,
  secret?: string
): boolean {
  if (!serial || !signature) return false;
  if (!/^[A-Za-z0-9_-]+$/.test(signature)) return false;

  const actualBuf = Buffer.from(signature, "base64url");
  if (actualBuf.length !== SIGNATURE_BYTES) return false;
  if (actualBuf.toString("base64url") !== signature) return false;

  const resolvedSecret = secret ?? getQrSigningSecret();
  const expectedBuf = computeSignatureBuffer(serial, resolvedSecret);
  if (expectedBuf.length !== actualBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function buildQrUrl(
  serial: string,
  baseUrl?: string,
  secret?: string
): string {
  return buildQrUrlWithSecret(
    serial,
    baseUrl ?? getBaseUrl(),
    secret ?? getQrSigningSecret()
  );
}

export interface ParsedVerificationInput {
  serial: string | null;
  signature: string | null;
  hasSignature: boolean;
  batchNo: string | null;
}

export function parseVerificationInput(input: {
  token?: string;
  serial?: string;
  batch_no?: string;
}): ParsedVerificationInput {
  const batchNo = input.batch_no?.trim() ? input.batch_no.trim() : null;

  if (input.token && input.token.trim().length > 0) {
    let rawToken = input.token.trim();

    const vMarker = "/v/";
    const vIndex = rawToken.indexOf(vMarker);
    if (vIndex !== -1) {
      rawToken = rawToken.slice(vIndex + vMarker.length);
    }

    rawToken = rawToken.split(/[?#]/, 1)[0].replace(/\/+$/, "");

    try {
      rawToken = decodeURIComponent(rawToken);
    } catch {
      // Keep rawToken as-is if malformed percent-encoding
    }

    const dotIndex = rawToken.indexOf(".");
    if (dotIndex !== -1) {
      const rawSerial = rawToken.slice(0, dotIndex);
      const rawSignature = rawToken.slice(dotIndex + 1);
      const normalized = normalizeSerial(rawSerial);
      return {
        serial: normalized.length > 0 ? normalized : null,
        signature: rawSignature,
        hasSignature: true,
        batchNo,
      };
    }

    const normalized = normalizeSerial(rawToken);
    return {
      serial: normalized.length > 0 ? normalized : null,
      signature: null,
      hasSignature: false,
      batchNo,
    };
  }

  const normalizedSerial = input.serial ? normalizeSerial(input.serial) : "";
  return {
    serial: normalizedSerial.length > 0 ? normalizedSerial : null,
    signature: null,
    hasSignature: false,
    batchNo,
  };
}
