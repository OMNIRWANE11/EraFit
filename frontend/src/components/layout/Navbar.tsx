'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/eras', label: 'Era Catalog' },
  { href: '/try-on', label: 'Fit Studio' },
  { href: '/cart', label: 'Cart' },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    isAuthenticated,
    user,
    cart,
    setAuthModalOpen,
    resetOnSignOut,
  } = useEraFitStore();

  async function handleSignOut() {
    await signOut({ redirect: false });
    await resetOnSignOut();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090B]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Refined Serif Wordmark */}
        <Link href="/" className="group flex flex-col leading-none">
          <span className="font-serif text-xl font-semibold uppercase tracking-[0.18em] text-[#F5F1E8] sm:text-2xl">
            ERAFIT
          </span>
          <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.34em] text-[#D8B979] transition-colors group-hover:text-[#E8CFA0]">
            NOIR ATELIER
          </span>
        </Link>

        {/* Center: Quiet Horizontal Links with 1px Champagne Gold Underline */}
        <nav className="flex h-full items-center gap-4 sm:gap-7">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative inline-flex h-full items-center gap-1.5 text-xs font-medium tracking-wide transition-colors sm:text-[13px]',
                  active
                    ? 'text-[#F5F1E8]'
                    : 'text-[#9A958C] hover:text-[#F5F1E8]'
                )}
              >
                <span>{item.label}</span>
                {item.href === '/cart' && cart.length > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D8B979] px-1 text-[10px] font-semibold tabular-nums text-[#0A0A0C]">
                    {cart.length}
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[1px] bg-[#D8B979]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Minimal Gold Hairline Sign In / Account */}
        <div className="flex items-center gap-2">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-[#D8B979]/40 bg-[#111115] px-3 text-xs font-medium text-[#F5F1E8] transition-colors hover:border-[#D8B979] hover:bg-[#18181E]"
              >
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-5 w-5 rounded-full object-cover object-top"
                  />
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#D8B979] text-[10px] font-semibold text-[#0A0A0C]">
                    {(user.name || user.email).charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[96px] truncate sm:inline">
                  {(user.name || user.email).split(' ')[0]}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title="Sign Out"
                aria-label="Sign Out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-transparent text-[#9A958C] transition-colors hover:border-white/[0.1] hover:bg-[#18181E] hover:text-[#F5F1E8]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex h-9 items-center rounded-md border border-[#D8B979]/45 bg-[#111115] px-3.5 text-xs font-medium tracking-wide text-[#F5F1E8] transition-colors hover:border-[#D8B979] hover:bg-[#18181E]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
