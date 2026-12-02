import Link from "next/link";
import { MESSAGES } from "@/lib/messages";

const PRIMARY_ACTIONS = [
  {
    href: "/scan",
    title: MESSAGES.home.actions.scanTitle,
    description: MESSAGES.home.actions.scanDescription,
    mark: "01",
    primary: true,
  },
  {
    href: "/check",
    title: MESSAGES.home.actions.checkTitle,
    description: MESSAGES.home.actions.checkDescription,
    mark: "02",
    primary: false,
  },
  {
    href: "/retailer",
    title: MESSAGES.home.actions.retailerTitle,
    description: MESSAGES.home.actions.retailerDescription,
    mark: "03",
    primary: false,
  },
] as const;

export default function HomePage() {
  return (
    <div className="home-page">
      <section className="hero-panel" aria-labelledby="home-heading">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> PRODUCT AUTHENTICATION</div>
          <h1 id="home-heading">{MESSAGES.home.heading}</h1>
          <p className="hero-description">{MESSAGES.home.subtitle}</p>
          <div className="hero-assurance">
            <span className="assurance-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none"><path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            Checked against manufacturer records
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-card">
            <div className="visual-card-top"><span className="visual-check"><svg viewBox="0 0 20 20" fill="none"><path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></span><span className="visual-label">AUTHENTICITY CHECK</span><span className="visual-menu">•••</span></div>
            <div className="visual-product-row"><div className="product-symbol"><span /><span /><span /><span /></div><div><span className="visual-product-name">Product verified</span><span className="visual-product-sub">Manufacturer record matched</span></div></div>
            <div className="visual-progress"><span /></div>
            <div className="visual-card-bottom"><span>SECURE PRODUCT ID</span><span>SP-2048-19</span></div>
          </div>
          <div className="floating-chip"><span className="chip-pulse" /> Live verification</div>
          <div className="visual-spark spark-one">✳</div><div className="visual-spark spark-two">✳</div>
        </div>
      </section>

      <section aria-labelledby="home-actions-heading" className="actions-section">
        <div className="section-heading-row">
          <div><p className="section-kicker">SIMPLE & SECURE</p><h2 id="home-actions-heading">Choose how to verify</h2></div>
          <p className="section-aside">A quick check can help you make a more informed choice.</p>
        </div>
        <div className="action-grid">
          {PRIMARY_ACTIONS.map((action) => (
            <Link key={action.href} href={action.href} className={`action-card${action.primary ? " action-card-primary" : ""}`}>
              <span className="action-number">{action.mark}</span>
              <span className="action-arrow" aria-hidden="true">↗</span>
              <span className="action-title">{action.title}</span>
              <span className="action-description">{action.description}</span>
              <span className="action-cta">Get started <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="status-meaning-heading" className="results-note">
        <div className="results-note-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3 21 7v5.5c0 4.4-3.6 7.8-9 9.5-5.4-1.7-9-5.1-9-9.5V7l9-4Z" stroke="currentColor" strokeWidth="1.7" /><path d="m8.5 12 2.3 2.3 4.8-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
        <div><p className="section-kicker">UNDERSTANDING YOUR RESULT</p><h2 id="status-meaning-heading">Every check gives you a clearer signal.</h2><p>{MESSAGES.home.statusSummaryLine}</p></div>
      </section>
    </div>
  );
}
