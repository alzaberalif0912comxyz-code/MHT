import React, {useMemo, useState} from 'react';
import {Check, Copy, Eye, Search, Send, Trash2, X} from 'lucide-react';
import {formatTelegramParticularMessage, formatTzLabel} from '../shared/formatters.ts';
import type {HistoryStats, PublicBotConfig, SignalHistoryItem, SignalOutcome} from '../shared/types.ts';

interface HistoryViewProps {
  config: PublicBotConfig;
  items: SignalHistoryItem[];
  stats: HistoryStats;
  onUpdateStatus: (id: string, status: SignalOutcome) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
  onSendResultToTelegram: (item: SignalHistoryItem) => Promise<void>;
  onSendParticularToTelegram: (ids?: string[]) => Promise<{ok: boolean; message?: string; error?: string}>;
}

type FilterKey = 'ALL' | 'WIN' | 'MTG' | 'LOSS' | 'WAIT';

export const HistoryView: React.FC<HistoryViewProps> = ({
  config,
  items,
  stats,
  onUpdateStatus,
  onDeleteItem,
  onClearAll,
  onSendResultToTelegram,
  onSendParticularToTelegram,
}) => {
  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [search, setSearch] = useState('');
  const [sendingParticular, setSendingParticular] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ok: boolean; text: string} | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (filter !== 'ALL' && it.status !== filter) return false;
      if (q && !it.pair.toLowerCase().includes(q) && !it.pairDisplay.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, filter, search]);

  const particularPreview = useMemo(
    () =>
      formatTelegramParticularMessage(filtered, {
        botHeader: config.botHeader,
        telegramHandle: config.telegramHandle,
        timezoneOffsetHours: config.timezoneOffsetHours,
      }),
    [filtered, config.botHeader, config.telegramHandle, config.timezoneOffsetHours],
  );

  const handleSendParticular = async () => {
    setSendingParticular(true);
    setNotice(null);
    try {
      const targetIds = filter === 'ALL' && !search.trim() ? undefined : filtered.map((i) => i.id);
      const res = await onSendParticularToTelegram(targetIds);
      if (res.ok) {
        const count = filtered.filter((i) => i.status !== 'WAIT').length;
        setNotice({ok: true, text: `Particular report (${count} completed signals) sent to Telegram!`});
      } else {
        setNotice({ok: false, text: res.error || 'Failed to send particular report.'});
      }
    } finally {
      setSendingParticular(false);
    }
  };

  const handleSendOneResult = async (item: SignalHistoryItem) => {
    setSendingId(item.id);
    setNotice(null);
    try {
      await onSendResultToTelegram(item);
      setNotice({
        ok: true,
        text: `${item.pair} ${item.status} result sent to Telegram${config.sendResultScreenshot ? ' with chart screenshot' : ''}.`,
      });
    } catch (err) {
      setNotice({ok: false, text: err instanceof Error ? err.message : 'Failed to send result.'});
    } finally {
      setSendingId(null);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(particularPreview);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some frames
    }
  };

  return (
    <div className="space-y-5">
      {/* 4 KPI Summary Cards matching screenshot image_d9de416f.png */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
          <div className="text-xs text-slate-400">Total Wins</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#10F095] tabular-nums">{stats.totalWins}</div>
          <div className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
            Direct: {stats.directWins} · MTG 1: {stats.mtgWins}
          </div>
        </div>
        <div className="rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
          <div className="text-xs text-slate-400">Total Losses</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#FF3B6B] tabular-nums">{stats.totalLosses}</div>
          <div className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
            Completed Signals: {stats.completed}
          </div>
        </div>
        <div className="rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
          <div className="text-xs text-slate-400">Direct Win Accuracy</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#22D3EE] tabular-nums">
            {stats.directAccuracy.toFixed(1)}%
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">Candle 1 Direct Win Rate</div>
        </div>
        <div className="rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
          <div className="text-xs text-slate-400">MTG + Direct Accuracy</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#FBBF24] tabular-nums">
            {stats.totalAccuracy.toFixed(1)}%
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">Combined Direct + Step 1 MTG</div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#1B2847] bg-[#0B1221] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-[#1B2847] bg-[#060A13] p-1">
            {(['ALL', 'WIN', 'MTG', 'LOSS', 'WAIT'] as FilterKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === key
                    ? key === 'WIN'
                      ? 'bg-[#10F095]/20 text-[#10F095]'
                      : key === 'MTG'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : key === 'LOSS'
                          ? 'bg-[#FF3B6B]/20 text-[#FF6B8A]'
                          : key === 'WAIT'
                            ? 'bg-amber-400/20 text-amber-300'
                            : 'bg-[#10F095] text-[#04120C]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-52">
            <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter pair..."
              className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] py-2 pr-3 pl-9 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#1B2847] bg-[#060A13] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/50"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview List
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  void onClearAll();
                  setConfirmClear(false);
                }}
                className="whitespace-nowrap rounded-xl bg-[#FF3B6B] px-3 py-2 text-xs font-bold text-white"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="whitespace-nowrap rounded-xl border border-[#1B2847] px-3 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#1B2847] bg-[#060A13] px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-[#FF3B6B]/50 hover:text-[#FF6B8A] disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          )}

          <button
            type="button"
            disabled={sendingParticular || filtered.filter((i) => i.status !== 'WAIT').length === 0}
            onClick={handleSendParticular}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#10F095] px-4 py-2 text-xs font-bold text-[#04120C] shadow-[0_0_20px_-6px_rgba(16,240,149,0.65)] transition-colors hover:bg-[#34F5A8] disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            {sendingParticular ? 'Sending...' : 'Send Particular'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            notice.ok
              ? 'border-[#10F095]/50 bg-[#10F095]/10 text-[#6EE7B7]'
              : 'border-[#FF3B6B]/50 bg-[#FF3B6B]/10 text-[#FF8FA8]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* High-density History Table */}
      <div className="overflow-hidden rounded-2xl border border-[#1B2847] bg-[#0B1221]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1B2847] bg-[#070C17] text-[11px] font-semibold text-slate-400">
                <th className="px-4 py-3">Pair / Asset</th>
                <th className="px-3 py-3">TF</th>
                <th className="px-3 py-3">Entry Time</th>
                <th className="px-3 py-3">Direction</th>
                <th className="px-3 py-3">Mode</th>
                <th className="px-3 py-3">Evaluation</th>
                <th className="px-4 py-3 text-right">Status (Click to Cycle)</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152038] font-mono tabular-nums">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center font-sans text-sm text-slate-400">
                    {items.length === 0
                      ? 'No signals logged yet. Launch the bot or send a live signal from the Chart view to start building your report.'
                      : 'No signals match your current filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const nextStatus: SignalOutcome =
                    item.status === 'WAIT'
                      ? 'WIN'
                      : item.status === 'WIN'
                        ? 'MTG'
                        : item.status === 'MTG'
                          ? 'LOSS'
                          : 'WAIT';

                  return (
                    <tr key={item.id} className="transition-colors hover:bg-white/[0.025]">
                      <td className="px-4 py-3 font-bold text-white">
                        <div>{item.pair}</div>
                        <div className="font-sans text-[10px] font-normal text-slate-500">
                          #{item.strategyNumber} {item.strategyName}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-amber-300">{item.timeframeLabel}</td>
                      <td className="px-3 py-3 text-slate-300">
                        {item.entryTime} ({formatTzLabel(config.timezoneOffsetHours)})
                      </td>
                      <td
                        className={`px-3 py-3 font-bold ${
                          item.direction === 'CALL' ? 'text-[#10F095]' : 'text-[#FF3B6B]'
                        }`}
                      >
                        {item.direction === 'CALL' ? '↑ CALL' : '↓ PUT'}
                      </td>
                      <td className="px-3 py-3 text-slate-400">
                        {item.mode === 'MTG_1' ? '1-STEP MTG' : 'NON-MTG'}
                      </td>
                      <td className="max-w-[240px] truncate px-3 py-3 font-sans text-[11px] text-slate-400">
                        {item.evaluation}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onUpdateStatus(item.id, nextStatus)}
                          title="Click to cycle status: WAIT → WIN → MTG → LOSS"
                          className={`inline-flex min-w-[76px] items-center justify-center rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                            item.status === 'WIN'
                              ? 'border-[#10F095]/50 bg-[#10F095]/15 text-[#10F095]'
                              : item.status === 'MTG'
                                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
                                : item.status === 'LOSS'
                                  ? 'border-[#FF3B6B]/50 bg-[#FF3B6B]/15 text-[#FF6B8A]'
                                  : 'border-amber-400/50 bg-amber-400/10 text-amber-300'
                          }`}
                        >
                          {item.status === 'WIN'
                            ? 'WIN'
                            : item.status === 'MTG'
                              ? 'MTG'
                              : item.status === 'LOSS'
                                ? 'LOSS'
                                : 'WAIT'}
                        </button>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {item.status !== 'WAIT' && (
                            <button
                              type="button"
                              disabled={sendingId === item.id}
                              onClick={() => void handleSendOneResult(item)}
                              title="Send this result to Telegram"
                              className="rounded-lg border border-[#1B2847] bg-[#060A13] p-1.5 text-cyan-400 transition-colors hover:border-cyan-400/50 disabled:opacity-40"
                            >
                              <Send className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void onDeleteItem(item.id)}
                            title="Delete row"
                            className="rounded-lg border border-[#1B2847] bg-[#060A13] p-1.5 text-slate-400 transition-colors hover:border-[#FF3B6B]/50 hover:text-[#FF6B8A]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Particular Report Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1B2847] pb-3">
              <h3 className="font-display text-base font-bold text-white">Particular Telegram Summary</h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="mt-4 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#1B2847] bg-[#060A13] p-4 font-mono text-xs leading-relaxed text-slate-100">
              {particularPreview}
            </pre>
            <div className="mt-4 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#1B2847] bg-[#060A13] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#10F095]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
              <button
                type="button"
                disabled={sendingParticular || filtered.filter((i) => i.status !== 'WAIT').length === 0}
                onClick={() => {
                  setShowPreviewModal(false);
                  void handleSendParticular();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#10F095] px-4 py-2 text-xs font-bold text-[#04120C] hover:bg-[#34F5A8] disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
                Send to Telegram
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
