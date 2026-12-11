'use client';

import * as React from 'react';
import { Chrome, Sparkles, UserCheck } from 'lucide-react';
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

const SAMPLE_GMAILS = ['priya.patel@gmail.com', 'rohan.verma@gmail.com', 'demo@erafit.in'];

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    user,
    googleMockSignIn,
    completeOnboarding,
    switchToDemoUser,
  } = useEraFitStore();

  const [step, setStep] = React.useState<'email' | 'onboarding'>('email');
  const [email, setEmail] = React.useState('');
  const [name, setName] = React.useState('');
  const [gender, setGender] = React.useState<Gender>('Male');
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    if (!authModalOpen) {
      setStep('email');
      setErrorMsg('');
    }
  }, [authModalOpen]);

  async function handleGoogleContinue(targetEmail?: string) {
    const emailToUse = (targetEmail ?? email).trim();
    if (!emailToUse || !emailToUse.includes('@')) {
      setErrorMsg('Please enter a valid Gmail address.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await googleMockSignIn(emailToUse);
      if (res.needsOnboarding) {
        setEmail(res.email || emailToUse);
        setStep('onboarding');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOnboardingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await completeOnboarding({ email, name: name.trim(), gender });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete onboarding.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={authModalOpen} onOpenChange={setAuthModalOpen}>
      {step === 'email' ? (
        <div>
          <DialogHeader>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <Sparkles className="h-3.5 w-3.5" />
              EraFit Account & 3D Fit Sync
            </div>
            <DialogTitle>Sign in or create account</DialogTitle>
            <DialogDescription>
              Save up to 5 custom 3D mannequin measurement profiles and keep your outfit cart
              synced across eras.
            </DialogDescription>
          </DialogHeader>

          {user && (
            <div className="mb-4 flex items-center justify-between rounded-xl border bg-muted/60 px-3.5 py-2.5 text-xs">
              <div>
                <p className="font-semibold text-foreground">
                  Active: {user.name} ({user.gender})
                </p>
                <p className="text-muted-foreground">{user.email}</p>
              </div>
              {user.id !== 'user-demo' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => switchToDemoUser()}
                >
                  Use Demo
                </Button>
              )}
            </div>
          )}

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="gmail-input">Google (Gmail) Address</Label>
              <Input
                id="gmail-input"
                type="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleGoogleContinue();
                  }
                }}
              />
            </div>

            {errorMsg && <p className="text-xs font-medium text-destructive">{errorMsg}</p>}

            <Button
              type="button"
              className="w-full gap-2"
              size="lg"
              disabled={submitting}
              onClick={() => handleGoogleContinue()}
            >
              <Chrome className="h-4 w-4" />
              {submitting ? 'Verifying Google account...' : 'Continue with Google (Gmail)'}
            </Button>

            <div className="pt-2">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Phase 1 quick-test accounts:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_GMAILS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => handleGoogleContinue(sample)}
                    className="rounded-lg border bg-secondary/60 px-2.5 py-1 text-xs font-medium text-secondary-foreground transition hover:bg-secondary"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleOnboardingSubmit} className="space-y-4">
          <DialogHeader>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <UserCheck className="h-3.5 w-3.5" />
              New Gmail Detected
            </div>
            <DialogTitle>Complete your EraFit profile</DialogTitle>
            <DialogDescription>
              Tell us your name and preferred fit baseline for{' '}
              <span className="font-medium text-foreground">{email}</span>.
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
            <Label>Gender (Sets starter mannequin & catalog default)</Label>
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
              className="flex-1"
              onClick={() => setStep('email')}
            >
              Back
            </Button>
            <Button type="submit" className="flex-1" disabled={submitting}>
              {submitting ? 'Creating profile...' : 'Save & Start Styling'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
