import { QrScannerClient } from "@/components/QrScannerClient";
import { MESSAGES } from "@/lib/messages";

export default function ScanPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">
          {MESSAGES.scan.heading}
        </h1>
        <p className="text-base text-slate-700">{MESSAGES.scan.intro}</p>
      </section>

      <QrScannerClient />
    </div>
  );
}
