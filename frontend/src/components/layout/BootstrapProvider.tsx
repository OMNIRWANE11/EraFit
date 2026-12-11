'use client';

import * as React from 'react';
import { AuthModal } from '@/components/auth/AuthModal';
import { Toaster } from '@/components/ui/toaster';
import { useEraFitStore } from '@/store/useEraFitStore';

export function BootstrapProvider({ children }: { children: React.ReactNode }) {
  const bootstrap = useEraFitStore((s) => s.bootstrap);

  React.useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <>
      {children}
      <AuthModal />
      <Toaster />
    </>
  );
}
