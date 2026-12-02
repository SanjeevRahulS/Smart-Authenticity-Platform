export type VerificationStatus = "Verified" | "Unverified" | "Suspicious";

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

export interface OnlineBarcodeLookup {
  barcode: string;
  found: boolean;
  source: string;
  sourceUrl: string;
  product: {
    name: string | null;
    brand: string | null;
    categories: string | null;
    quantity: string | null;
    countries: string | null;
    imageUrl: string | null;
  } | null;
}

export interface BulkVerificationItem extends VerificationResponse {
  serial: string;
}

export interface AdminProduct {
  id: number;
  manufacturer_id: number;
  name: string;
  category: "medicine" | "branded";
  manufacturer_name: string;
}

export interface AdminBatch {
  id: number;
  product_id: number;
  batch_no: string;
  mfg_date: string;
  expiry_date: string;
  origin: string;
  recalled: boolean;
  product_name: string;
  product_category: "medicine" | "branded";
  unit_count: number;
}

export type ReportStatus = "open" | "reviewed" | "closed";

export interface AdminReport {
  id: number;
  serial: string | null;
  product_text: string;
  note: string;
  contact: string | null;
  status: ReportStatus;
  created_at: string;
}

export interface GeneratedUnit {
  serial: string;
  url: string;
}
