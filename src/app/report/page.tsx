import { ReportFormClient } from "@/components/ReportFormClient";
import { MESSAGES } from "@/lib/messages";

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ serial?: string; product?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">
          {MESSAGES.report.heading}
        </h1>
        <p className="text-base text-slate-700">{MESSAGES.report.intro}</p>
      </section>

      <ReportFormClient
        initialSerial={params.serial ?? ""}
        initialProduct={params.product ?? ""}
      />
    </div>
  );
}
