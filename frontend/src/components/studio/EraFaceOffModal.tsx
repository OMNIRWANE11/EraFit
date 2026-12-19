'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  Download,
  Loader2,
  Palette,
  Ruler,
  ShoppingBag,
  Sparkles,
  Swords,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getLowestStartingOffer } from '@/lib/pricing';
import { FashionModel, TryOnResult } from '@/lib/studioApi';
import { cn, formatInr } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';
import { ClothingItem, ClothingSize, Era } from '@/types/erafit';

export interface FaceOffLookEntry {
  id: string;
  result: TryOnResult;
  garments: ClothingItem[];
  eraName: string;
}

interface EraFaceOffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeModel: FashionModel | null;
  eras: Era[];
  looks: FaceOffLookEntry[];
  generatingComparison: boolean;
  onGenerateSecondLook: (eraSlug: string) => Promise<void>;
  onAddToCart: (garmentIds: string[], recommendedSize: string | null) => Promise<void>;
}

const VALID_CART_SIZES: ClothingSize[] = ['S', 'M', 'L', 'XL', 'XXL'];

export function toCartSize(rec?: string | null): ClothingSize {
  if (!rec) return 'M';
  if (rec === 'XS') return 'S';
  return VALID_CART_SIZES.includes(rec as ClothingSize) ? (rec as ClothingSize) : 'M';
}

function computeLookBestTotal(garments: ClothingItem[]): number {
  return garments.reduce((sum, item) => {
    const best = getLowestStartingOffer(item.offers);
    return sum + (best?.priceInr ?? 0);
  }, 0);
}

function loadCanvasImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function EraFaceOffModal({
  open,
  onOpenChange,
  activeModel,
  eras,
  looks,
  generatingComparison,
  onGenerateSecondLook,
  onAddToCart,
}: EraFaceOffModalProps) {
  const pushToast = useEraFitStore((s) => s.pushToast);

  const [lookAId, setLookAId] = React.useState<string>('');
  const [lookBId, setLookBId] = React.useState<string>('');
  const [quickEraSlug, setQuickEraSlug] = React.useState<string>('1990s');
  const [addingSide, setAddingSide] = React.useState<'A' | 'B' | null>(null);
  const [exporting, setExporting] = React.useState(false);

  React.useEffect(() => {
    if (!open || looks.length === 0) return;

    setLookAId((prev) =>
      prev && looks.some((l) => l.id === prev) ? prev : looks[0].id
    );

    if (looks.length >= 2) {
      setLookBId((prev) =>
        prev && looks.some((l) => l.id === prev) && prev !== looks[0].id
          ? prev
          : looks[1].id
      );
    } else {
      setLookBId('');
      const otherEra = eras.find((e) => e.slug !== looks[0].result.eraSlug);
      if (otherEra) setQuickEraSlug(otherEra.slug);
    }
  }, [open, looks, eras]);

  const lookA = looks.find((l) => l.id === lookAId) || looks[0] || null;
  const lookB =
    looks.find((l) => l.id === lookBId && l.id !== lookA?.id) ||
    looks.find((l) => l.id !== lookA?.id) ||
    null;

  async function handleQuickAdd(side: 'A' | 'B', look: FaceOffLookEntry) {
    setAddingSide(side);
    try {
      await onAddToCart(
        look.garments.map((g) => g.id),
        look.result.recommendedSize
      );
    } finally {
      setAddingSide(null);
    }
  }

  async function handleDownloadPollCard() {
    if (!lookA || !lookB) return;
    setExporting(true);

    try {
      const width = 1200;
      const height = 920;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#FFF7ED');
      bgGrad.addColorStop(0.5, '#FFFFFF');
      bgGrad.addColorStop(1, '#FEF3C7');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Header Banner
      ctx.fillStyle = '#EA580C';
      drawRoundedRect(ctx, 48, 36, width - 96, 108, 22);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 34px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText('Which look should I buy?  Option A  vs  Option B', 84, 92);

      ctx.fillStyle = '#FFEDD5';
      ctx.font = '600 18px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(
        `Model: ${activeModel?.name || 'EraFit Model'} (${Math.round(
          activeModel?.heightCm || 165
        )} cm, ${activeModel?.computedBuild || 'AVERAGE'})  •  EraFit AI Studio`,
        84,
        125
      );

      const cards: Array<{ tag: string; color: string; look: FaceOffLookEntry; x: number }> = [
        { tag: 'OPTION A', color: '#EA580C', look: lookA, x: 48 },
        { tag: 'OPTION B', color: '#0F172A', look: lookB, x: 616 },
      ];

      for (const card of cards) {
        const cardW = 536;
        const cardH = 696;
        const cardY = 168;

        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, card.x, cardY, cardW, cardH, 24);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = card.color;
        ctx.stroke();

        // Image area
        const imgX = card.x + 24;
        const imgY = cardY + 24;
        const imgW = cardW - 48;
        const imgH = 490;

        ctx.save();
        drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 16);
        ctx.clip();

        let drewImage = false;
        if (card.look.result.resultImageUrl) {
          try {
            const loaded = await loadCanvasImage(card.look.result.resultImageUrl);
            const scale = Math.max(imgW / loaded.width, imgH / loaded.height);
            const drawW = loaded.width * scale;
            const drawH = loaded.height * scale;
            const offsetX = imgX + (imgW - drawW) / 2;
            const offsetY = imgY + (imgH - drawH) / 2;
            ctx.drawImage(loaded, offsetX, offsetY, drawW, drawH);
            drewImage = true;
          } catch {
            // Fallback below if CORS restricts image export
          }
        }

        if (!drewImage) {
          const fallbackGrad = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
          fallbackGrad.addColorStop(0, '#1E1B4B');
          fallbackGrad.addColorStop(1, '#431407');
          ctx.fillStyle = fallbackGrad;
          ctx.fillRect(imgX, imgY, imgW, imgH);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 24px system-ui, sans-serif';
          ctx.fillText(card.look.eraName, imgX + 24, imgY + 230);
        }
        ctx.restore();

        // Option Badge
        ctx.fillStyle = card.color;
        drawRoundedRect(ctx, imgX + 16, imgY + 16, 134, 38, 10);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 17px system-ui, sans-serif';
        ctx.fillText(card.tag, imgX + 34, imgY + 41);

        // Footer Details inside card
        const totalInr = computeLookBestTotal(card.look.garments);
        ctx.fillStyle = '#0F172A';
        ctx.font = '800 24px system-ui, sans-serif';
        ctx.fillText(card.look.eraName, card.x + 24, cardY + 552);

        ctx.fillStyle = '#475569';
        ctx.font = '600 18px system-ui, sans-serif';
        ctx.fillText(
          `Size ${card.look.result.recommendedSize || 'M'}  •  Color Harmony ${
            card.look.result.colorHarmonyScore ?? 90
          }/100`,
          card.x + 24,
          cardY + 588
        );

        ctx.fillStyle = '#047857';
        ctx.font = '800 28px system-ui, sans-serif';
        ctx.fillText(`Best Store Total: ₹${totalInr.toLocaleString('en-IN')}`, card.x + 24, cardY + 636);

        ctx.fillStyle = '#64748B';
        ctx.font = '500 15px system-ui, sans-serif';
        const itemSummary = card.look.garments.map((g) => g.name).join(' • ').slice(0, 56);
        ctx.fillText(itemSummary, card.x + 24, cardY + 668);
      }

      // Bottom Caption
      ctx.fillStyle = '#475569';
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillText(
        'Vote A or B in WhatsApp! • Compare live prices on Amazon, Flipkart, Myntra & Meesho',
        48,
        height - 20
      );

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `erafit-poll-${lookA.result.eraSlug}-vs-${lookB.result.eraSlug}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      pushToast({
        title: 'WhatsApp Poll Card Downloaded!',
        description: 'Ready to share A vs B in your group chat.',
      });
    } catch (err) {
      pushToast({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Could not export poll image.',
        variant: 'error',
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-5xl max-h-[90vh] overflow-y-auto"
    >
      <DialogHeader>
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <Badge variant="warning" className="gap-1">
            <Swords className="h-3 w-3" />
            Era Face-Off Comparison
          </Badge>
          {activeModel && (
            <Badge variant="outline" className="text-[11px]">
              Model: {activeModel.name}
            </Badge>
          )}
        </div>
        <DialogTitle className="text-2xl">Compare Two Looks Side-by-Side</DialogTitle>
        <DialogDescription>
          Compare recommended sizes, undertone color harmony, and lowest Indian store totals—then
          download a WhatsApp poll card for friends.
        </DialogDescription>
      </DialogHeader>

      {!lookA ? (
        <div className="rounded-2xl border border-dashed bg-muted/30 p-10 text-center text-sm text-muted-foreground">
          Generate at least one try-on look first to compare outfits side-by-side.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            {/* LOOK A */}
            <FaceOffColumn
              sideLabel="Option A"
              accentClass="border-orange-500 ring-1 ring-orange-500/20"
              badgeClass="bg-orange-600 text-white"
              look={lookA}
              allLooks={looks}
              onSelectLookId={setLookAId}
              adding={addingSide === 'A'}
              onAdd={() => void handleQuickAdd('A', lookA)}
            />

            {/* LOOK B (Either existing second look or quick-generate second era) */}
            {lookB ? (
              <FaceOffColumn
                sideLabel="Option B"
                accentClass="border-border"
                badgeClass="bg-foreground text-background"
                look={lookB}
                allLooks={looks.filter((l) => l.id !== lookA.id)}
                onSelectLookId={setLookBId}
                adding={addingSide === 'B'}
                onAdd={() => void handleQuickAdd('B', lookB)}
              />
            ) : (
              <div className="flex flex-col justify-between rounded-2xl border border-dashed border-orange-300 bg-orange-50/40 p-5">
                <div className="space-y-3">
                  <Badge variant="outline" className="bg-card">
                    Option B • Challenger Look
                  </Badge>
                  <h3 className="text-lg font-bold text-foreground">
                    Pick a second Era to pit against {lookA.eraName}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Click an era below to render Look B on <strong>{activeModel?.name}</strong> and
                    unlock side-by-side sizing, price diff, and WhatsApp poll export.
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    {eras
                      .filter((e) => e.slug !== lookA.result.eraSlug)
                      .map((era) => (
                        <button
                          key={era.slug}
                          type="button"
                          onClick={() => setQuickEraSlug(era.slug)}
                          className={cn(
                            'rounded-xl border px-3 py-2 text-left text-xs font-bold transition',
                            quickEraSlug === era.slug
                              ? 'border-orange-600 bg-orange-600 text-white'
                              : 'bg-card text-foreground hover:border-orange-400'
                          )}
                        >
                          {era.decadeLabel}
                        </button>
                      ))}
                  </div>
                </div>

                <Button
                  type="button"
                  size="lg"
                  disabled={generatingComparison}
                  onClick={() => void onGenerateSecondLook(quickEraSlug)}
                  className="mt-5 w-full gap-2"
                >
                  {generatingComparison ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating {quickEraSlug.toUpperCase()} Look...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate {quickEraSlug.toUpperCase()} Challenger Look
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Bottom Bar with WhatsApp Poll Export */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <p className="text-xs text-muted-foreground">
              {lookA && lookB
                ? 'Ready to share! Export creates a high-res A vs B PNG image for WhatsApp.'
                : 'Generate a second look in Option B to download your A vs B WhatsApp poll card.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button
                type="button"
                disabled={!lookA || !lookB || exporting}
                onClick={() => void handleDownloadPollCard()}
                className="gap-2"
              >
                {exporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Exporting PNG...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Download Poll Card
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}

interface FaceOffColumnProps {
  sideLabel: string;
  accentClass: string;
  badgeClass: string;
  look: FaceOffLookEntry;
  allLooks: FaceOffLookEntry[];
  onSelectLookId: (id: string) => void;
  adding: boolean;
  onAdd: () => void;
}

function FaceOffColumn({
  sideLabel,
  accentClass,
  badgeClass,
  look,
  allLooks,
  onSelectLookId,
  adding,
  onAdd,
}: FaceOffColumnProps) {
  const totalInr = computeLookBestTotal(look.garments);
  const recSize = look.result.recommendedSize || 'M';
  const cartSize = toCartSize(recSize);

  return (
    <div className={cn('space-y-3 rounded-2xl border bg-card p-4', accentClass)}>
      <div className="flex items-center justify-between gap-2">
        <span className={cn('rounded-lg px-2.5 py-1 text-xs font-extrabold', badgeClass)}>
          {sideLabel}
        </span>

        {allLooks.length > 1 ? (
          <select
            aria-label={`Choose look for ${sideLabel}`}
            value={look.id}
            onChange={(e) => onSelectLookId(e.target.value)}
            className="h-8 max-w-[200px] rounded-lg border border-input bg-background px-2 text-xs font-semibold text-foreground"
          >
            {allLooks.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.eraName} ({entry.result.fitPreference})
              </option>
            ))}
          </select>
        ) : (
          <Badge variant="outline" className="text-[11px]">
            {look.result.fitPreference} Fit
          </Badge>
        )}
      </div>

      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border bg-muted">
        {look.result.resultImageUrl ? (
          <Image
            src={look.result.resultImageUrl}
            alt={look.eraName}
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            Preview Unavailable
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-foreground">{look.eraName}</h3>
            <p className="text-xs text-muted-foreground">
              {look.garments.length} piece(s) • {look.result.scene.replace(/_/g, ' ')}
            </p>
          </div>
          <p className="text-lg font-extrabold text-emerald-700">{formatInr(totalInr)}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" className="gap-1 text-xs">
            <Ruler className="h-3 w-3 text-orange-600" />
            Size {recSize}
          </Badge>
          <Badge variant="success" className="gap-1 text-xs">
            <Palette className="h-3 w-3" />
            Harmony {look.result.colorHarmonyScore ?? 90}/100
          </Badge>
        </div>

        <div className="flex flex-wrap gap-1">
          {look.garments.map((g) => (
            <span
              key={g.id}
              className="rounded-md border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              {g.name}
            </span>
          ))}
        </div>
      </div>

      <Button
        type="button"
        size="sm"
        disabled={adding || look.garments.length === 0}
        onClick={onAdd}
        className="w-full gap-1.5"
      >
        <ShoppingBag className="h-3.5 w-3.5" />
        {adding ? 'Adding...' : `Add Size ${cartSize} Look to Cart`}
      </Button>
    </div>
  );
}
