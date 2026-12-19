import { Palette } from 'lucide-react';
import { Era } from '@/types/erafit';

export function EraHistoryPanel({ era }: { era: Era }) {
  return (
    <div className="grid divide-y divide-[#E4DFD7] overflow-hidden rounded-md border border-[#E4DFD7] bg-[#FCFBF8] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
      <div className="space-y-4 p-6 sm:p-7 lg:col-span-8">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.2em]">
          <span className="text-[#B85D3B]">Cultural Archive</span>
          <span className="text-[#E4DFD7]">&bull;</span>
          <span className="text-[#6B655E]">{era.decadeLabel}</span>
        </div>

        <div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#121212] sm:text-4xl">
            {era.name}
          </h2>
          <p className="mt-1 font-serif text-lg italic text-[#B85D3B]">{era.tagline}</p>
        </div>

        <p className="text-sm leading-relaxed text-[#6B655E]">{era.historySummary}</p>

        <div className="border-l-2 border-[#B85D3B] pl-4 text-xs leading-relaxed text-[#121212]">
          <span className="font-semibold uppercase tracking-wider text-[#B85D3B]">
            Indian &amp; Cultural Context —{' '}
          </span>
          {era.culturalNotes}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-6 bg-[#F6F4EF]/45 p-6 sm:p-7 lg:col-span-4">
        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B655E]">
            Key Era Silhouettes
          </p>
          <div className="flex flex-wrap gap-1.5">
            {era.keySilhouettes.map((sil) => (
              <span
                key={sil}
                className="rounded-sm border border-[#E4DFD7] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#121212]"
              >
                {sil}
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-3 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B655E]">
            <Palette className="h-3.5 w-3.5 text-[#B85D3B]" />
            Signature Palette
          </p>
          <div className="flex items-center gap-2.5">
            {era.colorPalette.map((hex) => (
              <span
                key={hex}
                className="h-7 w-7 rounded-full border border-black/15"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
