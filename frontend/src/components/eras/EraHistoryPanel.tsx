import { Palette } from 'lucide-react';
import { Era } from '@/types/erafit';

export function EraHistoryPanel({ era }: { era: Era }) {
  return (
    <div className="grid divide-y divide-white/[0.08] overflow-hidden rounded-md border border-white/[0.08] bg-[#111115] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
      <div className="space-y-4 p-6 sm:p-7 lg:col-span-8">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.2em]">
          <span className="text-[#D8B979]">Cultural Archive</span>
          <span className="text-white/20">&bull;</span>
          <span className="text-[#9A958C]">{era.decadeLabel}</span>
        </div>

        <div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#F5F1E8] sm:text-4xl">
            {era.name}
          </h2>
          <p className="mt-1 font-serif text-lg italic text-[#D8B979]">{era.tagline}</p>
        </div>

        <p className="text-sm leading-relaxed text-[#9A958C]">{era.historySummary}</p>

        <div className="border-l-2 border-[#D8B979] pl-4 text-xs leading-relaxed text-[#F5F1E8]">
          <span className="font-semibold uppercase tracking-wider text-[#D8B979]">
            Indian &amp; Cultural Context —{' '}
          </span>
          {era.culturalNotes}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-6 bg-[#18181E]/55 p-6 sm:p-7 lg:col-span-4">
        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[#9A958C]">
            Key Era Silhouettes
          </p>
          <div className="flex flex-wrap gap-1.5">
            {era.keySilhouettes.map((sil) => (
              <span
                key={sil}
                className="rounded-sm border border-white/[0.08] bg-[#18181E] px-2.5 py-1 text-xs font-medium text-[#F5F1E8]"
              >
                {sil}
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-3 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#9A958C]">
            <Palette className="h-3.5 w-3.5 text-[#D8B979]" />
            Signature Palette
          </p>
          <div className="flex items-center gap-2.5">
            {era.colorPalette.map((hex) => (
              <span
                key={hex}
                className="h-7 w-7 rounded-full border border-white/25"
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
