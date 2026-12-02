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
    <div className="app-frame min-h-screen flex flex-col text-slate-900">
      <a href="#main-content" className="skip-link">
        {MESSAGES.common.skipToContent}
      </a>

      <header className="site-header">
        <div className="site-header-inner">
          <Link href="/" className="brand-lockup" aria-label={`${MESSAGES.common.appName} home`}>
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40" fill="none">
                <path d="M20 3.5 34 9v9.8c0 8.1-5.6 14.4-14 17.7C11.6 33.2 6 26.9 6 18.8V9l14-5.5Z" fill="currentColor" />
                <path d="m13.8 20.2 4.1 4.1 8.5-9" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="brand-copy">
              <span className="brand-name">{MESSAGES.common.appName}</span>
              <span className="brand-caption">Trust, made verifiable</span>
            </span>
          </Link>

          <nav aria-label={MESSAGES.common.navLabel} className="site-nav">
            <ul>
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="nav-link">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="app-main flex-1 w-full mx-auto px-4 py-8 sm:px-6 sm:py-12">
        {children}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span className="footer-brand">{MESSAGES.common.appName}</span>
          <span>{MESSAGES.common.footerNote}</span>
        </div>
      </footer>
    </div>
  );
}
