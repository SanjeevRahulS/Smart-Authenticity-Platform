export function getQrSigningSecret(): string {
  const secret = process.env.QR_SIGNING_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new Error("Missing required environment variable: QR_SIGNING_SECRET");
  }
  return secret;
}

export function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.trim().length === 0) {
    throw new Error("Missing required environment variable: ADMIN_PASSWORD");
  }
  return password;
}

export function getBaseUrl(): string {
  const raw = process.env.BASE_URL?.trim() || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function getDatabaseUrl(): string {
  return process.env.DATABASE_URL?.trim() || "file:local.db";
}

export function getScanThreshold(): number {
  const raw = process.env.SCAN_THRESHOLD?.trim();
  if (!raw) return 3;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 3;
  }
  return parsed;
}
