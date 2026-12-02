import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import {
  buildQrUrlWithSecret,
  generateSerial,
} from "../src/lib/crypto-core.mjs";
import { SCHEMA_STATEMENTS } from "../src/lib/schema.mjs";

function loadEnvFile(fileName) {
  const fullPath = path.resolve(process.cwd(), fileName);
  if (!fs.existsSync(fullPath)) return;
  const content = fs.readFileSync(fullPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const qrSecret = process.env.QR_SIGNING_SECRET?.trim();
if (!qrSecret) {
  console.error(
    "Missing QR_SIGNING_SECRET. Run `npm run env:generate` or configure .env.local first."
  );
  process.exit(1);
}

const baseUrl = (process.env.BASE_URL?.trim() || "http://localhost:3000").replace(
  /\/+$/,
  ""
);
const databaseUrl = process.env.DATABASE_URL?.trim() || "file:local.db";
const parsedThreshold = Number.parseInt(
  process.env.SCAN_THRESHOLD?.trim() || "3",
  10
);
const scanThreshold =
  Number.isFinite(parsedThreshold) && parsedThreshold >= 1
    ? parsedThreshold
    : 3;

function tamperSignatureInUrl(url) {
  const dotIdx = url.lastIndexOf(".");
  const prefix = url.slice(0, dotIdx + 1);
  const sig = url.slice(dotIdx + 1);
  const firstChar = sig[0] === "A" ? "B" : "A";
  const lastChar = sig[sig.length - 1] === "Z" ? "Y" : "Z";
  return `${prefix}${firstChar}${sig.slice(1, -1)}${lastChar}`;
}

function generateUniqueSerials(count, existingSet) {
  const result = [];
  while (result.length < count) {
    const serial = generateSerial();
    if (!existingSet.has(serial)) {
      existingSet.add(serial);
      result.push(serial);
    }
  }
  return result;
}

async function main() {
  const db = createClient({
    url: databaseUrl,
    authToken: process.env.TURSO_AUTH_TOKEN || undefined,
    timeout: 5000,
  });

  try {
    for (const sql of SCHEMA_STATEMENTS) {
      await db.execute(sql);
    }

    const tx = await db.transaction("write");
    const usedSerials = new Set();

    let validSerial = "";
    let thresholdSerial = "";
    let expiredSerial = "";
    let recalledSerial = "";

    try {
      // Clear existing data in dependency order for idempotent seeding
      await tx.execute("DELETE FROM scans");
      await tx.execute("DELETE FROM reports");
      await tx.execute("DELETE FROM units");
      await tx.execute("DELETE FROM batches");
      await tx.execute("DELETE FROM products");
      await tx.execute("DELETE FROM manufacturers");

      const mfgRes = await tx.execute({
        sql: `INSERT INTO manufacturers (name, contact_email, contact_phone) VALUES (?, ?, ?)`,
        args: [
          "Aegis Pharma & Consumer Goods Ltd.",
          "support@aegis-auth.example",
          "+1-800-555-0199",
        ],
      });
      const manufacturerId = Number(mfgRes.lastInsertRowid);

      const productSpecs = [
        { name: "AmoxilCare 500mg Capsules", category: "medicine" },
        { name: "CardioShield 10mg Tablets", category: "medicine" },
        { name: "LuxeTime Chrono Watch", category: "branded" },
        { name: "AeroPure HEPA Filter", category: "branded" },
      ];

      const productIds = [];
      for (const spec of productSpecs) {
        const res = await tx.execute({
          sql: `INSERT INTO products (manufacturer_id, name, category) VALUES (?, ?, ?)`,
          args: [manufacturerId, spec.name, spec.category],
        });
        productIds.push(Number(res.lastInsertRowid));
      }

      const batchSpecs = [
        {
          productId: productIds[0],
          batch_no: "AMX-2026-01",
          mfg_date: "2026-01-15",
          expiry_date: "2028-01-15",
          origin: "Hyderabad, India",
          recalled: 0,
          tag: "active-medicine",
        },
        {
          productId: productIds[1],
          batch_no: "CRD-2024-09",
          mfg_date: "2024-09-01",
          expiry_date: "2025-09-01",
          origin: "Basel, Switzerland",
          recalled: 0,
          tag: "expired-medicine",
        },
        {
          productId: productIds[2],
          batch_no: "LXT-2026-03",
          mfg_date: "2026-03-10",
          expiry_date: "2031-03-10",
          origin: "Geneva, Switzerland",
          recalled: 1,
          tag: "recalled-branded",
        },
        {
          productId: productIds[3],
          batch_no: "AERO-2026-05",
          mfg_date: "2026-05-20",
          expiry_date: "2029-05-20",
          origin: "Munich, Germany",
          recalled: 0,
          tag: "active-branded",
        },
      ];

      const nowIso = new Date().toISOString();

      for (const batch of batchSpecs) {
        const batchRes = await tx.execute({
          sql: `
            INSERT INTO batches (product_id, batch_no, mfg_date, expiry_date, origin, recalled)
            VALUES (?, ?, ?, ?, ?, ?)
          `,
          args: [
            batch.productId,
            batch.batch_no,
            batch.mfg_date,
            batch.expiry_date,
            batch.origin,
            batch.recalled,
          ],
        });
        const batchId = Number(batchRes.lastInsertRowid);
        const serials = generateUniqueSerials(20, usedSerials);

        for (let i = 0; i < serials.length; i++) {
          const serial = serials[i];
          if (batch.tag === "active-medicine" && i === 1) {
            // Pre-scanned exactly SCAN_THRESHOLD times so next scan triggers REPEATED_SCANS
            await tx.execute({
              sql: `
                INSERT INTO units (serial, batch_id, scan_count, first_scanned_at, last_scanned_at)
                VALUES (?, ?, ?, ?, ?)
              `,
              args: [serial, batchId, scanThreshold, nowIso, nowIso],
            });
            for (let s = 0; s < scanThreshold; s++) {
              await tx.execute({
                sql: `INSERT INTO scans (serial, scanned_at, result) VALUES (?, ?, ?)`,
                args: [serial, nowIso, "Verified:RECORD_MATCH"],
              });
            }
          } else {
            await tx.execute({
              sql: `INSERT INTO units (serial, batch_id, scan_count) VALUES (?, ?, 0)`,
              args: [serial, batchId],
            });
          }
        }

        if (batch.tag === "active-medicine") {
          validSerial = serials[0];
          thresholdSerial = serials[1];
        } else if (batch.tag === "expired-medicine") {
          expiredSerial = serials[0];
        } else if (batch.tag === "recalled-branded") {
          recalledSerial = serials[0];
        }
      }

      await tx.commit();
    } catch (err) {
      await tx.rollback();
      throw err;
    } finally {
      tx.close();
    }

    const [unknownSerial] = generateUniqueSerials(1, usedSerials);

    const validUrl = buildQrUrlWithSecret(validSerial, baseUrl, qrSecret);
    const overThresholdUrl = buildQrUrlWithSecret(
      thresholdSerial,
      baseUrl,
      qrSecret
    );
    const tamperedUrl = tamperSignatureInUrl(validUrl);
    const expiredUrl = buildQrUrlWithSecret(expiredSerial, baseUrl, qrSecret);
    const unknownUrl = buildQrUrlWithSecret(unknownSerial, baseUrl, qrSecret);
    const recalledUrl = buildQrUrlWithSecret(recalledSerial, baseUrl, qrSecret);

    const demoMd = `# Demo QR URLs

Generated by \`npm run seed\`. Active \`SCAN_THRESHOLD\`: \`${scanThreshold}\`.

1. **Valid URL** (expects \`Verified\`, \`RECORD_MATCH\`):
   ${validUrl}

2. **Scanned Past Threshold URL** (unit pre-scanned ${scanThreshold} times; next scan is #${scanThreshold + 1}, expects \`Suspicious\`, \`REPEATED_SCANS\`):
   ${overThresholdUrl}

3. **Tampered-Signature URL** (expects \`Suspicious\`, \`SIGNATURE_INVALID\`):
   ${tamperedUrl}

4. **Expired-Batch URL** (batch \`CRD-2024-09\`, expired \`2025-09-01\`, expects \`Suspicious\`, \`EXPIRED\`):
   ${expiredUrl}

5. **Unknown-Serial URL** (valid signature for unregistered serial, expects \`Unverified\`, \`SERIAL_NOT_FOUND\`):
   ${unknownUrl}

---

### Additional Seeded Reference
- **Recalled-Batch URL** (batch \`LXT-2026-03\`, expects \`Suspicious\`, \`BATCH_RECALLED\`):
  ${recalledUrl}
`;

    fs.writeFileSync(
      path.resolve(process.cwd(), "demo-qrs.md"),
      demoMd,
      "utf8"
    );

    console.log(
      "Seeded 1 manufacturer, 4 products, 4 batches (80 units total) and wrote demo-qrs.md."
    );
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
