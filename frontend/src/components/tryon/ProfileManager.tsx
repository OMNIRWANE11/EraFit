'use client';

import * as React from 'react';
import { Check, Pencil, Plus, Save, Trash2, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { useEraFitStore } from '@/store/useEraFitStore';
import { MannequinMeasurements } from '@/types/erafit';

const SLIDER_SPECS: Array<{
  key: keyof MannequinMeasurements;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: 'heightCm', label: 'Height', min: 145, max: 205, step: 1 },
  { key: 'chestCm', label: 'Chest', min: 75, max: 130, step: 1 },
  { key: 'waistCm', label: 'Waist', min: 55, max: 120, step: 1 },
  { key: 'hipsCm', label: 'Hips', min: 75, max: 135, step: 1 },
  { key: 'shouldersCm', label: 'Shoulders', min: 35, max: 60, step: 0.5 },
];

export function ProfileManager() {
  const {
    profiles,
    maxProfiles,
    activeProfileId,
    draftMeasurements,
    selectProfile,
    setDraftMeasurements,
    createProfile,
    updateActiveProfile,
    deleteProfile,
  } = useEraFitStore();

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || null;
  const [newProfileName, setNewProfileName] = React.useState('');
  const [editingName, setEditingName] = React.useState(false);
  const [renameValue, setRenameValue] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (activeProfile) {
      setRenameValue(activeProfile.profileName);
      setEditingName(false);
    }
  }, [activeProfile?.id, activeProfile?.profileName]);

  const atLimit = profiles.length >= maxProfiles;

  async function handleSaveChanges() {
    if (!activeProfile) return;
    setSaving(true);
    try {
      await updateActiveProfile(activeProfile.id, {
        ...draftMeasurements,
        profileName: renameValue.trim() || activeProfile.profileName,
      });
      setEditingName(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateNew(e: React.FormEvent) {
    e.preventDefault();
    const label = newProfileName.trim();
    if (!label || atLimit) return;
    setSaving(true);
    try {
      const ok = await createProfile(label, draftMeasurements);
      if (ok) setNewProfileName('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Saved Profiles Switcher (Up to 5) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" />
              Saved Measurement Profiles
            </CardTitle>
            <Badge variant={atLimit ? 'warning' : 'secondary'}>
              {profiles.length} / {maxProfiles} Saved
            </Badge>
          </div>
          <CardDescription>
            Switch body presets or save up to 5 profiles per account.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="space-y-2">
            {profiles.map((profile) => {
              const isSelected = profile.id === activeProfileId;
              return (
                <div
                  key={profile.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                    isSelected
                      ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                      : 'bg-card hover:bg-muted/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectProfile(profile.id)}
                    className="flex flex-1 items-center gap-2 text-left"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-muted-foreground/30'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{profile.profileName}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {profile.heightCm}cm • C:{profile.chestCm} W:{profile.waistCm} H:
                        {profile.hipsCm} S:{profile.shouldersCm}
                      </p>
                    </div>
                  </button>

                  {profiles.length > 1 && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      title={`Delete ${profile.profileName}`}
                      onClick={() => void deleteProfile(profile.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleCreateNew} className="flex gap-2 pt-1">
            <Input
              placeholder={
                atLimit ? 'Max 5 profiles reached' : 'New profile name (e.g. Gym Bulk)'
              }
              value={newProfileName}
              disabled={atLimit || saving}
              onChange={(e) => setNewProfileName(e.target.value)}
            />
            <Button
              type="submit"
              size="sm"
              className="shrink-0 gap-1"
              disabled={atLimit || saving || !newProfileName.trim()}
            >
              <Plus className="h-3.5 w-3.5" />
              Save New
            </Button>
          </form>
          {atLimit && (
            <p className="text-xs font-medium text-amber-700">
              Account limit reached (5/5 profiles). Delete a profile to create a new one.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Parametric Body Sliders */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base">Real-Time 3D Proportions</CardTitle>
            {activeProfile && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => setEditingName((v) => !v)}
              >
                <Pencil className="h-3 w-3" />
                Rename
              </Button>
            )}
          </div>
          {editingName && activeProfile && (
            <div className="pt-2">
              <Label htmlFor="rename-profile" className="sr-only">
                Profile Name
              </Label>
              <Input
                id="rename-profile"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                placeholder="Profile name"
              />
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {SLIDER_SPECS.map((spec) => {
            const val = draftMeasurements[spec.key];
            return (
              <div key={spec.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <Label htmlFor={`slider-${spec.key}`} className="font-semibold">
                    {spec.label}
                  </Label>
                  <span className="rounded-md bg-muted px-2 py-0.5 font-mono font-semibold text-foreground">
                    {val} cm
                  </span>
                </div>
                <Slider
                  id={`slider-${spec.key}`}
                  aria-label={spec.label}
                  min={spec.min}
                  max={spec.max}
                  step={spec.step}
                  value={[val]}
                  onValueChange={([next]) => setDraftMeasurements({ [spec.key]: next })}
                />
              </div>
            );
          })}

          {activeProfile && (
            <Button
              type="button"
              className="w-full gap-2"
              disabled={saving}
              onClick={handleSaveChanges}
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : `Save Measurements to "${activeProfile.profileName}"`}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
