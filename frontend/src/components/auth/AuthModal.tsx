'use client';

import * as React from 'react';
import { signIn, signOut } from 'next-auth/react';
import { Chrome, LogOut, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';
import { Gender } from '@/types/erafit';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    isAuthenticated,
    needsOnboarding,
    user,
    completeOnboarding,
    resetOnSignOut,
  } = useEraFitStore();

  const [name, setName] = React.useState('');
  const [gender, setGender] = React.useState<Gender>('Male');
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    if (user) {
      setName(user.name || '');
      if (user.gender === 'Male' || user.gender === 'Female' || user.gender === 'Other') {
        setGender(user.gender);
      }
    }
    setErrorMsg('');
  }, [user, authModalOpen, needsOnboarding]);

  async function handleGoogleLogin() {
    setSubmitting(true);
    setErrorMsg('');
    try {
      await signIn('google', { callbackUrl: window.location.href });
    } catch (err) {
      setSubmitting(false);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start Google sign-in.');
    }
  }

  async function handleOnboardingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.email) return;
    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await completeOnboarding({
        email: user.email,
        name: name.trim(),
        gender,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setSubmitting(true);
    try {
      await signOut({ redirect: false });
      await resetOnSignOut();
    } finally {
      setSubmitting(false);
    }
  }

  const showOnboarding = isAuthenticated && needsOnboarding && user;

  return (
    <Dialog
      open={authModalOpen}
      onOpenChange={(open) => {
        if (!open && showOnboarding) return;
        setAuthModalOpen(open);
      }}
    >
      {showOnboarding ? (
        <form onSubmit={handleOnboardingSubmit} className="space-y-5">
          <DialogHeader>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#D8B979]">
              Client Profile Setup
            </p>
            <DialogTitle>Complete your EraFit profile</DialogTitle>
            <DialogDescription>
              Signed in as <span className="font-medium text-[#F5F1E8]">{user.email}</span>. Set
              your display name and baseline fit preference for the Fit Studio.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="onboarding-name" className="text-xs uppercase tracking-wider text-[#9A958C]">
              Full Name
            </Label>
            <Input
              id="onboarding-name"
              placeholder="e.g. Ananya Iyer"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-[#9A958C]">
              Fit Baseline
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {(['Male', 'Female', 'Other'] as Gender[]).map((option) => {
                const selected = gender === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setGender(option)}
                    className={cn(
                      'rounded-md border px-3 py-2.5 text-xs font-semibold tracking-wide transition-colors',
                      selected
                        ? 'border-[#D8B979] bg-[#D8B979] text-[#0A0A0C]'
                        : 'border-white/[0.08] bg-[#18181E] text-[#F5F1E8] hover:border-[#D8B979]/35'
                    )}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && <p className="text-xs font-medium text-rose-400">{errorMsg}</p>}

          <div className="flex gap-2.5 border-t border-white/[0.08] pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={handleSignOut}
              className="gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
            <Button type="submit" className="flex-1" disabled={submitting}>
              {submitting ? 'Saving Profile...' : 'Save & Continue'}
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <DialogHeader>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#D8B979]">
              Noir Atelier Account
            </p>
            <DialogTitle>
              {isAuthenticated ? 'Connected Client Profile' : 'Sign in with Google'}
            </DialogTitle>
            <DialogDescription>
              Sync your Fit Twin studio models, body measurements, and outfit cart across sessions.
            </DialogDescription>
          </DialogHeader>

          {isAuthenticated && user ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 rounded-md border border-white/[0.08] bg-[#18181E] p-4">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-11 w-11 rounded-full border border-[#D8B979]/40 object-cover object-top"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D8B979] font-serif text-base font-semibold text-[#0A0A0C]">
                    {(user.name || user.email).charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-lg font-semibold text-[#F5F1E8]">
                    {user.name} {user.gender ? `\u00B7 ${user.gender}` : ''}
                  </p>
                  <p className="truncate text-xs text-[#9A958C]">{user.email}</p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                disabled={submitting}
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" />
                {submitting ? 'Signing out...' : 'Sign Out'}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <Button
                type="button"
                className="w-full gap-2"
                size="lg"
                disabled={submitting}
                onClick={handleGoogleLogin}
              >
                <Chrome className="h-4 w-4" />
                {submitting ? 'Redirecting to Google...' : 'Continue with Google'}
              </Button>

              <div className="flex items-start gap-2.5 rounded-md border border-white/[0.08] bg-[#18181E] p-3.5 text-xs text-[#9A958C]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <p>
                  Only verified Gmail accounts (<code className="font-mono text-[#F5F1E8]">email_verified</code>)
                  are accepted via Auth.js OAuth.
                </p>
              </div>

              {errorMsg && <p className="text-xs font-medium text-rose-400">{errorMsg}</p>}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
