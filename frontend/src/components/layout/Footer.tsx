import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/[0.08] bg-[#111115]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-md border border-white/[0.08] bg-[#18181E] p-4 text-xs leading-relaxed text-[#9A958C]">
          <p>
            <strong className="font-semibold uppercase tracking-wider text-[#F5F1E8]">
              Affiliate Disclosure —{' '}
            </strong>
            EraFit participates in affiliate marketing programs including the{' '}
            <strong className="font-medium text-[#F5F1E8]">Amazon Associates Program</strong> and{' '}
            <strong className="font-medium text-[#F5F1E8]">CueLinks</strong> (covering partner
            merchants such as Flipkart, Myntra, and Meesho). When you follow outbound
            &ldquo;Buy&rdquo; links and complete a qualifying purchase, EraFit may earn a small
            commission at no extra cost to you. Prices and size availability in INR (₹) are
            periodically verified and subject to retailer updates.
          </p>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-[#9A958C] sm:flex-row sm:items-center">
          <div className="flex items-baseline gap-2.5">
            <span className="font-serif text-base font-semibold uppercase tracking-[0.16em] text-[#F5F1E8]">
              ERAFIT
            </span>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#D8B979]">
              Noir Atelier
            </span>
            <span className="hidden text-[#9A958C] sm:inline">
              — Generational Archive, Fit Twin Studio &amp; INR Comparison
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[12px] tracking-wide">
            <Link href="/eras" className="transition-colors hover:text-[#F5F1E8]">
              Era Catalog
            </Link>
            <Link href="/try-on" className="transition-colors hover:text-[#F5F1E8]">
              Fit Studio
            </Link>
            <Link href="/cart" className="transition-colors hover:text-[#F5F1E8]">
              Outfit Cart
            </Link>
            <Link
              href="/admin/offers"
              className="font-medium text-[#D8B979] transition-colors hover:text-[#E8CFA0]"
            >
              Offer Manager
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
