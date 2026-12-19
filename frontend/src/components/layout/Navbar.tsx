'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { History, LogIn, LogOut, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';

const NAV_LINKS = [
  { href: '/', label: 'Home', icon: Sparkles },
  { href: '/eras', label: 'Era Catalog', icon: History },
  { href: '/try-on', label: 'AI Model Studio', icon: Wand2 },
  { href: '/cart', label: 'Outfit Cart', icon: ShoppingBag },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    isAuthenticated,
    user,
    cart,
    profiles,
    activeProfileId,
    setAuthModalOpen,
    resetOnSignOut,
  } = useEraFitStore();
  const activeProfile = profiles.find((p) => p.id === activeProfileId);

  async function handleSignOut() {
    await signOut({ redirect: false });
    await resetOnSignOut();
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <span className="text-lg font-extrabold tracking-tight text-foreground">EraFit</span>
            <p className="hidden text-[11px] font-medium text-muted-foreground sm:block">
              Generational Styling &amp; Fit Twin Studio
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden md:inline">{item.label}</span>
                {item.href === '/cart' && cart.length > 0 && (
                  <Badge
                    variant={active ? 'secondary' : 'default'}
                    className="ml-0.5 h-5 min-w-5 justify-center px-1.5 text-[11px]"
                  >
                    {cart.length}
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {activeProfile && (
            <Link
              href="/try-on"
              className="hidden items-center gap-1.5 rounded-xl border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary/40 hover:text-foreground lg:inline-flex"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Fit: {activeProfile.profileName}</span>
            </Link>
          )}

          {isAuthenticated && user ? (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2 rounded-xl"
                onClick={() => setAuthModalOpen(true)}
              >
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                    {(user.name || user.email).charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[100px] truncate">
                  {(user.name || user.email).split(' ')[0]}
                </span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 rounded-xl text-muted-foreground hover:text-destructive"
                title="Sign Out"
                onClick={() => void handleSignOut()}
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="default"
              size="sm"
              className="gap-1.5 rounded-xl"
              onClick={() => setAuthModalOpen(true)}
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
