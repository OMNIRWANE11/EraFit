'use client';

import * as React from 'react';
import { SessionProvider, useSession } from 'next-auth/react';
import { AuthModal } from '@/components/auth/AuthModal';
import { Toaster } from '@/components/ui/toaster';
import { useEraFitStore } from '@/store/useEraFitStore';

function SessionSynchronizer() {
  const { data: session, status } = useSession();
  const bootstrapGuest = useEraFitStore((s) => s.bootstrapGuest);
  const syncGoogleSession = useEraFitStore((s) => s.syncGoogleSession);

  React.useEffect(() => {
    if (status === 'loading') return;

    if (status === 'authenticated' && session?.user?.email) {
      void syncGoogleSession({
        email: session.user.email,
        name: session.user.name || undefined,
        image: session.user.image || null,
      });
    } else if (status === 'unauthenticated') {
      void bootstrapGuest();
    }
  }, [status, session?.user?.email, session?.user?.name, session?.user?.image, syncGoogleSession, bootstrapGuest]);

  return null;
}

export function BootstrapProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SessionSynchronizer />
      {children}
      <AuthModal />
      <Toaster />
    </SessionProvider>
  );
}
