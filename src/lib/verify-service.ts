import type { Client, Row } from "@libsql/client";
import {
  normalizeSerial,
  parseVerificationInput,
  verifySignature,
} from "./crypto";
import { ensureDb } from "./db";
import { getScanThreshold } from "./env";
import {
  evaluateVerification,
  type VerificationReason,
  type VerificationStatus,
} from "./verify-rules";

export interface ProductSummary {
  id: number;
  name: string;
  category: "medicine" | "branded";
}

export interface BatchSummary {
  id: number;
  batch_no: string;
  mfg_date: string;
  expiry_date: string;
  origin: string;
  recalled: boolean;
}

export interface ManufacturerSummary {
  name: string;
  contact_email: string;
  contact_phone: string;
}

export interface ScanSummary {
  count: number;
  firstAt: string | null;
}

export interface VerificationResponse {
  status: VerificationStatus;
  reasons: VerificationReason[];
  product: ProductSummary | null;
  batch: BatchSummary | null;
  manufacturer: ManufacturerSummary | null;
  scan: ScanSummary | null;
  checkedAt: string;
}

export interface BulkVerificationItem extends VerificationResponse {
  serial: string;
}

interface JoinedUnitRow {
  serial: string;
  scan_count: number;
  first_scanned_at: string | null;
  batch_id: number;
  batch_no: string;
  mfg_date: string;
  expiry_date: string;
  origin: string;
  recalled: number;
  product_id: number;
  product_name: string;
  product_category: "medicine" | "branded";
  manufacturer_name: string;
  contact_email: string;
  contact_phone: string;
}

function mapJoinedRow(row: Row): JoinedUnitRow {
  return {
    serial: String(row.serial),
    scan_count: Number(row.scan_count),
    first_scanned_at:
      row.first_scanned_at === null ? null : String(row.first_scanned_at),
    batch_id: Number(row.batch_id),
    batch_no: String(row.batch_no),
    mfg_date: String(row.mfg_date),
    expiry_date: String(row.expiry_date),
    origin: String(row.origin),
    recalled: Number(row.recalled),
    product_id: Number(row.product_id),
    product_name: String(row.product_name),
    product_category: String(row.product_category) as "medicine" | "branded",
    manufacturer_name: String(row.manufacturer_name),
    contact_email: String(row.contact_email),
    contact_phone: String(row.contact_phone),
  };
}

function formatEntities(row: JoinedUnitRow) {
  return {
    product: {
      id: row.product_id,
      name: row.product_name,
      category: row.product_category,
    } satisfies ProductSummary,
    batch: {
      id: row.batch_id,
      batch_no: row.batch_no,
      mfg_date: row.mfg_date,
      expiry_date: row.expiry_date,
      origin: row.origin,
      recalled: row.recalled === 1,
    } satisfies BatchSummary,
    manufacturer: {
      name: row.manufacturer_name,
      contact_email: row.contact_email,
      contact_phone: row.contact_phone,
    } satisfies ManufacturerSummary,
  };
}

const UNIT_SELECT_SQL = `
  SELECT
    u.serial,
    u.scan_count,
    u.first_scanned_at,
    b.id AS batch_id,
    b.batch_no,
    b.mfg_date,
    b.expiry_date,
    b.origin,
    b.recalled,
    p.id AS product_id,
    p.name AS product_name,
    p.category AS product_category,
    m.name AS manufacturer_name,
    m.contact_email,
    m.contact_phone
  FROM units u
  JOIN batches b ON b.id = u.batch_id
  JOIN products p ON p.id = b.product_id
  JOIN manufacturers m ON m.id = p.manufacturer_id
`;

async function findBatchByNumber(db: Client, batchNo: string) {
  const rs = await db.execute({
    sql: `
      SELECT
        b.id AS batch_id,
        b.batch_no,
        b.mfg_date,
        b.expiry_date,
        b.origin,
        b.recalled,
        p.id AS product_id,
        p.name AS product_name,
        p.category AS product_category,
        m.name AS manufacturer_name,
        m.contact_email,
        m.contact_phone
      FROM batches b
      JOIN products p ON p.id = b.product_id
      JOIN manufacturers m ON m.id = p.manufacturer_id
      WHERE LOWER(b.batch_no) = LOWER(?)
      LIMIT 1
    `,
    args: [batchNo],
  });
  return rs.rows[0] ?? null;
}

export async function verifySingleAndRecord(input: {
  token?: string;
  serial?: string;
  batch_no?: string;
}): Promise<VerificationResponse> {
  const db = await ensureDb();
  const parsed = parseVerificationInput(input);
  const nowIso = new Date().toISOString();
  const todayIsoDate = nowIso.slice(0, 10);
  const scanThreshold = getScanThreshold();

  const signatureValid =
    parsed.hasSignature && parsed.serial !== null && parsed.signature !== null
      ? verifySignature(parsed.serial, parsed.signature)
      : false;

  // Rule 1 short-circuit: invalid signature does not touch or reveal unit details
  if (parsed.hasSignature && !signatureValid) {
    const decision = evaluateVerification({
      hasSignature: true,
      signatureValid: false,
      serialProvided: parsed.serial !== null,
      unitFound: false,
      batchNoProvided: parsed.batchNo !== null,
      batchMatchesSerial: false,
      batchExists: false,
      recalled: false,
      expiryDate: null,
      scanCountAfter: 0,
      scanThreshold,
      todayIsoDate,
    });

    if (parsed.serial) {
      await db.execute({
        sql: `INSERT INTO scans (serial, scanned_at, result) VALUES (?, ?, ?)`,
        args: [
          parsed.serial,
          nowIso,
          `${decision.status}:${decision.reasons.map((r) => r.code).join(",")}`,
        ],
      });
    }

    return {
      status: decision.status,
      reasons: decision.reasons,
      product: null,
      batch: null,
      manufacturer: null,
      scan: null,
      checkedAt: nowIso,
    };
  }

  // Manual entry with no serial provided
  if (!parsed.serial) {
    const batchRow = parsed.batchNo
      ? await findBatchByNumber(db, parsed.batchNo)
      : null;

    const decision = evaluateVerification({
      hasSignature: false,
      signatureValid: false,
      serialProvided: false,
      unitFound: false,
      batchNoProvided: parsed.batchNo !== null,
      batchMatchesSerial: false,
      batchExists: batchRow !== null,
      recalled: false,
      expiryDate: null,
      scanCountAfter: 0,
      scanThreshold,
      todayIsoDate,
    });

    if (batchRow) {
      return {
        status: decision.status,
        reasons: decision.reasons,
        product: {
          id: Number(batchRow.product_id),
          name: String(batchRow.product_name),
          category: String(batchRow.product_category) as "medicine" | "branded",
        },
        batch: {
          id: Number(batchRow.batch_id),
          batch_no: String(batchRow.batch_no),
          mfg_date: String(batchRow.mfg_date),
          expiry_date: String(batchRow.expiry_date),
          origin: String(batchRow.origin),
          recalled: Number(batchRow.recalled) === 1,
        },
        manufacturer: {
          name: String(batchRow.manufacturer_name),
          contact_email: String(batchRow.contact_email),
          contact_phone: String(batchRow.contact_phone),
        },
        scan: null,
        checkedAt: nowIso,
      };
    }

    return {
      status: decision.status,
      reasons: decision.reasons,
      product: null,
      batch: null,
      manufacturer: null,
      scan: null,
      checkedAt: nowIso,
    };
  }

  // Look up unit and update atomically inside a write transaction if eligible
  const tx = await db.transaction("write");
  try {
    const rs = await tx.execute({
      sql: `${UNIT_SELECT_SQL} WHERE u.serial = ? LIMIT 1`,
      args: [parsed.serial],
    });

    if (rs.rows.length === 0) {
      const decision = evaluateVerification({
        hasSignature: parsed.hasSignature,
        signatureValid,
        serialProvided: true,
        unitFound: false,
        batchNoProvided: parsed.batchNo !== null,
        batchMatchesSerial: false,
        batchExists: false,
        recalled: false,
        expiryDate: null,
        scanCountAfter: 0,
        scanThreshold,
        todayIsoDate,
      });

      await tx.execute({
        sql: `INSERT INTO scans (serial, scanned_at, result) VALUES (?, ?, ?)`,
        args: [
          parsed.serial,
          nowIso,
          `${decision.status}:${decision.reasons.map((r) => r.code).join(",")}`,
        ],
      });
      await tx.commit();

      return {
        status: decision.status,
        reasons: decision.reasons,
        product: null,
        batch: null,
        manufacturer: null,
        scan: null,
        checkedAt: nowIso,
      };
    }

    const row = mapJoinedRow(rs.rows[0]);
    const batchMatchesSerial =
      parsed.batchNo === null ||
      parsed.batchNo.toLowerCase() === row.batch_no.toLowerCase();

    // Check manual batch mismatch before mutating unit scan count
    if (!parsed.hasSignature && parsed.batchNo !== null && !batchMatchesSerial) {
      const decision = evaluateVerification({
        hasSignature: false,
        signatureValid: false,
        serialProvided: true,
        unitFound: true,
        batchNoProvided: true,
        batchMatchesSerial: false,
        batchExists: true,
        recalled: row.recalled === 1,
        expiryDate: row.expiry_date,
        scanCountAfter: row.scan_count,
        scanThreshold,
        todayIsoDate,
      });

      await tx.execute({
        sql: `INSERT INTO scans (serial, scanned_at, result) VALUES (?, ?, ?)`,
        args: [
          row.serial,
          nowIso,
          `${decision.status}:${decision.reasons.map((r) => r.code).join(",")}`,
        ],
      });
      await tx.commit();

      return {
        status: decision.status,
        reasons: decision.reasons,
        product: null,
        batch: null,
        manufacturer: null,
        scan: null,
        checkedAt: nowIso,
      };
    }

    const newCount = row.scan_count + 1;
    const firstAt = row.first_scanned_at ?? nowIso;

    const decision = evaluateVerification({
      hasSignature: parsed.hasSignature,
      signatureValid,
      serialProvided: true,
      unitFound: true,
      batchNoProvided: parsed.batchNo !== null,
      batchMatchesSerial,
      batchExists: true,
      recalled: row.recalled === 1,
      expiryDate: row.expiry_date,
      scanCountAfter: newCount,
      scanThreshold,
      todayIsoDate,
    });

    await tx.execute({
      sql: `
        UPDATE units
        SET scan_count = ?,
            first_scanned_at = COALESCE(first_scanned_at, ?),
            last_scanned_at = ?
        WHERE serial = ?
      `,
      args: [newCount, nowIso, nowIso, row.serial],
    });

    await tx.execute({
      sql: `INSERT INTO scans (serial, scanned_at, result) VALUES (?, ?, ?)`,
      args: [
        row.serial,
        nowIso,
        `${decision.status}:${decision.reasons.map((r) => r.code).join(",")}`,
      ],
    });

    await tx.commit();

    const entities = formatEntities(row);
    return {
      status: decision.status,
      reasons: decision.reasons,
      ...entities,
      scan: { count: newCount, firstAt },
      checkedAt: nowIso,
    };
  } catch (err) {
    await tx.rollback();
    throw err;
  } finally {
    tx.close();
  }
}

export async function verifyBulkReadOnly(
  serials: string[]
): Promise<BulkVerificationItem[]> {
  const db = await ensureDb();
  const nowIso = new Date().toISOString();
  const todayIsoDate = nowIso.slice(0, 10);
  const scanThreshold = getScanThreshold();

  const normalizedInputs = serials.map((raw) => ({
    raw,
    normalized: normalizeSerial(raw),
  }));

  const uniqueSerials = Array.from(
    new Set(normalizedInputs.map((x) => x.normalized).filter((s) => s.length > 0))
  );

  const unitMap = new Map<string, JoinedUnitRow>();
  if (uniqueSerials.length > 0) {
    const placeholders = uniqueSerials.map(() => "?").join(", ");
    const rs = await db.execute({
      sql: `${UNIT_SELECT_SQL} WHERE u.serial IN (${placeholders})`,
      args: uniqueSerials,
    });
    for (const row of rs.rows) {
      const mapped = mapJoinedRow(row);
      unitMap.set(mapped.serial, mapped);
    }
  }

  return normalizedInputs.map(({ raw, normalized }) => {
    const row = normalized ? unitMap.get(normalized) : undefined;
    if (!row) {
      const decision = evaluateVerification({
        hasSignature: false,
        signatureValid: false,
        serialProvided: normalized.length > 0,
        unitFound: false,
        batchNoProvided: false,
        batchMatchesSerial: false,
        batchExists: false,
        recalled: false,
        expiryDate: null,
        scanCountAfter: 0,
        scanThreshold,
        todayIsoDate,
      });

      return {
        serial: normalized || raw,
        status: decision.status,
        reasons: decision.reasons,
        product: null,
        batch: null,
        manufacturer: null,
        scan: null,
        checkedAt: nowIso,
      };
    }

    const decision = evaluateVerification({
      hasSignature: false,
      signatureValid: false,
      serialProvided: true,
      unitFound: true,
      batchNoProvided: false,
      batchMatchesSerial: true,
      batchExists: true,
      recalled: row.recalled === 1,
      expiryDate: row.expiry_date,
      scanCountAfter: row.scan_count + 1,
      scanThreshold,
      todayIsoDate,
    });

    const entities = formatEntities(row);
    return {
      serial: row.serial,
      status: decision.status,
      reasons: decision.reasons,
      ...entities,
      scan: { count: row.scan_count, firstAt: row.first_scanned_at },
      checkedAt: nowIso,
    };
  });
}
