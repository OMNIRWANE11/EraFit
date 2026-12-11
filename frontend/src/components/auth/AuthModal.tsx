'use client';

import * as React from 'react';
import { signIn, signOut } from 'next-auth/react';
import { Chrome, LogOut, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
        <form onSubmit={handleOnboardingSubmit} className="space-y-4">
          <DialogHeader>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <UserCheck className="h-3.5 w-3.5" />
              One-Time Profile Setup
            </div>
            <DialogTitle>Complete your EraFit profile</DialogTitle>
            <DialogDescription>
              Signed in as <span className="font-medium text-foreground">{user.email}</span>. Set
              your display name and fit baseline to personalize your 3D mannequin.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="onboarding-name">Full Name</Label>
            <Input
              id="onboarding-name"
              placeholder="e.g. Ananya Iyer"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label>Gender (Sets starter 3D mannequin &amp; catalog default)</Label>
            <div className="grid grid-cols-3 gap-2">
              {(['Male', 'Female', 'Other'] as Gender[]).map((option) => {
                const selected = gender === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setGender(option)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                      selected
                        ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
                        : 'bg-card text-foreground hover:bg-muted'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && <p className="text-xs font-medium text-destructive">{errorMsg}</p>}

          <div className="flex gap-2 pt-1">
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
              {submitting ? 'Saving to PostgreSQL...' : 'Save & Continue'}
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <DialogHeader>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <Sparkles className="h-3.5 w-3.5" />
              EraFit Google Sign-In
            </div>
            <DialogTitle>
              {isAuthenticated ? 'Your Connected Account' : 'Sign in with Google'}
            </DialogTitle>
            <DialogDescription>
              Sync up to 5 custom 3D mannequin measurement profiles and keep your outfit cart
              saved in PostgreSQL across sessions.
            </DialogDescription>
          </DialogHeader>

          {isAuthenticated && user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border bg-muted/50 p-3.5">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-10 w-10 rounded-full border object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {(user.name || user.email).charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-foreground">
                    {user.name} {user.gender ? `(${user.gender})` : ''}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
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

              <div className="flex items-start gap-2 rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <p>
                  Only verified Gmail accounts (<code className="font-mono">email_verified</code>)
                  are accepted via Auth.js OAuth.
                </p>
              </div>

              {errorMsg && <p className="text-xs font-medium text-destructive">{errorMsg}</p>}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
