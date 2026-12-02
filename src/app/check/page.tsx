import { ManualCheckClient } from "@/components/ManualCheckClient";
import { MESSAGES } from "@/lib/messages";

export default async function CheckPage({
  searchParams,
}: {
  searchParams: Promise<{ serial?: string; batch_no?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">
          {MESSAGES.check.heading}
        </h1>
        <p className="text-base text-slate-700">{MESSAGES.check.intro}</p>
      </section>

      <ManualCheckClient
        initialSerial={params.serial ?? ""}
        initialBatchNo={params.batch_no ?? ""}
      />
    </div>
  );
}
