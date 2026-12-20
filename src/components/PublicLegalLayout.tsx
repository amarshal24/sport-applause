import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import PublicLegalLinks from "@/components/PublicLegalLinks";

type PublicLegalLayoutProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className="space-y-3 text-muted-foreground leading-relaxed">{children}</div>
    </section>
  );
}

export function LegalPrivacyNotice() {
  return (
    <details className="rounded-lg border border-border bg-card p-5">
      <summary className="cursor-pointer font-semibold">Site data and service providers</summary>
      <div className="mt-5 space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>
          We use Lovable&apos;s visitor analytics. It uses no cookies, stores nothing on your device, doesn&apos;t keep IP addresses and doesn&apos;t identify visitors. Lovable collects this data for us.{" "}
          <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline">Lovable&apos;s privacy policy</a>{" "}
          explains how it handles it.
        </p>
        <p>
          It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. Detailed data is kept for 90 days and daily summaries for a year.
        </p>
        <p>
          We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn&apos;t identify you.
        </p>
        <p>
          Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.
        </p>
        <p>
          Signing in uses Lovable Cloud, which stores a sign-in token in your browser to keep you signed in. Stripe processes payments, receives payment details and may set its own cookies during checkout. Google Fonts receives your IP address when your browser requests the site&apos;s fonts.
        </p>
        <p>Read our <Link to="/privacy" className="text-primary underline">Privacy Policy</Link> for full details about accounts, content and your privacy choices.</p>
      </div>
    </details>
  );
}

export default function PublicLegalLayout({ title, description, children }: PublicLegalLayoutProps) {
  useEffect(() => {
    document.title = `${title} | U⚡️Sportz`;
    return () => { document.title = "U⚡️Sportz — Your Game. Your Platform."; };
  }, [title]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <nav aria-label="Legal navigation" className="max-w-5xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
          <Link to="/welcome" className="font-display text-2xl font-bold whitespace-nowrap">U<span className="text-secondary">⚡️</span>Sportz</Link>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/welcome"><ArrowLeft className="mr-2 h-4 w-4" />Back to home</Link>
          </Button>
        </nav>
      </header>
      <main className="max-w-4xl mx-auto px-5 py-10 sm:py-16">
        <p className="text-secondary uppercase text-xs font-semibold mb-3">U⚡️Sportz</p>
        <h1 className="text-4xl sm:text-5xl font-bold leading-tight">{title}</h1>
        <p className="text-lg text-muted-foreground mt-4 max-w-2xl leading-relaxed">{description}</p>
        <p className="text-sm text-muted-foreground mt-3">Last updated: December 20, 2026</p>
        <div className="mt-10 space-y-9">{children}</div>
        <div className="mt-10"><LegalPrivacyNotice /></div>
      </main>
      <footer className="border-t border-border">
        <div className="max-w-5xl mx-auto px-5 py-8 flex flex-wrap items-center justify-between gap-5">
          <span className="text-sm text-muted-foreground">© {new Date().getFullYear()} U⚡️Sportz</span>
          <nav aria-label="Legal and support links" className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-muted-foreground">
            <PublicLegalLinks />
          </nav>
        </div>
      </footer>
    </div>
  );
}
