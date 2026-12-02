"use client";

import { MESSAGES } from "@/lib/messages";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="min-h-[44px] px-4 py-2 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
    >
      {MESSAGES.admin.labelsPage.printButton}
    </button>
  );
}
