import { BookOpen, Palette, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Era } from '@/types/erafit';

export function EraHistoryPanel({ era }: { era: Era }) {
  return (
    <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-card via-card to-amber-50/40">
      <CardContent className="grid gap-6 p-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="gap-1">
              <BookOpen className="h-3 w-3" />
              Style History &amp; Cultural Notes
            </Badge>
            <Badge variant="outline">{era.decadeLabel}</Badge>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {era.name}
          </h2>
          <p className="text-sm font-medium text-primary">{era.tagline}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{era.historySummary}</p>
          <div className="rounded-xl border bg-background/80 p-3.5 text-xs leading-relaxed text-foreground">
            <span className="font-semibold text-primary">Cultural &amp; Indian Context: </span>
            {era.culturalNotes}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border bg-background/70 p-4 lg:col-span-4">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Key Era Silhouettes
            </p>
            <div className="flex flex-wrap gap-1.5">
              {era.keySilhouettes.map((sil) => (
                <Badge key={sil} variant="secondary">
                  {sil}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Palette className="h-3.5 w-3.5 text-primary" />
              Signature Color Palette
            </p>
            <div className="flex items-center gap-2">
              {era.colorPalette.map((hex) => (
                <div key={hex} className="flex flex-col items-center gap-1">
                  <span
                    className="h-7 w-7 rounded-full border border-black/15 shadow-sm"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
