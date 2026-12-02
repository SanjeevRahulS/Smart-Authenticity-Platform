import { RetailerBulkClient } from "@/components/RetailerBulkClient";
import { MESSAGES } from "@/lib/messages";

export default function RetailerPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">
          {MESSAGES.retailer.heading}
        </h1>
        <p className="text-base text-slate-700">{MESSAGES.retailer.intro}</p>
      </section>

      <RetailerBulkClient />
    </div>
  );
}
