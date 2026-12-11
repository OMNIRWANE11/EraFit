'use client';

import Link from 'next/link';
import { Box, Check, Plus, ShoppingBag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { getLowestStartingOffer } from '@/lib/pricing';
import { formatInr } from '@/lib/utils';
import { ClothingItem } from '@/types/erafit';

interface ClothingCardProps {
  item: ClothingItem;
  inCart: boolean;
  onAdd: (itemId: string) => void;
}

export function ClothingCard({ item, inCart, onAdd }: ClothingCardProps) {
  const bestOffer = getLowestStartingOffer(item.offers);

  return (
    <Card className="flex h-full flex-col overflow-hidden transition hover:border-primary/40 hover:shadow-md">
      {/* Parametric Swatch Preview Banner */}
      <div
        className="relative flex h-28 items-end justify-between p-4"
        style={{
          background: `linear-gradient(135deg, ${item.colorHex} 0%, ${
            item.secondaryColorHex || item.colorHex
          } 100%)`,
        }}
      >
        <div className="flex gap-1.5">
          <Badge className="bg-black/65 text-white backdrop-blur-sm">{item.category}</Badge>
          <Badge variant="secondary" className="bg-white/90 text-foreground">
            {item.gender}
          </Badge>
        </div>
        {bestOffer && (
          <div className="rounded-lg bg-white/95 px-2.5 py-1 text-right shadow-sm">
            <p className="text-[10px] font-medium uppercase text-muted-foreground">
              From ({bestOffer.platform})
            </p>
            <p className="text-sm font-bold text-foreground">{formatInr(bestOffer.priceInr)}</p>
          </div>
        )}
      </div>

      <CardHeader className="pb-2">
        <h3 className="text-base font-bold leading-snug text-foreground">{item.name}</h3>
        <p className="text-xs font-medium text-muted-foreground">Fabric: {item.fabric}</p>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
        <div className="flex flex-wrap gap-1">
          {item.occasions.slice(0, 3).map((occ) => (
            <span
              key={occ}
              className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
            >
              {occ}
            </span>
          ))}
        </div>
      </CardContent>

      <CardFooter className="gap-2 border-t bg-muted/20 p-3.5">
        <Button
          type="button"
          size="sm"
          variant={inCart ? 'secondary' : 'default'}
          className="flex-1 gap-1.5"
          onClick={() => onAdd(item.id)}
        >
          {inCart ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              In Cart
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </>
          )}
        </Button>
        <Button asChild size="sm" variant="outline" className="gap-1">
          <Link href="/try-on" title="Preview on 3D mannequin">
            <Box className="h-3.5 w-3.5 text-primary" />
            3D
          </Link>
        </Button>
        {inCart && (
          <Button asChild size="sm" variant="outline" className="px-2.5" title="View in Cart">
            <Link href="/cart">
              <ShoppingBag className="h-3.5 w-3.5" />
            </Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
