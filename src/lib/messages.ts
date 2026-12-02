import type { VerificationStatus } from "./types";

export const MESSAGES = {
  common: {
    appName: "Smart Product Authentication",
    skipToContent: "Skip to main content",
    navLabel: "Primary navigation",
    nav: {
      home: "Home",
      scan: "Scan QR",
      check: "Enter details",
      retailer: "Retailer check",
      report: "Report",
      admin: "Manufacturer",
    },
    footerNote:
      "This tool checks manufacturer records; ask a pharmacist if in doubt.",
    loading: "Checking product record...",
    genericError:
      "We could not complete your request right now. Please try again.",
    optionalSuffix: "(optional)",
    requiredNotice: "Fields marked * are required.",
  },

  home: {
    heading: "Check if a product is genuine",
    subtitle:
      "Verify medicines and branded goods against manufacturer records in seconds.",
    actionsHeading: "Choose how to check",
    actions: {
      scanTitle: "Scan a product",
      scanDescription:
        "Use your phone or laptop camera to scan the QR code on the package.",
      checkTitle: "Enter details",
      checkDescription:
        "Type the serial number or batch number printed on the label.",
      retailerTitle: "Retailer check",
      retailerDescription:
        "Check up to 50 serial numbers at once without changing scan counts.",
    },
    statusSummaryHeading: "What the three results mean",
    statusSummaryLine:
      "Verified means details match manufacturer records; Unverified means the code was not found (not proof it is fake); Suspicious means a warning sign like tampering, recall, expiry, or repeated scans was detected.",
  },

  scan: {
    heading: "Scan a product QR code or barcode",
    intro:
      "Scan a manufacturer QR label to check authenticity, or scan a retail barcode to look for a product listing online.",
    startCamera: "Start camera scan",
    stopCamera: "Stop camera",
    startingCamera: "Starting camera...",
    scanningActive: "Camera is active. Hold the QR code steady inside the frame.",
    cameraRegionLabel: "Live QR code camera preview",
    permissionDenied:
      "Camera access was denied or blocked by your browser. You can allow camera permission in browser settings or enter the product details manually.",
    cameraUnavailable:
      "No working camera was found on this device. Please use manual entry to type the serial or batch number instead.",
    unrecognizedCode:
      "A code was scanned, but it did not contain a valid serial or verification link. Try scanning again or enter details manually.",
    detectedRedirect: "Code detected. Checking product information...",
    manualFallbackPrompt: "Prefer to type the code or having camera trouble?",
    manualFallbackLink: "Enter details manually",
  },

  check: {
    heading: "Enter product details",
    intro:
      "Type the 12-character serial number, the batch number, or both as printed on the package.",
    serialLabel: "Serial number",
    serialHint: "Usually 12 letters and numbers, for example VDNFP8FZ26VK.",
    batchLabel: "Batch number",
    batchHint: "Printed near MFG/EXP dates, for example AMX-2026-01.",
    submitButton: "Verify product",
    submittingButton: "Checking...",
    missingInputError:
      "Please enter a serial number, a batch number, or both before checking.",
    resetButton: "Clear form",
  },

  tokenPage: {
    heading: "Verification result",
    loadingMessage: "Checking this product code against manufacturer records...",
    retryButton: "Try again",
  },

  result: {
    statusLabels: {
      Verified: "Verified",
      Unverified: "Unverified",
      Suspicious: "Suspicious",
    } satisfies Record<VerificationStatus, string>,
    bannerHeadlines: {
      Verified: "Details match manufacturer records",
      Unverified: "Record not found — not proof of a fake",
      Suspicious: "Warning signs detected",
    } satisfies Record<VerificationStatus, string>,
    liveAnnouncement: (status: VerificationStatus, primaryReason: string) =>
      `Verification complete. Result: ${status}. ${primaryReason}`,
    verifiedNote:
      "Details match manufacturer records. This check verifies the label record only and does not claim the product is safe or medically effective.",
    unverifiedNote:
      "An Unverified result is NOT proof that this product is fake. A typing mistake, an unreadable label, or a batch not yet registered can cause this result.",
    suspiciousGuidance:
      "Exercise caution and do not use this product until confirmed. Buy medicines and branded goods only from a licensed pharmacy or the brand's official store.",
    whyHeading: "Why we say this",
    detailsHeading: "Product & scan details",
    actionsHeading: "Next steps",
    fields: {
      product: "Product",
      category: "Category",
      categoryMedicine: "Medicine",
      categoryBranded: "Branded good",
      batchNo: "Batch number",
      mfgDate: "Manufactured date",
      expiryDate: "Expiry date",
      origin: "Origin",
      manufacturer: "Manufacturer",
      contactEmail: "Manufacturer email",
      contactPhone: "Manufacturer phone",
      scanCount: "Total scans recorded",
      firstScannedAt: "First scanned on",
      notRecorded: "Not recorded",
    },
    actions: {
      reportProduct: "Report this product",
      contactEmail: "Email manufacturer",
      contactPhone: "Call manufacturer",
      manualEntry: "Enter details manually",
      scanAnother: "Scan another product",
      checkAnother: "Check another code",
    },
  },

  retailer: {
    heading: "Retailer bulk stock check",
    intro:
      "Check up to 50 serial numbers at once before accepting or selling stock. This check is read-only and does not increase consumer scan counts.",
    textareaLabel: "Serial numbers (up to 50)",
    textareaHint:
      "Paste or type one serial per line, or separate them with commas or spaces.",
    counterText: (count: number, max: number) => `${count} / ${max} serials`,
    submitButton: "Check stock",
    submittingButton: "Checking serials...",
    emptyError: "Please enter at least one serial number to check.",
    tooManyError: (max: number) =>
      `You entered more than ${max} serials. Please check at most ${max} serials at a time.`,
    resultsHeading: (count: number) => `Bulk check results (${count})`,
    readOnlyNote:
      "Read-only check: scan counts shown below were not incremented by this check.",
    tableCaption: "Verification results for submitted serial numbers",
    columns: {
      serial: "Serial",
      status: "Status",
      productBatch: "Product & batch",
      reason: "Why we say this",
      priorScans: "Existing scans",
    },
    noProductRecord: "No matching record",
  },

  report: {
    heading: "Report a suspicious or unverified product",
    intro:
      "Share details about where you bought or saw this item so the manufacturer and compliance team can investigate.",
    serialLabel: "Serial number",
    serialHint: "Optional — include the 12-character code if visible.",
    productLabel: "Product name or description *",
    productHint:
      "For example, AmoxilCare 500mg or store name where you saw the item.",
    noteLabel: "What happened or looked wrong? *",
    noteHint:
      "Include where you got the product, broken seals, mismatched dates, or the warning shown.",
    contactLabel: "Your email or phone",
    contactHint: "Optional — only used if follow-up is needed.",
    submitButton: "Submit report",
    submittingButton: "Submitting report...",
    productRequiredError: "Please enter a product name or description.",
    noteRequiredError: "Please describe what you observed.",
    rateLimitError:
      "Too many reports were sent from this connection. Please wait a minute and try again.",
    successHeading: "Report submitted",
    successBody: (id: number) =>
      `Thank you. Your report has been logged with reference #${id}.`,
    submitAnother: "Submit another report",
    backHome: "Back to home",
  },

  admin: {
    heading: "Manufacturer & admin portal",
    intro:
      "Register products and batches, generate QR unit serials, print label sheets, and review consumer reports.",
    loginHeading: "Sign in",
    loginIntro: "Enter the admin password configured for this server.",
    passwordLabel: "Admin password *",
    loginButton: "Sign in",
    loggingInButton: "Signing in...",
    passwordRequiredError: "Please enter the admin password.",
    invalidPasswordError: "Incorrect password. Please try again.",
    logoutButton: "Sign out",
    refreshButton: "Refresh data",
    tabs: {
      products: "Products",
      batches: "Batches & units",
      reports: "Reports queue",
    },
    products: {
      heading: "Products",
      createHeading: "Register a product",
      manufacturerLabel: "Manufacturer ID *",
      manufacturerHint: "Select an existing manufacturer or enter its ID.",
      nameLabel: "Product name *",
      categoryLabel: "Category *",
      categoryMedicine: "Medicine",
      categoryBranded: "Branded",
      createButton: "Create product",
      creatingButton: "Creating...",
      empty: "No products registered yet.",
      nameRequired: "Please enter a product name.",
    },
    batches: {
      heading: "Batches & unit generation",
      createHeading: "Create a batch",
      productLabel: "Product *",
      batchNoLabel: "Batch number *",
      mfgDateLabel: "Manufactured date *",
      expiryDateLabel: "Expiry date *",
      originLabel: "Origin *",
      recalledLabel: "Mark batch as recalled immediately",
      createButton: "Create batch",
      creatingButton: "Creating...",
      empty: "No batches created yet.",
      statusRecalled: "Recalled",
      statusActive: "Active",
      markRecalled: "Mark recalled",
      clearRecall: "Clear recall",
      unitsCount: (n: number) => `${n} units`,
      openLabels: "Open label sheet",
      generateHeading: "Generate unit serials",
      selectBatchLabel: "Batch *",
      countLabel: "Number of units (1–500) *",
      generateButton: "Generate units",
      generatingButton: "Generating...",
      generatedSuccess: (count: number, batchId: number) =>
        `Generated ${count} unit serials for batch #${batchId}.`,
      missingFields: "Please fill in all required batch fields.",
      invalidCount: "Enter a whole number between 1 and 500.",
    },
    reports: {
      heading: "Consumer & retailer reports",
      filterLabel: "Filter by status",
      filterAll: "All",
      statuses: {
        open: "Open",
        reviewed: "Reviewed",
        closed: "Closed",
      },
      empty: "No reports match this filter.",
      serialLabel: "Serial",
      contactLabel: "Contact",
      statusLabel: "Update status",
      createdAtLabel: "Submitted",
    },
    labelsPage: {
      backToAdmin: "Back to admin portal",
      printButton: "Print label sheet",
    },
  },
} as const;
