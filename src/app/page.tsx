import Link from "next/link";
import { MESSAGES } from "@/lib/messages";

const PRIMARY_ACTIONS = [
  {
    href: "/scan",
    title: MESSAGES.home.actions.scanTitle,
    description: MESSAGES.home.actions.scanDescription,
    primary: true,
  },
  {
    href: "/check",
    title: MESSAGES.home.actions.checkTitle,
    description: MESSAGES.home.actions.checkDescription,
    primary: false,
  },
  {
    href: "/retailer",
    title: MESSAGES.home.actions.retailerTitle,
    description: MESSAGES.home.actions.retailerDescription,
    primary: false,
  },
] as const;

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          {MESSAGES.home.heading}
        </h1>
        <p className="text-base text-slate-700">{MESSAGES.home.subtitle}</p>
      </section>

      <section aria-labelledby="home-actions-heading" className="space-y-4">
        <h2 id="home-actions-heading" className="sr-only">
          {MESSAGES.home.actionsHeading}
        </h2>
        <div className="grid grid-cols-1 gap-4">
          {PRIMARY_ACTIONS.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={`min-h-[72px] rounded-lg border-2 p-5 flex flex-col justify-center gap-1 ${
                action.primary
                  ? "bg-blue-700 border-blue-800 text-white hover:bg-blue-800"
                  : "bg-white border-slate-300 text-slate-900 hover:border-blue-700 hover:bg-slate-50"
              }`}
            >
              <span className="text-xl font-bold">{action.title}</span>
              <span
                className={`text-sm ${
                  action.primary ? "text-blue-50" : "text-slate-700"
                }`}
              >
                {action.description}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="status-meaning-heading"
        className="rounded-lg border border-slate-300 bg-white p-5 space-y-2"
      >
        <h2
          id="status-meaning-heading"
          className="text-base font-bold text-slate-900"
        >
          {MESSAGES.home.statusSummaryHeading}
        </h2>
        <p className="text-sm text-slate-700">
          {MESSAGES.home.statusSummaryLine}
        </p>
      </section>
    </div>
  );
}
