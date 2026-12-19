'use client';

import * as React from 'react';
import Image from 'next/image';
import { Download, Loader2, ShoppingBag, Sparkles } from 'lucide-react';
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

      // Alabaster Editorial Background
      ctx.fillStyle = '#F6F4EF';
      ctx.fillRect(0, 0, width, height);

      // Obsidian Header Banner
      ctx.fillStyle = '#121212';
      drawRoundedRect(ctx, 48, 36, width - 96, 108, 8);
      ctx.fill();

      ctx.fillStyle = '#F8F6F2';
      ctx.font = '600 32px Georgia, serif';
      ctx.fillText('Which look should I wear?   Look A  vs  Look B', 84, 90);

      ctx.fillStyle = '#D5CFC6';
      ctx.font = '500 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `Model: ${activeModel?.name || 'EraFit Model'} (${Math.round(
          activeModel?.heightCm || 165
        )} cm, ${activeModel?.computedBuild || 'AVERAGE'})  •  EraFit Atelier`,
        84,
        122
      );

      const cards: Array<{ tag: string; accent: string; look: FaceOffLookEntry; x: number }> = [
        { tag: 'OPTION A', accent: '#B85D3B', look: lookA, x: 48 },
        { tag: 'OPTION B', accent: '#121212', look: lookB, x: 616 },
      ];

      for (const card of cards) {
        const cardW = 536;
        const cardH = 696;
        const cardY = 168;

        ctx.fillStyle = '#FCFBF8';
        drawRoundedRect(ctx, card.x, cardY, cardW, cardH, 8);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = card.accent;
        ctx.stroke();

        // Image area
        const imgX = card.x + 24;
        const imgY = cardY + 24;
        const imgW = cardW - 48;
        const imgH = 490;

        ctx.save();
        drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 4);
        ctx.clip();

        let drewImage = false;
        if (card.look.result.resultImageUrl) {
          try {
            const loaded = await loadCanvasImage(card.look.result.resultImageUrl);
            const scale = Math.max(imgW / loaded.width, imgH / loaded.height);
            const drawW = loaded.width * scale;
            const drawH = loaded.height * scale;
            const offsetX = imgX + (imgW - drawW) / 2;
            const offsetY = imgY; // Preserve head framing at top
            ctx.drawImage(loaded, offsetX, offsetY, drawW, drawH);
            drewImage = true;
          } catch {
            // Fallback below if CORS restricts image export
          }
        }

        if (!drewImage) {
          ctx.fillStyle = '#161513';
          ctx.fillRect(imgX, imgY, imgW, imgH);
          ctx.fillStyle = '#F8F6F2';
          ctx.font = '600 24px Georgia, serif';
          ctx.fillText(card.look.eraName, imgX + 24, imgY + 230);
        }
        ctx.restore();

        // Option Tag
        ctx.fillStyle = card.accent;
        drawRoundedRect(ctx, imgX + 14, imgY + 14, 126, 34, 4);
        ctx.fill();
        ctx.fillStyle = '#F8F6F2';
        ctx.font = '600 14px system-ui, sans-serif';
        ctx.fillText(card.tag, imgX + 28, imgY + 36);

        // Footer Details inside card
        const totalInr = computeLookBestTotal(card.look.garments);
        ctx.fillStyle = '#121212';
        ctx.font = '600 24px Georgia, serif';
        ctx.fillText(card.look.eraName, card.x + 24, cardY + 552);

        ctx.fillStyle = '#6B655E';
        ctx.font = '500 17px system-ui, sans-serif';
        ctx.fillText(
          `Size ${card.look.result.recommendedSize || 'M'}  •  Harmony ${
            card.look.result.colorHarmonyScore ?? 90
          }/100`,
          card.x + 24,
          cardY + 586
        );

        ctx.fillStyle = '#121212';
        ctx.font = '700 26px system-ui, sans-serif';
        ctx.fillText(
          `Best Store Total: ₹${totalInr.toLocaleString('en-IN')}`,
          card.x + 24,
          cardY + 634
        );

        ctx.fillStyle = '#6B655E';
        ctx.font = '400 14px system-ui, sans-serif';
        const itemSummary = card.look.garments.map((g) => g.name).join(' • ').slice(0, 58);
        ctx.fillText(itemSummary, card.x + 24, cardY + 668);
      }

      // Bottom Caption
      ctx.fillStyle = '#6B655E';
      ctx.font = '500 16px system-ui, sans-serif';
      ctx.fillText(
        'Vote A or B in WhatsApp! • Live INR comparison across Amazon, Flipkart, Myntra & Meesho',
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
        title: 'Poll Card Downloaded',
        description: 'Ready to share Look A vs Look B on WhatsApp.',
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
      className="max-h-[90vh] max-w-5xl overflow-y-auto"
    >
      <DialogHeader>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B85D3B]">
            Side-by-Side Fitting
          </span>
          {activeModel && (
            <span className="text-xs text-[#6B655E]">Model: {activeModel.name}</span>
          )}
        </div>
        <DialogTitle className="text-3xl">Compare Two Looks Side-by-Side</DialogTitle>
        <DialogDescription>
          Evaluate fit predictions, undertone color harmony, and lowest Indian store totals—then
          export an A vs B WhatsApp poll card.
        </DialogDescription>
      </DialogHeader>

      {!lookA ? (
        <div className="rounded-md border border-dashed border-[#E4DFD7] bg-[#F6F4EF]/50 p-10 text-center text-sm text-[#6B655E]">
          Render at least one try-on look first to compare silhouettes side-by-side.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            {/* LOOK A */}
            <FaceOffColumn
              sideLabel="Option A"
              accentClass="border-[#B85D3B]"
              badgeClass="bg-[#B85D3B] text-[#F8F6F2]"
              look={lookA}
              allLooks={looks}
              onSelectLookId={setLookAId}
              adding={addingSide === 'A'}
              onAdd={() => void handleQuickAdd('A', lookA)}
            />

            {/* LOOK B */}
            {lookB ? (
              <FaceOffColumn
                sideLabel="Option B"
                accentClass="border-[#121212]"
                badgeClass="bg-[#121212] text-[#F8F6F2]"
                look={lookB}
                allLooks={looks.filter((l) => l.id !== lookA.id)}
                onSelectLookId={setLookBId}
                adding={addingSide === 'B'}
                onAdd={() => void handleQuickAdd('B', lookB)}
              />
            ) : (
              <div className="flex flex-col justify-between rounded-md border border-dashed border-[#E4DFD7] bg-[#F6F4EF]/60 p-6">
                <div className="space-y-3">
                  <span className="inline-block rounded-sm border border-[#E4DFD7] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-[#6B655E]">
                    Option B &bull; Challenger
                  </span>
                  <h3 className="font-serif text-2xl font-semibold text-[#121212]">
                    Pair another era against {lookA.eraName}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#6B655E]">
                    Choose a decade to render Option B on{' '}
                    <strong className="font-medium text-[#121212]">{activeModel?.name}</strong> and
                    unlock side-by-side pricing &amp; WhatsApp poll export.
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
                            'rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors',
                            quickEraSlug === era.slug
                              ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                              : 'border-[#E4DFD7] bg-[#FFFFFF] text-[#121212] hover:border-[#121212]'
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
                  className="mt-6 w-full gap-2"
                >
                  {generatingComparison ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating {quickEraSlug.toUpperCase()} Look...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-[#B85D3B]" />
                      Render {quickEraSlug.toUpperCase()} Challenger
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Bottom Bar with WhatsApp Poll Export */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DFD7] pt-5">
            <p className="text-xs text-[#6B655E]">
              {lookA && lookB
                ? 'Ready to export an A vs B PNG image sized for WhatsApp group polls.'
                : 'Generate Option B to unlock the WhatsApp poll image export.'}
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
    <div className={cn('space-y-4 rounded-md border bg-[#FFFFFF] p-4', accentClass)}>
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            'rounded-sm px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider',
            badgeClass
          )}
        >
          {sideLabel}
        </span>

        {allLooks.length > 1 ? (
          <select
            aria-label={`Choose look for ${sideLabel}`}
            value={look.id}
            onChange={(e) => onSelectLookId(e.target.value)}
            className="h-8 max-w-[200px] rounded-md border border-[#E4DFD7] bg-[#FCFBF8] px-2 text-xs font-medium text-[#121212]"
          >
            {allLooks.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.eraName} ({entry.result.fitPreference})
              </option>
            ))}
          </select>
        ) : (
          <span className="text-[11px] font-medium text-[#6B655E]">
            {look.result.fitPreference} Fit
          </span>
        )}
      </div>

      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm border border-[#E4DFD7] bg-[#161513]">
        {look.result.resultImageUrl ? (
          <Image
            src={look.result.resultImageUrl}
            alt={look.eraName}
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover object-top"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[#A9A299]">
            Preview Unavailable
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#121212]">{look.eraName}</h3>
            <p className="text-xs text-[#6B655E]">
              {look.garments.length} piece(s) &bull; {look.result.scene.replace(/_/g, ' ')}
            </p>
          </div>
          <p className="font-serif text-xl font-semibold text-[#121212]">
            {formatInr(totalInr)}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-[#E4DFD7] pt-2.5 text-xs">
          <span className="text-[#121212]">
            Size <strong className="font-semibold">{recSize}</strong>
          </span>
          <span className="text-[#E4DFD7]">&bull;</span>
          <span className="text-[#B85D3B]">
            Harmony {look.result.colorHarmonyScore ?? 90}/100
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {look.garments.map((g) => (
            <span
              key={g.id}
              className="rounded-sm border border-[#E4DFD7] bg-[#F6F4EF] px-2 py-0.5 text-[11px] text-[#6B655E]"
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
