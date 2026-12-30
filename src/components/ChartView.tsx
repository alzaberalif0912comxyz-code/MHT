import React, {useEffect, useMemo, useState} from 'react';
import {Radio, RefreshCw} from 'lucide-react';
import {LiveCandleChart} from './LiveCandleChart.tsx';
import {MrfRankDashboard} from './MrfRankDashboard.tsx';
import {formatEpochInTz, formatPairSlash, formatTzLabel} from '../shared/formatters.ts';
import type {
  BotConfigUpdate,
  Candle,
  MarketPair,
  MrfAnalysis,
  PublicBotConfig,
} from '../shared/types.ts';

interface ChartViewProps {
  config: PublicBotConfig;
  pairs: MarketPair[];
  activePair: string;
  timeframe: number;
  candles: Candle[];
  analysis: MrfAnalysis | null;
  loading: boolean;
  error: string | null;
  botRunning: boolean;
  onPairChange: (symbol: string) => void;
  onTimeframeChange: (tf: number) => void;
  onRefresh: () => void;
  onUpdateConfig: (patch: BotConfigUpdate) => Promise<void>;
}

export const ChartView: React.FC<ChartViewProps> = ({
  config,
  pairs,
  activePair,
  timeframe,
  candles,
  analysis,
  loading,
  error,
  botRunning,
  onPairChange,
  onTimeframeChange,
  onRefresh,
  onUpdateConfig,
}) => {
  const [showEma, setShowEma] = useState(true);
  const [showBands, setShowBands] = useState(false);
  const [showZones, setShowZones] = useState(true);
  const [showChannel, setShowChannel] = useState(true);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    const tick = () => {
      const nowSec = Math.floor(Date.now() / 1000);
      const rem = timeframe - (nowSec % timeframe);
      setCountdown(rem);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timeframe]);

  const sortedPairs = useMemo(
    () =>
      pairs
        .slice()
        .sort((a, b) => Number(b.open) - Number(a.open) || b.payout - a.payout),
    [pairs],
  );

  const pairMeta = pairs.find((p) => p.symbol === activePair);
  const pairDisplay = pairMeta?.name || formatPairSlash(activePair);
  const payout = pairMeta?.payout ?? candles[candles.length - 1]?.payout ?? 80;
  const pressure = analysis?.pressure ?? {buyers: 50, sellers: 50, delta: 0, label: '0%', bullish: true};
  const dir = analysis?.pendingDirection;
  const lastCandle = candles[candles.length - 1];
  const nextEntryEpoch = lastCandle ? lastCandle.epoch + timeframe : 0;
  const tradeTime = nextEntryEpoch ? formatEpochInTz(nextEntryEpoch, config.timezoneOffsetHours) : '—';
  const mins = Math.floor(countdown / 60);
  const secs = String(countdown % 60).padStart(2, '0');

  return (
    <div className="space-y-5">
      {/* Chart Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B2847] bg-[#0B1221] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activePair}
            onChange={(e) => onPairChange(e.target.value)}
            className="rounded-xl border border-[#1B2847] bg-[#060A13] px-3 py-2 font-mono text-xs font-bold text-white outline-none focus:border-cyan-400"
          >
            {sortedPairs.map((p) => (
              <option key={p.symbol} value={p.symbol}>
                {p.name} — {p.payout}% {p.open ? '' : '(Closed)'}
              </option>
            ))}
          </select>

          <div className="flex items-center rounded-xl border border-[#1B2847] bg-[#060A13] p-0.5">
            {[60, 120, 180, 300].map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onTimeframeChange(tf)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  timeframe === tf ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf / 60}M
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-xl border border-[#1B2847] bg-[#060A13] p-0.5">
            <button
              type="button"
              onClick={() => void onUpdateConfig({mode: 'NON_MTG'})}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                config.mode === 'NON_MTG' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              Non-MTG
            </button>
            <button
              type="button"
              onClick={() => void onUpdateConfig({mode: 'MTG_1'})}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                config.mode === 'MTG_1' ? 'bg-amber-400/20 text-amber-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              MTG 1
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            {label: 'EMA', active: showEma, toggle: () => setShowEma((v) => !v)},
            {label: 'Bands', active: showBands, toggle: () => setShowBands((v) => !v)},
            {label: 'Zones', active: showZones, toggle: () => setShowZones((v) => !v)},
            {label: 'Channel', active: showChannel, toggle: () => setShowChannel((v) => !v)},
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.toggle}
              className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                btn.active
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
                  : 'border-[#1B2847] bg-[#060A13] text-slate-400 hover:text-slate-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B2847] bg-[#060A13] px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition-colors hover:border-cyan-400/50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FF3B6B]/45 bg-[#FF3B6B]/10 px-4 py-2.5 text-xs text-[#FF8FA8]">
          {error}
        </div>
      )}

      {/* Main Split echoing screenshot image_8d998910.png */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Neon Signal Card + Candle Pressure */}
        <div className="flex flex-col gap-5 lg:col-span-3">
          {/* Signal Card */}
          <div className="neon-border-cyan rounded-2xl border border-cyan-400/40 bg-[#0B1325] p-4">
            <div className="rounded-xl bg-gradient-to-r from-[#38BDF8] via-[#6366F1] to-[#9333EA] px-3.5 py-2.5">
              <div className="font-display text-sm font-bold tracking-wide text-white">MHT PREMIUM BOT</div>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#1F3056] bg-[#0E1830] px-3 py-2.5">
                <div>
                  <div className="text-[10px] font-semibold text-slate-400">PAIR</div>
                  <div className="mt-0.5 truncate font-mono text-sm font-bold text-white">
                    {pairDisplay.replace(' (OTC)', '')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-slate-400">PAYOUT</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-[#10F095] tabular-nums">{payout}%</div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#1F3056] bg-[#0E1830] px-3 py-2.5">
                <div>
                  <div className="text-[10px] font-semibold text-slate-400">TRADE TIME</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-[#22D3EE] tabular-nums">
                    {tradeTime} ({formatTzLabel(config.timezoneOffsetHours)})
                  </div>
                </div>
                <span className="rounded-lg border border-cyan-400/50 bg-[#061124] px-2 py-1 font-mono text-xs font-bold text-cyan-200 tabular-nums">
                  {mins}:{secs}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#1F3056] bg-[#0E1830] px-3 py-2.5">
                <div>
                  <div className="text-[10px] font-semibold text-slate-400">DIRECTION</div>
                  <div
                    className={`mt-0.5 font-mono text-sm font-bold ${
                      dir === 'CALL' ? 'text-[#10F095]' : dir === 'PUT' ? 'text-[#FF3B6B]' : 'text-slate-300'
                    }`}
                  >
                    {dir || 'WAIT'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-slate-400">CONF</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-[#22D3EE] tabular-nums">
                    {analysis?.confidence ?? 55}%
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#1F3056] bg-[#0E1830] px-3 py-2.5">
                <div className="text-[10px] font-semibold text-slate-400">STRATEGY</div>
                <div className="mt-0.5 truncate font-mono text-xs font-bold text-[#A78BFA]">
                  {analysis ? `#${analysis.selectedDisplayNumber} ${analysis.selectedName}` : 'Loading...'}
                </div>
              </div>
            </div>

            {/* Auto Next-Candle Status */}
            <div
              className={`mt-3.5 rounded-xl border px-3.5 py-2.5 text-center ${
                botRunning
                  ? 'border-[#10F095]/45 bg-[#10F095]/10 text-[#6EE7B7]'
                  : 'border-[#1B2847] bg-[#070C17] text-slate-400'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold">
                <Radio className={`h-3.5 w-3.5 ${botRunning ? 'text-[#10F095]' : 'text-slate-500'}`} />
                {botRunning ? 'Auto Next-Candle Active' : 'Bot Standby'}
              </div>
              <div className="mt-0.5 text-[10px] opacity-85">
                {botRunning
                  ? 'Signals auto-send to Telegram for next candle'
                  : 'Click Start Bot to auto-send signals'}
              </div>
            </div>
          </div>

          {/* Candle Pressure Vertical Bar Card (echoing image_8d998910.png) */}
          <div className="rounded-2xl border border-cyan-400/30 bg-[#0B1325] p-4">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold tracking-wide text-cyan-300">CANDLE PRESSURE</span>
              <span className={`font-mono text-xs font-bold tabular-nums ${pressure.bullish ? 'text-[#10F095]' : 'text-[#FF3B6B]'}`}>
                {pressure.label}
              </span>
            </div>

            <div className="mt-4 flex h-40 items-end justify-around rounded-xl border border-[#1B2847] bg-[#070C17] px-6 pt-5 pb-3">
              {/* Buyers bar */}
              <div className="flex h-full flex-col items-center justify-end gap-1.5">
                <div className="text-[10px] font-bold text-[#10F095]">▲</div>
                <div className="relative flex w-14 flex-1 items-end">
                  <div
                    className="w-full rounded-lg border border-[#6EE7B7] bg-gradient-to-t from-[#059669] to-[#34F5A8] shadow-[0_0_20px_-4px_rgba(16,240,149,0.55)] transition-all duration-300"
                    style={{height: `${Math.max(14, pressure.buyers)}%`}}
                  />
                </div>
                <div className="text-center font-mono">
                  <div className="text-sm font-bold text-[#10F095] tabular-nums">{pressure.buyers}%</div>
                  <div className="text-[10px] text-slate-400">BUYERS</div>
                </div>
              </div>

              {/* Sellers bar */}
              <div className="flex h-full flex-col items-center justify-end gap-1.5">
                <div className="text-[10px] font-bold text-[#FF3B6B]">▼</div>
                <div className="relative flex w-14 flex-1 items-end">
                  <div
                    className="w-full rounded-lg border border-[#FDA4AF] bg-gradient-to-t from-[#BE123C] to-[#FF6B8A] shadow-[0_0_20px_-4px_rgba(255,59,107,0.55)] transition-all duration-300"
                    style={{height: `${Math.max(14, pressure.sellers)}%`}}
                  />
                </div>
                <div className="text-center font-mono">
                  <div className="text-sm font-bold text-[#FF3B6B] tabular-nums">{pressure.sellers}%</div>
                  <div className="text-[10px] text-slate-400">SELLERS</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Live Candlestick Chart */}
        <div className="flex min-h-[480px] flex-col gap-3 lg:col-span-9">
          <div className="relative flex-1">
            {dir && (
              <div
                className={`pointer-events-none absolute top-11 left-4 z-10 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-xs font-bold ${
                  dir === 'CALL'
                    ? 'border-[#10F095]/70 bg-[#10F095]/20 text-[#10F095]'
                    : 'border-[#FF3B6B]/70 bg-[#FF3B6B]/20 text-[#FF6B8A]'
                }`}
              >
                {dir === 'CALL' ? '▲ CALL' : '▼ PUT'}
                {analysis?.pendingIsMtg ? ' (MTG 1)' : ''}
              </div>
            )}
            <LiveCandleChart
              candles={candles}
              analysis={analysis}
              pairDisplay={pairDisplay}
              timeframeSec={timeframe}
              timezoneOffsetHours={config.timezoneOffsetHours}
              showEma={showEma}
              showBands={showBands}
              showZones={showZones}
              showChannel={showChannel}
            />
          </div>
        </div>
      </div>

      {/* Inline MRF UNLIMITED Dashboard below Chart */}
      <MrfRankDashboard
        analysis={analysis}
        styleMode={config.dashStyle}
        listSize={config.listSize}
        onStyleChange={(dashStyle) => void onUpdateConfig({dashStyle})}
        onListSizeChange={(listSize) => void onUpdateConfig({listSize})}
        onSelectStrategy={(num) => void onUpdateConfig({autoMode: false, manualEngine: String(num)})}
      />
    </div>
  );
};
