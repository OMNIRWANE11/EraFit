import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t bg-card/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            <strong className="font-semibold text-foreground">Affiliate Disclosure:</strong>{' '}
            EraFit participates in affiliate marketing programs including the{' '}
            <strong>Amazon Associates Program</strong> and <strong>CueLinks</strong> (covering
            partner merchants such as Flipkart, Myntra, and Meesho). When you click outbound
            &ldquo;Buy on [Store]&rdquo; links and complete a qualifying purchase, EraFit may earn a
            small commission at no extra cost to you. Prices and size availability in INR (₹) are
            periodically verified and subject to retailer updates.
          </p>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p className="font-medium text-foreground">
            EraFit — Generational Fashion Styling, AI Model Studio &amp; Indian INR Price
            Comparison
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/eras" className="hover:text-primary hover:underline">
              Era Catalog
            </Link>
            <Link href="/try-on" className="hover:text-primary hover:underline">
              AI Model Studio
            </Link>
            <Link href="/cart" className="hover:text-primary hover:underline">
              Outfit Cart
            </Link>
            <Link href="/admin/offers" className="font-medium text-primary hover:underline">
              Offer Manager
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
