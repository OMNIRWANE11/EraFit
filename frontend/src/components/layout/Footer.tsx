import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#E4DFD7] bg-[#FCFBF8]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-md border border-[#E4DFD7] bg-[#F6F4EF]/75 p-4 text-xs leading-relaxed text-[#6B655E]">
          <p>
            <strong className="font-semibold uppercase tracking-wider text-[#121212]">
              Affiliate Disclosure —{' '}
            </strong>
            EraFit participates in affiliate marketing programs including the{' '}
            <strong className="font-medium text-[#121212]">Amazon Associates Program</strong> and{' '}
            <strong className="font-medium text-[#121212]">CueLinks</strong> (covering partner
            merchants such as Flipkart, Myntra, and Meesho). When you follow outbound
            &ldquo;Buy&rdquo; links and complete a qualifying purchase, EraFit may earn a small
            commission at no extra cost to you. Prices and size availability in INR (₹) are
            periodically verified and subject to retailer updates.
          </p>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-[#E4DFD7] pt-6 text-xs text-[#6B655E] sm:flex-row sm:items-center">
          <div className="flex items-baseline gap-2.5">
            <span className="font-serif text-base font-semibold uppercase tracking-[0.14em] text-[#121212]">
              ERAFIT
            </span>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#B85D3B]">
              Atelier
            </span>
            <span className="hidden text-[#6B655E] sm:inline">
              — Generational Archive, Fit Twin Studio &amp; INR Comparison
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[12px] tracking-wide">
            <Link href="/eras" className="transition-colors hover:text-[#121212]">
              Era Catalog
            </Link>
            <Link href="/try-on" className="transition-colors hover:text-[#121212]">
              Fit Studio
            </Link>
            <Link href="/cart" className="transition-colors hover:text-[#121212]">
              Outfit Cart
            </Link>
            <Link
              href="/admin/offers"
              className="font-medium text-[#B85D3B] transition-colors hover:text-[#121212]"
            >
              Offer Manager
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
