import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  CalendarHeart,
  Footprints,
  GraduationCap,
  HardHat,
  Layers,
  PartyPopper,
  Popcorn,
  Scale,
  Shirt,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OCCASIONS } from '@/lib/utils';
import { ClothingCategory, OccasionTag } from '@/types/erafit';

const OCCASION_ICONS: Record<OccasionTag, typeof GraduationCap> = {
  College: GraduationCap,
  'Company Interview': Briefcase,
  'Dinner Date': Utensils,
  Movies: Popcorn,
  'Family Function': CalendarHeart,
  "Indian & Int'l Festivals": PartyPopper,
};

const CATEGORY_CARDS: Array<{
  category: ClothingCategory;
  desc: string;
  icon: typeof Shirt;
}> = [
  { category: 'Hat', desc: 'Fedoras, bucket hats, trucker & dad caps', icon: HardHat },
  { category: 'Top', desc: 'Disco shirts, flannels, baby tees & knit polos', icon: Shirt },
  { category: 'Outerwear', desc: 'Suede jackets, power blazers & mandarin overshirts', icon: Layers },
  { category: 'Bottom', desc: 'Bell-bottoms, carpenter denim, cargos & pleated slacks', icon: Scale },
  { category: 'Socks', desc: 'Retro tube stripes, argyle knits & bamboo dress socks', icon: Sparkles },
  { category: 'Shoes', desc: 'Platform chelseas, high-tops, combat boots & loafers', icon: Footprints },
];

const ERA_HIGHLIGHTS = [
  { slug: '1970s', label: '1970s', title: 'Disco & Retro Flare', colors: ['#B45309', '#D97706', '#451A03'] },
  { slug: '1980s', label: '1980s', title: 'Power Tailoring & Synth', colors: ['#1D4ED8', '#BE185D', '#1E293B'] },
  { slug: '1990s', label: '1990s', title: 'Grunge & Indie Denim', colors: ['#991B1B', '#365314', '#1E3A8A'] },
  { slug: '2000s', label: '2000s (Y2K)', title: 'Cargo & Street Pop', colors: ['#7C3AED', '#EC4899', '#22D3EE'] },
  { slug: 'modern', label: 'Modern', title: 'Quiet Luxury & Fusion', colors: ['#0F766E', '#18181B', '#D8B979'] },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Pick a Decade & Occasion',
    desc: 'Explore fashion history from the 1970s to Modern fusion and acquire a full 6-piece look in one click.',
  },
  {
    num: '02',
    title: 'Style on Your Fit Twin',
    desc: 'Preview outfits on diverse Indian preset models, commission an AI twin, or upload a private photo with instant fit notes.',
  },
  {
    num: '03',
    title: 'Compare Live INR Prices',
    desc: 'Switch S–XXL sizes and surface the lowest in-stock price across Amazon, Flipkart, Myntra, and Meesho.',
  },
];

export default function HomePage() {
  return (
    <div className="pb-16">
      {/* Luxury Noir Hero Section */}
      <section className="border-b border-white/[0.08] bg-[#111115]/60">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:items-center lg:px-8">
          <div className="space-y-7 lg:col-span-7">
            <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#D8B979]">
              Generational Fashion &bull; Fit Twin Studio &bull; INR Price Index
            </p>
            <h1 className="font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-[#F5F1E8] sm:text-5xl lg:text-[62px]">
              Dress Across Eras.{' '}
              <span className="italic text-[#D8B979]">Fit Your Exact Frame.</span>{' '}
              Pay the Lowest INR.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#9A958C] sm:text-base">
              EraFit solves daily outfit confusion for{' '}
              <strong className="font-medium text-[#F5F1E8]">college students</strong>,{' '}
              <strong className="font-medium text-[#F5F1E8]">company interviews</strong>,{' '}
              <strong className="font-medium text-[#F5F1E8]">dinner dates</strong>,{' '}
              <strong className="font-medium text-[#F5F1E8]">movies</strong>,{' '}
              <strong className="font-medium text-[#F5F1E8]">family functions</strong>, and{' '}
              <strong className="font-medium text-[#F5F1E8]">Indian &amp; international festivals</strong>.
              Preview complete silhouettes in our Noir Fit Studio and buy at the lowest in-stock
              price across Amazon, Flipkart, Myntra &amp; Meesho.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg" className="gap-2">
                <Link href="/eras">
                  Explore Era Catalog
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="gap-2">
                <Link href="/try-on">
                  <Sparkles className="h-4 w-4 text-[#D8B979]" />
                  Open Fit Studio
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className="gap-2 text-[#F5F1E8]">
                <Link href="/cart">
                  <ShoppingBag className="h-4 w-4 text-[#D8B979]" />
                  Compare Cart (₹)
                </Link>
              </Button>
            </div>
          </div>

          {/* Numbered Editorial Atelier Index Card */}
          <div className="lg:col-span-5">
            <div className="rounded-md border border-white/[0.08] bg-[#111115] p-6 sm:p-7">
              <div className="mb-5 flex items-baseline justify-between border-b border-white/[0.08] pb-4">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
                    Atelier Process
                  </p>
                  <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#F5F1E8]">
                    From Archive to Fit
                  </h2>
                </div>
                <span className="text-xs text-[#9A958C]">01 — 03</span>
              </div>

              <div className="divide-y divide-white/[0.08]">
                {WORKFLOW_STEPS.map((item) => (
                  <div key={item.num} className="flex gap-4 py-4 first:pt-1 last:pb-1">
                    <span className="font-serif text-lg font-semibold text-[#D8B979]">
                      {item.num}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[#F5F1E8]">{item.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#9A958C]">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Era Timeline Showcase */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
              Archival Index
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#F5F1E8]">
              Five Curated Decades
            </h2>
          </div>
          <Link
            href="/eras"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#D8B979] underline-offset-4 transition-colors hover:text-[#E8CFA0] hover:underline"
          >
            View all eras
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {ERA_HIGHLIGHTS.map((era) => (
            <Link
              key={era.slug}
              href={`/eras?era=${era.slug}`}
              className="group flex flex-col justify-between rounded-md border border-white/[0.08] bg-[#18181E] p-5 transition-colors hover:border-[#D8B979]/40"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#D8B979]">
                    {era.label}
                  </span>
                  <div className="flex gap-1">
                    {era.colors.map((hex) => (
                      <span
                        key={hex}
                        className="h-3 w-3 rounded-full border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <p className="font-serif text-xl font-semibold leading-snug text-[#F5F1E8]">
                  {era.title}
                </p>
              </div>
              <p className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[#9A958C] transition-colors group-hover:text-[#D8B979]">
                Explore capsule
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Magazine Grid: Occasions */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="mb-7 border-b border-white/[0.08] pb-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
            Dressing Calendar
          </p>
          <h2 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#F5F1E8]">
            Filter by Occasion
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OCCASIONS.map((occ) => {
            const Icon = OCCASION_ICONS[occ.tag];
            return (
              <Link
                key={occ.tag}
                href={`/eras?occasion=${encodeURIComponent(occ.tag)}`}
                className="group flex flex-col justify-between rounded-md border border-white/[0.08] bg-[#18181E] p-5 transition-colors hover:border-[#D8B979]/40"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-md border border-white/[0.08] bg-[#111115] text-[#D8B979] transition-colors group-hover:border-[#D8B979]/40">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#D8B979]">
                      {occ.badge}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#F5F1E8]">{occ.tag}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9A958C]">
                    {occ.subtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Garment Categories Grid */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="mb-7 border-b border-white/[0.08] pb-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
            Wardrobe Architecture
          </p>
          <h2 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#F5F1E8]">
            Browse by Garment Category
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_CARDS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.category}
                href={`/eras?category=${encodeURIComponent(item.category)}`}
                className="group flex items-start gap-4 rounded-md border border-white/[0.08] bg-[#18181E] p-5 transition-colors hover:border-[#D8B979]/40"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#111115] text-[#F5F1E8] transition-colors group-hover:bg-[#D8B979] group-hover:text-[#0A0A0C]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#F5F1E8]">
                    {item.category}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#9A958C]">{item.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
