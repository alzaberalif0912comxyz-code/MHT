import React from 'react';
import {Crown} from 'lucide-react';
import type {DashStyle, MrfAnalysis} from '../shared/types.ts';

interface MrfRankDashboardProps {
  analysis: MrfAnalysis | null;
  styleMode: DashStyle;
  listSize: 10 | 20;
  onStyleChange: (style: DashStyle) => void;
  onListSizeChange: (size: 10 | 20) => void;
  onSelectStrategy?: (displayNumber: number) => void;
}

const THEME_MAP: Record<
  DashStyle,
  {
    frame: string;
    bg: string;
    header: string;
    box: string;
    title: string;
    accent: string;
    cream: string;
    selBg: string;
    bar: string;
  }
> = {
  'Gold Royal': {
    frame: 'border-[#E6B43C]/60 shadow-[0_0_24px_-8px_rgba(230,180,60,0.4)]',
    bg: 'bg-[#080C1A]',
    header: 'bg-[#0D1328]',
    box: 'bg-[#0E162E]',
    title: 'text-[#F5CD5F]',
    accent: 'text-[#F0C448]',
    cream: 'text-[#F5D78C]',
    selBg: 'bg-[#342D1E]',
    bar: 'bg-[#FACD50]',
  },
  'Neon Purple': {
    frame: 'border-[#9646FF]/65 shadow-[0_0_28px_-8px_rgba(150,70,255,0.45)]',
    bg: 'bg-[#110928]',
    header: 'bg-[#24114C]',
    box: 'bg-[#1E1240]',
    title: 'text-[#FFDEA0]',
    accent: 'text-[#96E1FF]',
    cream: 'text-[#D4C5FF]',
    selBg: 'bg-[#3E2478]',
    bar: 'bg-[#50DCFF]',
  },
  'Emerald Glass': {
    frame: 'border-[#348C69]/65 shadow-[0_0_24px_-8px_rgba(52,222,140,0.35)]',
    bg: 'bg-[#08100F]',
    header: 'bg-[#0C1C18]',
    box: 'bg-[#111E1C]',
    title: 'text-[#BEF5D7]',
    accent: 'text-[#CDF0DE]',
    cream: 'text-[#D7E4DE]',
    selBg: 'bg-[#183E30]',
    bar: 'bg-[#46E696]',
  },
};

function accColor(p: number): string {
  if (p < 0) return 'text-slate-400';
  if (p >= 80) return 'text-[#10F095]';
  if (p >= 70) return 'text-[#D6E63C]';
  if (p >= 60) return 'text-[#FFAA28]';
  if (p >= 55) return 'text-[#FF7D2D]';
  return 'text-[#FF3B6B]';
}

export const MrfRankDashboard: React.FC<MrfRankDashboardProps> = ({
  analysis,
  styleMode,
  listSize,
  onStyleChange,
  onListSizeChange,
  onSelectStrategy,
}) => {
  const th = THEME_MAP[styleMode];
  const strategies = analysis ? analysis.topStrategies.slice(0, listSize) : [];
  const winRate = analysis?.accuracy ?? 0;
  const sigDir = analysis?.pendingDirection;

  return (
    <div className={`overflow-hidden rounded-xl border ${th.frame} ${th.bg}`}>
      {/* Header */}
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 ${th.header}`}>
        <div className="flex items-center gap-2">
          <Crown className={`h-4 w-4 ${th.title}`} />
          <span className={`font-display text-sm font-bold tracking-wide ${th.title}`}>MRF UNLIMITED</span>
          <span className="text-xs text-slate-400">·</span>
          <span className="text-xs text-slate-400">245 Engines</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-black/30 p-0.5 text-[11px]">
            {(['Neon Purple', 'Gold Royal', 'Emerald Glass'] as DashStyle[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onStyleChange(s)}
                className={`whitespace-nowrap rounded-md px-2 py-1 font-medium transition-colors ${
                  styleMode === s ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {s.split(' ')[0]}
              </button>
            ))}
          </div>
          <div className="flex items-center rounded-lg bg-black/30 p-0.5 text-[11px]">
            {([10, 20] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onListSizeChange(sz)}
                className={`whitespace-nowrap rounded-md px-2 py-1 font-mono font-semibold transition-colors ${
                  listSize === sz ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Top {sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Selected Strategy Summary */}
      <div className="grid grid-cols-2 gap-px border-b border-white/10 bg-white/5 sm:grid-cols-5">
        <div className={`col-span-2 px-4 py-2.5 sm:col-span-2 ${th.box}`}>
          <div className="text-[11px] text-slate-400">Active Engine</div>
          <div className={`mt-0.5 truncate font-mono text-xs font-bold ${th.accent}`}>
            {analysis
              ? `${analysis.autoMode ? 'AUTO' : 'MAN'} #${analysis.selectedDisplayNumber} ${analysis.selectedName}`
              : 'Scanning...'}
          </div>
        </div>
        <div className={`px-3 py-2.5 ${th.box}`}>
          <div className="text-[11px] text-slate-400">Win / Loss</div>
          <div className="mt-0.5 font-mono text-xs font-bold tabular-nums">
            <span className="text-[#10F095]">{analysis?.wins ?? 0}W</span>
            <span className="mx-1 text-slate-500">·</span>
            <span className="text-[#FF3B6B]">{analysis?.losses ?? 0}L</span>
          </div>
        </div>
        <div className={`px-3 py-2.5 ${th.box}`}>
          <div className="text-[11px] text-slate-400">Accuracy</div>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full ${th.bar}`} style={{width: `${Math.min(100, winRate)}%`}} />
            </div>
            <span className="font-mono text-xs font-bold text-white tabular-nums">{winRate.toFixed(1)}%</span>
          </div>
        </div>
        <div className={`flex items-center justify-center px-3 py-2.5 ${sigDir === 'CALL' ? 'bg-[#0E783C]' : sigDir === 'PUT' ? 'bg-[#961E2D]' : th.box}`}>
          <span className="font-mono text-xs font-bold text-white">
            {sigDir ? (sigDir === 'CALL' ? '▲ BUY' : '▼ SELL') : 'WAIT'}
            {analysis?.pendingIsMtg ? ' MTG' : ''}
          </span>
        </div>
      </div>

      {/* Strategy Ranking Grid */}
      <div className="grid grid-cols-1 gap-px bg-white/5 sm:grid-cols-2">
        {strategies.length === 0 ? (
          <div className="col-span-2 px-4 py-6 text-center text-xs text-slate-400">
            Waiting for candle data to rank all 245 MRF strategies...
          </div>
        ) : (
          strategies.map((st, idx) => (
            <button
              key={st.index}
              type="button"
              onClick={() => onSelectStrategy?.(st.displayNumber)}
              className={`flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-white/10 ${
                st.pendingDirection === 'CALL'
                  ? 'bg-[#0E783C]/65'
                  : st.pendingDirection === 'PUT'
                    ? 'bg-[#961E2D]/65'
                    : st.isSelected
                      ? th.selBg
                      : th.box
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="w-5 shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">{idx + 1}.</span>
                <span className={`truncate font-mono text-xs font-semibold ${st.isSelected ? th.accent : 'text-slate-100'}`}>
                  #{st.displayNumber} {st.name}
                  {st.isSelected ? ' ★' : ''}
                </span>
                {st.pendingDirection && (
                  <span className="shrink-0 font-mono text-[10px] font-bold text-white">
                    {st.pendingDirection === 'CALL' ? 'BUY' : 'SELL'}
                    {st.pendingIsMtg ? ' MTG' : ''}
                  </span>
                )}
              </div>
              <div className="shrink-0 text-right font-mono text-[11px] font-bold tabular-nums">
                <span className={accColor(st.total > 0 ? st.accuracy : -1)}>
                  {st.total > 0 ? `${st.wins}W ${st.losses}L · ${st.accuracy.toFixed(0)}%` : '—'}
                </span>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Footer credit */}
      <div className={`border-t border-white/10 px-4 py-1.5 text-center font-mono text-[11px] ${th.header} ${th.accent}`}>
        MRF UNLIMITED ENGINE · {analysis?.rating ?? 'NO DATA'}
      </div>
    </div>
  );
};
