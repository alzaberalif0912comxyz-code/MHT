import React from 'react';
import {ChevronRight, Play, RefreshCw, Square} from 'lucide-react';
import {formatPairSlash} from '../shared/formatters.ts';
import type {
  BotStatus,
  HistoryStats,
  PublicBotConfig,
  ScannerPairRow,
  SignalHistoryItem,
} from '../shared/types.ts';

interface DashboardViewProps {
  config: PublicBotConfig;
  status: BotStatus | null;
  stats: HistoryStats;
  scannerRows: ScannerPairRow[];
  scannerLoading: boolean;
  recentHistory: SignalHistoryItem[];
  onRefreshScanner: () => void;
  onToggleBot: () => void;
  onOpenChart: (symbol: string) => void;
  onGoSetup: () => void;
  onGoHistory: () => void;
}

function accColor(acc: number): string {
  if (acc >= 80) return 'text-[#10F095]';
  if (acc >= 70) return 'text-[#22D3EE]';
  if (acc >= 60) return 'text-[#FBBF24]';
  return 'text-[#FF6B8A]';
}

function accBarColor(acc: number): string {
  if (acc >= 80) return 'bg-[#10F095]';
  if (acc >= 70) return 'bg-[#22D3EE]';
  if (acc >= 60) return 'bg-[#FBBF24]';
  return 'bg-[#FF3B6B]';
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  config,
  status,
  stats,
  scannerRows,
  scannerLoading,
  recentHistory,
  onRefreshScanner,
  onToggleBot,
  onOpenChart,
  onGoSetup,
  onGoHistory,
}) => {
  const running = Boolean(status?.running);
  const avgAccuracy =
    scannerRows.length > 0
      ? (scannerRows.reduce((s, r) => s + r.accuracy, 0) / scannerRows.length).toFixed(1)
      : '0.0';
  const liveSignalCount = scannerRows.filter((r) => r.pendingDirection !== null).length;

  return (
    <div className="space-y-6">
      {/* Clean Minimal Overview Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#1B2847] bg-[#0B1221] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            {running ? 'Auto-Analyzer Active' : 'Bot Standby'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {config.mode === 'MTG_1' ? 'MTG 1' : 'Non-MTG'} · {config.timeframe / 60}M ·{' '}
            {config.selectedPairs.length} tracked pairs · Signal Screenshot{' '}
            {config.sendSignalScreenshot ? 'ON' : 'OFF'} · Result Screenshot{' '}
            {config.sendResultScreenshot ? 'ON' : 'OFF'}
            {running && status?.activePair ? ` · Scanning ${formatPairSlash(status.activePair)}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoSetup}
            className="whitespace-nowrap rounded-xl border border-[#1B2847] bg-[#070C17] px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/50"
          >
            Edit Setup
          </button>
          <button
            type="button"
            onClick={onToggleBot}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-xs font-bold transition-all ${
              running
                ? 'border border-[#FF3B6B]/60 bg-[#FF3B6B]/20 text-[#FF6B8A] hover:bg-[#FF3B6B]/30'
                : 'bg-[#10F095] text-[#04120C] shadow-[0_0_20px_-6px_rgba(16,240,149,0.65)] hover:bg-[#34F5A8]'
            }`}
          >
            {running ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {running ? 'Stop Bot' : 'Start Bot'}
          </button>
        </div>
      </section>

      {status?.lastError && (
        <div className="rounded-xl border border-[#FF3B6B]/40 bg-[#FF3B6B]/10 px-4 py-2.5 text-xs text-[#FF8FA8]">
          {status.lastError}
        </div>
      )}

      {/* 4 Clean Overall KPI Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Total Wins"
          value={String(stats.totalWins)}
          sub={`Direct ${stats.directWins} · MTG 1 ${stats.mtgWins}`}
          colorClass="text-[#10F095]"
        />
        <KpiCard
          label="Total Losses"
          value={String(stats.totalLosses)}
          sub={`${stats.completed} completed signals`}
          colorClass="text-[#FF3B6B]"
        />
        <KpiCard
          label="Bot Accuracy"
          value={`${stats.totalAccuracy.toFixed(1)}%`}
          sub={`Direct ${stats.directAccuracy.toFixed(1)}%`}
          colorClass="text-[#22D3EE]"
        />
        <KpiCard
          label="Avg Market Accuracy"
          value={`${avgAccuracy}%`}
          sub={`${liveSignalCount} active setups across ${scannerRows.length} pairs`}
          colorClass="text-[#FBBF24]"
        />
      </section>

      {/* Main Clean Per-Pair Accuracy Overview */}
      <section className="overflow-hidden rounded-2xl border border-[#1B2847] bg-[#0B1221]">
        <div className="flex items-center justify-between border-b border-[#1B2847] px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-white">Pair Accuracy Overview</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Live MRF analysis showing which pairs are performing best right now.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshScanner}
            disabled={scannerLoading}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1B2847] bg-[#070C17] px-3 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:border-cyan-400/50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${scannerLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1B2847] bg-[#070C17] text-[11px] font-semibold text-slate-400">
                <th className="px-5 py-3">Pair</th>
                <th className="px-3 py-3">Payout</th>
                <th className="px-3 py-3">Best Engine</th>
                <th className="px-3 py-3">Win / Loss</th>
                <th className="px-3 py-3">Accuracy</th>
                <th className="px-3 py-3">Pressure</th>
                <th className="px-3 py-3">Current</th>
                <th className="px-5 py-3 text-right">Chart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152038] font-mono tabular-nums">
              {scannerLoading && scannerRows.length === 0 ? (
                Array.from({length: 5}).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-5 py-3.5">
                      <div className="h-4 w-full animate-pulse rounded bg-white/5" />
                    </td>
                  </tr>
                ))
              ) : scannerRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center font-sans text-sm text-slate-400">
                    No tracked pairs found. Select markets in Setup to see live accuracy.
                  </td>
                </tr>
              ) : (
                scannerRows.map((row) => (
                  <tr
                    key={row.symbol}
                    onClick={() => onOpenChart(row.symbol)}
                    className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-white">{row.name.replace(' (OTC)', '')}</div>
                      <div className="font-sans text-[10px] text-slate-500">
                        {row.market.toUpperCase()} {row.open ? '· Open' : '· Closed'}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 font-bold text-[#10F095]">{row.payout}%</td>
                    <td className="px-3 py-3.5 text-slate-300">
                      <span className="text-[#A78BFA]">#{row.strategyNumber}</span> {row.strategyName}
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="text-[#10F095]">{row.wins}W</span>
                      <span className="mx-1 text-slate-500">/</span>
                      <span className="text-[#FF6B8A]">{row.losses}L</span>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${accBarColor(row.accuracy)}`}
                            style={{width: `${Math.min(100, row.accuracy)}%`}}
                          />
                        </div>
                        <span className={`font-bold ${accColor(row.accuracy)}`}>{row.accuracy.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className={`px-3 py-3.5 font-semibold ${row.bullish ? 'text-[#10F095]' : 'text-[#FF6B8A]'}`}>
                      {row.buyers}% / {row.sellers}%
                    </td>
                    <td className="px-3 py-3.5 font-bold">
                      {row.pendingDirection ? (
                        <span className={row.pendingDirection === 'CALL' ? 'text-[#10F095]' : 'text-[#FF3B6B]'}>
                          {row.pendingDirection === 'CALL' ? '↑ CALL' : '↓ PUT'}
                          {row.pendingIsMtg ? ' MTG' : ''}
                        </span>
                      ) : (
                        <span className="text-slate-500">Scanning</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex items-center gap-0.5 font-sans text-xs font-semibold text-cyan-400">
                        Open <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Compact Recent Signals */}
      <section className="overflow-hidden rounded-2xl border border-[#1B2847] bg-[#0B1221]">
        <div className="flex items-center justify-between border-b border-[#1B2847] px-5 py-3.5">
          <h2 className="font-display text-sm font-bold text-white">Recent Auto Signals</h2>
          <button
            type="button"
            onClick={onGoHistory}
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            Full History
          </button>
        </div>

        {recentHistory.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-400">
            No auto signals sent yet. Start the bot to begin automatic analysis and Telegram alerts.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-[#152038] font-mono tabular-nums">
                {recentHistory.slice(0, 5).map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-bold text-white">{item.pair}</td>
                    <td className="px-3 py-3 text-slate-400">{item.entryTime}</td>
                    <td className={`px-3 py-3 font-bold ${item.direction === 'CALL' ? 'text-[#10F095]' : 'text-[#FF3B6B]'}`}>
                      {item.direction === 'CALL' ? '↑ CALL' : '↓ PUT'}
                    </td>
                    <td className="px-3 py-3 text-slate-400">{item.mode === 'MTG_1' ? 'MTG 1' : 'NON-MTG'}</td>
                    <td className="px-5 py-3 text-right font-bold">
                      <span
                        className={
                          item.status === 'WIN'
                            ? 'text-[#10F095]'
                            : item.status === 'MTG'
                              ? 'text-[#22D3EE]'
                              : item.status === 'LOSS'
                                ? 'text-[#FF3B6B]'
                                : 'text-[#FBBF24]'
                        }
                      >
                        {item.status === 'MTG' ? 'MTG WIN' : item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

const KpiCard: React.FC<{label: string; value: string; sub: string; colorClass: string}> = ({
  label,
  value,
  sub,
  colorClass,
}) => (
  <div className="rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
    <div className="text-xs font-medium text-slate-400">{label}</div>
    <div className={`mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums ${colorClass}`}>{value}</div>
    <div className="mt-1.5 text-[11px] text-slate-400">{sub}</div>
  </div>
);
