import crypto from "node:crypto";

export const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const SERIAL_LENGTH = 12;
export const SIGNATURE_BYTES = 10;

export function normalizeSerial(input) {
  return input.trim().toUpperCase().replace(/[\s-]+/g, "");
}

/**
 * Generates a 12-character Crockford Base32 serial using rejection sampling
 * to eliminate modulo bias (224 = 32 * 7).
 */
export function generateSerial(length = SERIAL_LENGTH) {
  let result = "";
  while (result.length < length) {
    const bytes = crypto.randomBytes(length * 2);
    for (let i = 0; i < bytes.length && result.length < length; i++) {
      const byte = bytes[i];
      if (byte < 224) {
        result += CROCKFORD_ALPHABET[byte % 32];
      }
    }
  }
  return result;
}

export function computeSignatureBuffer(serial, secret) {
  const normalized = normalizeSerial(serial);
  const digest = crypto
    .createHmac("sha256", secret)
    .update(normalized, "utf8")
    .digest();
  return digest.subarray(0, SIGNATURE_BYTES);
}

export function signSerialWithSecret(serial, secret) {
  return computeSignatureBuffer(serial, secret).toString("base64url");
}

export function buildQrUrlWithSecret(serial, baseUrl, secret) {
  const normalized = normalizeSerial(serial);
  const resolvedBase = baseUrl.replace(/\/+$/, "");
  const sig = signSerialWithSecret(normalized, secret);
  return `${resolvedBase}/v/${normalized}.${sig}`;
}
