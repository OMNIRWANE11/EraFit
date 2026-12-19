import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  CalendarHeart,
  Crown,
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  { slug: 'modern', label: 'Modern', title: 'Quiet Luxury & Fusion', colors: ['#0F766E', '#0F172A', '#C2410C'] },
];

export default function HomePage() {
  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-amber-50/70 via-background to-orange-50/50 py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="warning" className="gap-1.5 px-3 py-1 text-xs">
              <Crown className="h-3.5 w-3.5" />
              Generational Fashion • AI Model Studio • INR Price Finder
            </Badge>
            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Dress Across Eras.{' '}
              <span className="text-primary">Fit Your Exact Frame.</span>{' '}
              Pay the Lowest INR.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              EraFit solves daily outfit confusion for <strong>college students</strong>,{' '}
              <strong>company interviews</strong>, <strong>dinner dates</strong>,{' '}
              <strong>movies</strong>, <strong>family functions</strong>, and{' '}
              <strong>Indian &amp; international festivals</strong>. Pick an iconic decade, preview
              complete head-to-toe styles in our Fit Twin Studio matched to your body profile,
              and instantly grab the cheapest in-stock size across Amazon, Flipkart, Myntra &amp;
              Meesho.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="gap-2">
                <Link href="/eras">
                  Explore Era Catalog
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="gap-2">
                <Link href="/try-on">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Open AI Model Studio
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg" className="gap-2">
                <Link href="/cart">
                  <ShoppingBag className="h-4 w-4" />
                  Compare Cart Prices (₹)
                </Link>
              </Button>
            </div>
          </div>

          {/* 3-Step Visual Summary Card */}
          <div className="lg:col-span-5">
            <Card className="border-primary/20 bg-card/95 shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl">How EraFit Works</CardTitle>
                <CardDescription>
                  From cultural fashion inspiration to verified Indian checkout in 3 steps.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3 rounded-xl border bg-muted/40 p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    1
                  </span>
                  <div>
                    <p className="text-sm font-semibold">Pick a Decade &amp; Occasion</p>
                    <p className="text-xs text-muted-foreground">
                      Read cultural history from the 1970s to Modern fusion and acquire a full
                      6-piece outfit in one click.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 rounded-xl border bg-muted/40 p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    2
                  </span>
                  <div>
                    <p className="text-sm font-semibold">Choose or Build Your Fit Twin</p>
                    <p className="text-xs text-muted-foreground">
                      Pick from curated Indian preset models, generate your own AI persona, or
                      upload a photo with smart size recommendations.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 rounded-xl border bg-muted/40 p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    3
                  </span>
                  <div>
                    <p className="text-sm font-semibold">Compare Stock &amp; INR Prices</p>
                    <p className="text-xs text-muted-foreground">
                      Choose S, M, L, or XL and automatically highlight the cheapest in-stock seller
                      across Amazon, Flipkart, Myntra &amp; Meesho.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Era Timeline Quick Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Jump Into an Era</h2>
            <p className="text-sm text-muted-foreground">
              Five curated fashion timelines ready for full head-to-toe styling.
            </p>
          </div>
          <Link
            href="/eras"
            className="text-sm font-semibold text-primary hover:underline"
          >
            View all eras →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ERA_HIGHLIGHTS.map((era) => (
            <Link
              key={era.slug}
              href={`/eras?era=${era.slug}`}
              className="group rounded-2xl border bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
            >
              <div className="mb-3 flex items-center justify-between">
                <Badge variant="secondary">{era.label}</Badge>
                <div className="flex gap-1">
                  {era.colors.map((hex) => (
                    <span
                      key={hex}
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <p className="font-semibold text-foreground group-hover:text-primary">
                {era.title}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Explore full outfit →</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick-Filter Cards: Occasions */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Filter by Occasion</h2>
          <p className="text-sm text-muted-foreground">
            Solve what to wear for every moment on your calendar.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OCCASIONS.map((occ) => {
            const Icon = OCCASION_ICONS[occ.tag];
            return (
              <Link
                key={occ.tag}
                href={`/eras?occasion=${encodeURIComponent(occ.tag)}`}
                className="group block"
              >
                <Card className="h-full transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant="outline">{occ.badge}</Badge>
                    </div>
                    <CardTitle className="text-lg group-hover:text-primary">{occ.tag}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{occ.subtitle}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quick-Filter Cards: Clothing Types */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Browse by Clothing Type</h2>
          <p className="text-sm text-muted-foreground">
            Build head-to-toe looks across all 6 wearable Fit Twin Studio slots.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_CARDS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.category}
                href={`/eras?category=${encodeURIComponent(item.category)}`}
                className="group block"
              >
                <Card className="h-full transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
                  <CardContent className="flex items-start gap-4 p-5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground group-hover:text-primary">
                        {item.category}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
