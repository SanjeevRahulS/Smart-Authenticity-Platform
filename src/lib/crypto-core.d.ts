export declare const CROCKFORD_ALPHABET: string;
export declare const SERIAL_LENGTH: number;
export declare const SIGNATURE_BYTES: number;

export declare function normalizeSerial(input: string): string;
export declare function generateSerial(length?: number): string;
export declare function computeSignatureBuffer(
  serial: string,
  secret: string
): Buffer;
export declare function signSerialWithSecret(
  serial: string,
  secret: string
): string;
export declare function buildQrUrlWithSecret(
  serial: string,
  baseUrl: string,
  secret: string
): string;
