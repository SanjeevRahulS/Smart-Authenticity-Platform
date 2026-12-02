import Link from "next/link";
import { MESSAGES } from "@/lib/messages";

const NAV_LINKS = [
  { href: "/", label: MESSAGES.common.nav.home },
  { href: "/scan", label: MESSAGES.common.nav.scan },
  { href: "/check", label: MESSAGES.common.nav.check },
  { href: "/retailer", label: MESSAGES.common.nav.retailer },
  { href: "/report", label: MESSAGES.common.nav.report },
  { href: "/admin", label: MESSAGES.common.nav.admin },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <a href="#main-content" className="skip-link">
        {MESSAGES.common.skipToContent}
      </a>

      <header className="bg-white border-b border-slate-300">
        <div className="max-w-3xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center font-bold text-lg text-slate-900 hover:text-blue-700"
          >
            {MESSAGES.common.appName}
          </Link>

          <nav aria-label={MESSAGES.common.navLabel}>
            <ul className="flex flex-wrap items-center gap-1">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="min-h-[44px] px-2.5 inline-flex items-center rounded text-sm font-medium text-slate-700 hover:text-blue-700 hover:bg-slate-100"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-3xl mx-auto px-4 py-6"
      >
        {children}
      </main>

      <footer className="bg-white border-t border-slate-300">
        <div className="max-w-3xl mx-auto px-4 py-4 text-sm text-slate-700">
          {MESSAGES.common.footerNote}
        </div>
      </footer>
    </div>
  );
}
