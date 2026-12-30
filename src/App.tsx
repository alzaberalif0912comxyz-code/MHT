import {useCallback, useEffect, useRef, useState} from 'react';
import {BarChart3, History, LayoutDashboard, Play, Settings, Square} from 'lucide-react';
import {ChartView} from './components/ChartView.tsx';
import {DashboardView} from './components/DashboardView.tsx';
import {HistoryView} from './components/HistoryView.tsx';
import {SetupView} from './components/SetupView.tsx';
import {renderSignalScreenshotPng} from './lib/chartScreenshot.ts';
import type {
  BotConfigUpdate,
  BotStatus,
  Candle,
  HistoryStats,
  MarketPair,
  MrfAnalysis,
  PublicBotConfig,
  ScannerPairRow,
  SignalHistoryItem,
  SignalOutcome,
} from './shared/types.ts';

type TabKey = 'dashboard' | 'setup' | 'history' | 'chart';

const EMPTY_STATS: HistoryStats = {
  total: 0,
  completed: 0,
  totalWins: 0,
  directWins: 0,
  mtgWins: 0,
  totalLosses: 0,
  pending: 0,
  directAccuracy: 0,
  totalAccuracy: 0,
};

export default function App() {
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [config, setConfig] = useState<PublicBotConfig | null>(null);
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [pairs, setPairs] = useState<MarketPair[]>([]);
  const [history, setHistory] = useState<SignalHistoryItem[]>([]);
  const [stats, setStats] = useState<HistoryStats>(EMPTY_STATS);
  const [scannerRows, setScannerRows] = useState<ScannerPairRow[]>([]);
  const [scannerLoading, setScannerLoading] = useState(false);

  const [activePair, setActivePair] = useState<string>('BNBUSD_otc');
  const [activeTf, setActiveTf] = useState<number>(60);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [analysis, setAnalysis] = useState<MrfAnalysis | null>(null);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ok: boolean; text: string} | null>(null);

  const completedJobsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((ok: boolean, text: string) => {
    setToast({ok, text});
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  const fetchConfig = useCallback(async () => {
    const r = await fetch('/api/config');
    const data = (await r.json()) as {ok: boolean; config: PublicBotConfig};
    if (data.ok && data.config) {
      setConfig(data.config);
      setActiveTf(data.config.timeframe);
      setActivePair((prev) => (prev ? prev : data.config.selectedPairs[0] || 'BNBUSD_otc'));
    }
  }, []);

  const fetchPairs = useCallback(async () => {
    const r = await fetch('/api/pairs?all=true');
    const data = (await r.json()) as {ok: boolean; pairs?: MarketPair[]};
    if (data.ok && Array.isArray(data.pairs)) {
      setPairs(data.pairs);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    const r = await fetch('/api/history');
    const data = (await r.json()) as {ok: boolean; items: SignalHistoryItem[]; stats: HistoryStats};
    if (data.ok) {
      setHistory(data.items);
      setStats(data.stats);
    }
  }, []);

  const fetchScanner = useCallback(async (silent = false) => {
    if (!silent) setScannerLoading(true);
    try {
      const r = await fetch('/api/scanner');
      const data = (await r.json()) as {ok: boolean; rows?: ScannerPairRow[]};
      if (data.ok && Array.isArray(data.rows)) {
        setScannerRows(data.rows);
      }
    } catch {
      // Keep previous rows on transient failure
    } finally {
      if (!silent) setScannerLoading(false);
    }
  }, []);

  const fetchCandles = useCallback(
    async (pairSym: string, tf: number, silent = false) => {
      if (!silent) setChartLoading(true);
      setChartError(null);
      try {
        const r = await fetch(`/api/candles?pair=${encodeURIComponent(pairSym)}&timeframe=${tf}&limit=180`);
        const data = (await r.json()) as {
          ok: boolean;
          candles?: Candle[];
          analysis?: MrfAnalysis;
          error?: string;
        };
        if (!data.ok || !data.candles) {
          setChartError(data.error || 'Could not load candles');
          return;
        }
        setCandles(data.candles);
        setAnalysis(data.analysis || null);
      } catch (err) {
        setChartError(err instanceof Error ? err.message : 'Network error loading candles');
      } finally {
        if (!silent) setChartLoading(false);
      }
    },
    [],
  );

  // Initial load
  useEffect(() => {
    void fetchConfig();
    void fetchPairs();
    void fetchHistory();
    void fetchScanner(false);
  }, [fetchConfig, fetchPairs, fetchHistory, fetchScanner]);

  // Select best open pair once pairs load if current isn't open
  useEffect(() => {
    if (pairs.length === 0) return;
    const found = pairs.find((p) => p.symbol === activePair && p.open);
    if (!found) {
      const preferred = config?.selectedPairs.find((s) => pairs.some((p) => p.symbol === s && p.open));
      const fallback = pairs.filter((p) => p.open).sort((a, b) => b.payout - a.payout)[0];
      if (preferred) setActivePair(preferred);
      else if (fallback) setActivePair(fallback.symbol);
    }
  }, [pairs, activePair, config]);

  // Poll candles regularly for live Chart & Dashboard preview
  useEffect(() => {
    if (!activePair) return;
    void fetchCandles(activePair, activeTf, false);
    const id = setInterval(() => void fetchCandles(activePair, activeTf, true), 6000);
    return () => clearInterval(id);
  }, [activePair, activeTf, fetchCandles]);

  // Poll bot status & fulfill queued neon PNG screenshot jobs for Telegram
  useEffect(() => {
    const poll = async () => {
      try {
        const r = await fetch('/api/status');
        const data = (await r.json()) as {ok: boolean; status: BotStatus};
        if (!data.ok || !data.status) return;
        setStatus(data.status);

        // Process any pending automated screenshot jobs on the client canvas
        for (const job of data.status.pendingScreenshots || []) {
          if (completedJobsRef.current.has(job.id)) continue;
          completedJobsRef.current.add(job.id);
          const png = renderSignalScreenshotPng({
            kind: job.kind,
            item: job.item,
            candles: job.candles,
            analysis: job.analysis,
            timezoneOffsetHours: config?.timezoneOffsetHours ?? 6,
          });
          await fetch('/api/telegram/complete-job', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({jobId: job.id, imageDataUrl: png}),
          });
          void fetchHistory();
        }
      } catch {
        // Ignore transient polling error
      }
    };
    void poll();
    const id = setInterval(() => void poll(), 2000);
    return () => clearInterval(id);
  }, [config?.timezoneOffsetHours, fetchHistory]);

  // Periodic history + pairs + scanner refresh
  useEffect(() => {
    const id = setInterval(() => {
      void fetchHistory();
    }, 8000);
    const sId = setInterval(() => {
      void fetchScanner(true);
    }, 20000);
    const pId = setInterval(() => {
      void fetchPairs();
    }, 45000);
    return () => {
      clearInterval(id);
      clearInterval(sId);
      clearInterval(pId);
    };
  }, [fetchHistory, fetchScanner, fetchPairs]);

  const handleUpdateConfig = async (patch: BotConfigUpdate) => {
    const r = await fetch('/api/config', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(patch),
    });
    const data = (await r.json()) as {ok: boolean; config?: PublicBotConfig; error?: string};
    if (!data.ok || !data.config) {
      throw new Error(data.error || 'Failed to update settings');
    }
    setConfig(data.config);
    if (patch.timeframe) setActiveTf(patch.timeframe);
    if (patch.mode || patch.autoMode !== undefined || patch.manualEngine !== undefined) {
      void fetchCandles(activePair, patch.timeframe || activeTf, true);
    }
    if (patch.selectedPairs || patch.mode || patch.timeframe || patch.autoMode !== undefined || patch.manualEngine !== undefined) {
      void fetchScanner(false);
    }
  };

  const handleStartWithConfig = async (patch: BotConfigUpdate) => {
    await handleUpdateConfig(patch);
    if (!status?.running) {
      const r = await fetch('/api/bot/start', {method: 'POST'});
      const data = (await r.json()) as {ok: boolean; running: boolean};
      if (data.ok) {
        setStatus((prev) => (prev ? {...prev, running: true} : prev));
        showToast(true, 'MHT Premium Bot started! Auto-analyzing markets...');
      }
    }
  };

  const handleToggleBot = async () => {
    const endpoint = status?.running ? '/api/bot/stop' : '/api/bot/start';
    const r = await fetch(endpoint, {method: 'POST'});
    const data = (await r.json()) as {ok: boolean; running: boolean};
    if (data.ok) {
      showToast(true, data.running ? 'MHT Premium Bot started! Auto-analyzing for next candle.' : 'Bot stopped.');
      setStatus((prev) => (prev ? {...prev, running: data.running} : prev));
    }
  };

  const handleUpdateHistoryStatus = async (id: string, nextStatus: SignalOutcome) => {
    const r = await fetch(`/api/history/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({status: nextStatus}),
    });
    const data = (await r.json()) as {ok: boolean; stats: HistoryStats};
    if (data.ok) {
      await fetchHistory();
    }
  };

  const handleDeleteHistoryItem = async (id: string) => {
    const r = await fetch(`/api/history/${encodeURIComponent(id)}`, {method: 'DELETE'});
    const data = (await r.json()) as {ok: boolean};
    if (data.ok) await fetchHistory();
  };

  const handleClearHistory = async () => {
    const r = await fetch('/api/history', {method: 'DELETE'});
    const data = (await r.json()) as {ok: boolean};
    if (data.ok) {
      setHistory([]);
      setStats(EMPTY_STATS);
      showToast(true, 'Signal history cleared.');
    }
  };

  const handleSendResultToTelegram = async (item: SignalHistoryItem) => {
    if (!config) return;
    let imageDataUrl: string | undefined;
    if (config.sendResultScreenshot && analysis && candles.length >= 5) {
      imageDataUrl = renderSignalScreenshotPng({
        kind: 'result',
        item,
        candles,
        analysis,
        timezoneOffsetHours: config.timezoneOffsetHours,
      });
    }
    const r = await fetch('/api/telegram/send-result', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        item,
        includeScreenshot: config.sendResultScreenshot,
        imageDataUrl,
      }),
    });
    const data = (await r.json()) as {ok: boolean; error?: string};
    if (!data.ok) throw new Error(data.error || 'Telegram send failed');
    await fetchHistory();
  };

  const handleSendParticularToTelegram = async (ids?: string[]) => {
    const r = await fetch('/api/telegram/send-particular', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ids}),
    });
    return (await r.json()) as {ok: boolean; message?: string; error?: string};
  };

  const tickerPairs = pairs.filter((p) => p.open).sort((a, b) => b.payout - a.payout).slice(0, 12);

  if (!config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060A13]">
        <div className="text-center">
          <div className="font-display text-xl font-bold text-white">💸 MHT PREMIUM BOT</div>
          <div className="mt-2 text-xs text-slate-400">Initializing live engine...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060A13] text-[#E6EEFF]">
      {/* Top Bar Contract: Single row, 3 zones */}
      <header className="sticky top-0 z-40 border-b border-[#1B2847] bg-[#070C17]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setTab('dashboard')}
            className="whitespace-nowrap shrink-0 font-display text-base font-extrabold tracking-tight text-white sm:text-lg"
          >
            <span className="bg-gradient-to-r from-[#22D3EE] via-[#A78BFA] to-[#10F095] bg-clip-text text-transparent">
              MHT PREMIUM BOT
            </span>
          </button>

          {/* Zone 2: 4 clean single-line navigation tabs */}
          <nav className="flex items-center gap-1 overflow-x-auto sm:gap-2">
            {(
              [
                {key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
                {key: 'setup', label: 'Setup', icon: Settings},
                {key: 'history', label: `History (${stats.total})`, icon: History},
                {key: 'chart', label: 'Chart', icon: BarChart3},
              ] as const
            ).map(({key, label, icon: Icon}) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  tab === key
                    ? 'bg-cyan-500/15 text-cyan-300 shadow-[inset_0_-2px_0_0_#22D3EE]'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={handleToggleBot}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-all sm:px-4 ${
              status?.running
                ? 'border border-[#FF3B6B]/60 bg-[#FF3B6B]/20 text-[#FF6B8A] hover:bg-[#FF3B6B]/30'
                : 'bg-[#10F095] text-[#04120C] shadow-[0_0_18px_-4px_rgba(16,240,149,0.55)] hover:bg-[#34F5A8]'
            }`}
          >
            {status?.running ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
            <span>{status?.running ? 'Stop Bot' : 'Start Bot'}</span>
          </button>
        </div>

        {/* Live Market Payout Strip (real QuantexBot open pairs) */}
        {tickerPairs.length > 0 && (
          <div className="overflow-hidden border-t border-[#152038] bg-[#050811]">
            <div className="ticker-track flex w-max items-center gap-6 px-4 py-1.5">
              {[...tickerPairs, ...tickerPairs].map((p, idx) => (
                <button
                  key={`${p.symbol}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActivePair(p.symbol);
                    setTab('chart');
                  }}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-[11px] transition-colors hover:text-white"
                >
                  <span className="font-semibold text-slate-300">{p.symbol}</span>
                  <span className="font-bold text-[#10F095] tabular-nums">{p.payout}%</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {tab === 'dashboard' && (
          <DashboardView
            config={config}
            status={status}
            stats={stats}
            scannerRows={scannerRows}
            scannerLoading={scannerLoading}
            recentHistory={history}
            onRefreshScanner={() => void fetchScanner(false)}
            onToggleBot={handleToggleBot}
            onOpenChart={(sym) => {
              setActivePair(sym);
              setTab('chart');
            }}
            onGoSetup={() => setTab('setup')}
            onGoHistory={() => setTab('history')}
          />
        )}

        {tab === 'setup' && (
          <SetupView
            config={config}
            pairs={pairs}
            running={Boolean(status?.running)}
            onSaveConfig={handleUpdateConfig}
            onConfigSynced={(cfg) => {
              setConfig(cfg);
              setActiveTf(cfg.timeframe);
            }}
            onStartWithConfig={handleStartWithConfig}
            onStopBot={handleToggleBot}
            onRefreshPairs={fetchPairs}
          />
        )}

        {tab === 'history' && (
          <HistoryView
            config={config}
            items={history}
            stats={stats}
            onUpdateStatus={handleUpdateHistoryStatus}
            onDeleteItem={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
            onSendResultToTelegram={handleSendResultToTelegram}
            onSendParticularToTelegram={handleSendParticularToTelegram}
          />
        )}

        {tab === 'chart' && (
          <ChartView
            config={config}
            pairs={pairs}
            activePair={activePair}
            timeframe={activeTf}
            candles={candles}
            analysis={analysis}
            loading={chartLoading}
            error={chartError}
            botRunning={Boolean(status?.running)}
            onPairChange={(sym) => setActivePair(sym)}
            onTimeframeChange={(tf) => setActiveTf(tf)}
            onRefresh={() => void fetchCandles(activePair, activeTf, false)}
            onUpdateConfig={handleUpdateConfig}
          />
        )}
      </main>

      {/* Non-blocking Toast */}
      {toast && (
        <div
          className={`fixed right-5 bottom-5 z-50 rounded-xl border px-4 py-3 text-xs font-semibold shadow-2xl backdrop-blur-md ${
            toast.ok
              ? 'border-[#10F095]/60 bg-[#071F16]/95 text-[#6EE7B7]'
              : 'border-[#FF3B6B]/60 bg-[#250A12]/95 text-[#FF8FA8]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
