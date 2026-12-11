'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Eye, EyeOff, Shirt, ShoppingBag, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { CharacterPose, HairStyle, MannequinBuild } from '@/components/3d/types';
import { ProfileManager } from '@/components/tryon/ProfileManager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import { CATEGORIES } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';
import { ClothingCategory, ClothingItem, Era } from '@/types/erafit';

const MannequinScene = dynamic(() => import('@/components/3d/MannequinScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[560px] items-center justify-center rounded-2xl border bg-muted/50 text-sm text-muted-foreground sm:h-[640px]">
      Loading Lifelike 3D Character Studio...
    </div>
  ),
});

export default function TryOnStudioPage() {
  const {
    user,
    draftMeasurements,
    cart,
    updateCartItem,
    removeCartItem,
    acquireStyle,
  } = useEraFitStore();

  const [build, setBuild] = React.useState<MannequinBuild>('neutral');
  const [pose, setPose] = React.useState<CharacterPose>('relaxed-casual');
  const [skinToneId, setSkinToneId] = React.useState<string>('warm-wheatish');
  const [hairStyle, setHairStyle] = React.useState<HairStyle>('quiff');
  const [hairColorId, setHairColorId] = React.useState<string>('espresso-black');

  const [eras, setEras] = React.useState<Era[]>([]);
  const [applyingEra, setApplyingEra] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user?.gender === 'Male') {
      setBuild('male');
      setHairStyle('cropped');
    } else if (user?.gender === 'Female') {
      setBuild('female');
      setHairStyle('flowing');
    }
  }, [user?.gender]);

  React.useEffect(() => {
    api
      .listEras()
      .then((res) => setEras(res.eras))
      .catch((err) => console.error('Failed to load eras in studio:', err));
  }, []);

  const equippedItems = React.useMemo(() => {
    const map: Partial<Record<ClothingCategory, ClothingItem>> = {};
    for (const entry of cart) {
      if (entry.isEquippedOnMannequin && entry.clothingItem) {
        map[entry.clothingItem.category] = entry.clothingItem;
      }
    }
    return map;
  }, [cart]);

  async function handleApplyEraLook(eraSlug: string) {
    setApplyingEra(eraSlug);
    try {
      const genderFilter =
        build === 'male' ? 'Male' : build === 'female' ? 'Female' : 'All';
      const { items } = await api.getEra(eraSlug, { gender: genderFilter });
      const preferredGender = build === 'female' ? 'Female' : 'Male';
      const pickedIds: string[] = [];

      for (const cat of CATEGORIES) {
        const candidates = items.filter((i) => i.category === cat);
        if (candidates.length === 0) continue;
        const match =
          candidates.find((c) => c.gender === preferredGender) ||
          candidates.find((c) => c.gender === 'Unisex') ||
          candidates[0];
        pickedIds.push(match.id);
      }

      if (pickedIds.length > 0) {
        await acquireStyle(pickedIds);
      }
    } finally {
      setApplyingEra(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2 gap-1">
            <Sparkles className="h-3 w-3 text-primary" />
            Lifelike 3D Avatar &amp; PBR Cloth Fitting
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight">3D Virtual Try-On Studio</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Customize character skin tone, hair, build, and stance; tailor PBR garments to your 5
            saved Supabase body profiles in real time.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/eras">Era Catalog</Link>
          </Button>
          <Button asChild className="gap-1.5">
            <Link href="/cart">
              <ShoppingBag className="h-4 w-4" />
              Compare Prices ({cart.length})
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Lifelike Character Canvas + Direct Era Switcher + Piece Toggles */}
        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
          <MannequinScene
            measurements={draftMeasurements}
            equippedItems={equippedItems}
            build={build}
            onBuildChange={setBuild}
            pose={pose}
            onPoseChange={setPose}
            skinToneId={skinToneId}
            onSkinToneChange={setSkinToneId}
            hairStyle={hairStyle}
            onHairStyleChange={setHairStyle}
            hairColorId={hairColorId}
            onHairColorChange={setHairColorId}
          />

          {/* Direct Era Look Switcher */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wand2 className="h-4 w-4 text-primary" />
                Apply Full Era Look
              </CardTitle>
              <CardDescription>
                Dress your character in a complete head-to-toe era look (matched to your{' '}
                <span className="font-semibold capitalize text-foreground">{build}</span> build) or
                toggle individual pieces below.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {eras.map((era) => (
                <Button
                  key={era.slug}
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={applyingEra !== null}
                  onClick={() => void handleApplyEraLook(era.slug)}
                  className="gap-1.5"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: era.colorPalette[0] || '#b45309' }}
                  />
                  {applyingEra === era.slug ? `Applying ${era.decadeLabel}...` : era.decadeLabel}
                </Button>
              ))}
            </CardContent>
          </Card>

          {/* Head-to-Toe Piece Toggles */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Shirt className="h-4 w-4 text-primary" />
                Head-to-Toe Garment Toggles
              </CardTitle>
              <CardDescription>
                Toggle individual items on or off. Equipping another item in the same slot
                automatically swaps it.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {cart.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-muted/40 p-6 text-center">
                  <p className="text-sm font-medium">No clothing items in your cart yet.</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Click any era button above to try on a full outfit immediately, or browse{' '}
                    <Link href="/eras" className="font-semibold text-primary underline">
                      Era Catalog
                    </Link>
                    .
                  </p>
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {cart.map((entry) => {
                    const item = entry.clothingItem;
                    if (!item) return null;
                    const active = entry.isEquippedOnMannequin;
                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                          active
                            ? 'border-primary bg-primary/5 ring-1 ring-primary/25'
                            : 'bg-card opacity-75 hover:opacity-100'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            void updateCartItem(entry.id, {
                              isEquippedOnMannequin: !active,
                            })
                          }
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className="h-8 w-8 shrink-0 rounded-lg border border-black/15"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.category}
                              {item.era ? ` • ${item.era.decadeLabel}` : ''} • Size{' '}
                              {entry.selectedSize}
                            </p>
                          </div>
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                          <Badge
                            variant={active ? 'default' : 'outline'}
                            className="cursor-pointer gap-1"
                            onClick={() =>
                              void updateCartItem(entry.id, {
                                isEquippedOnMannequin: !active,
                              })
                            }
                          >
                            {active ? (
                              <>
                                <Eye className="h-3 w-3" />
                                On
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3" />
                                Off
                              </>
                            )}
                          </Badge>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            title="Remove from cart"
                            onClick={() => void removeCartItem(entry.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: 5-Profile Switcher & Sliders */}
        <div className="lg:col-span-5 xl:col-span-4">
          <ProfileManager />
        </div>
      </div>
    </div>
  );
}
