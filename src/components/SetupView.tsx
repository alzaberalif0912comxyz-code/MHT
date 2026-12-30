import React, {useEffect, useMemo, useState} from 'react';
import {CheckCircle2, Eye, EyeOff, KeyRound, Play, Save, Search, Send, ShieldCheck, Square} from 'lucide-react';
import {
  formatTelegramResultMessage,
  formatTelegramSignalMessage,
} from '../shared/formatters.ts';
import {getStrategyCatalog} from '../shared/mrfEngine.ts';
import type {
  BotConfigUpdate,
  MarketPair,
  PublicBotConfig,
} from '../shared/types.ts';

interface SetupViewProps {
  config: PublicBotConfig;
  pairs: MarketPair[];
  running: boolean;
  onSaveConfig: (patch: BotConfigUpdate) => Promise<void>;
  onConfigSynced: (cfg: PublicBotConfig) => void;
  onStartWithConfig: (patch: BotConfigUpdate) => Promise<void>;
  onStopBot: () => void;
  onRefreshPairs: () => Promise<void>;
}

export const SetupView: React.FC<SetupViewProps> = ({
  config,
  pairs,
  running,
  onSaveConfig,
  onConfigSynced,
  onStartWithConfig,
  onStopBot,
  onRefreshPairs,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  const [telegramTokenInput, setTelegramTokenInput] = useState('');
  const [showTgToken, setShowTgToken] = useState(false);
  const [chatId, setChatId] = useState(config.chatId);
  const [botHeader, setBotHeader] = useState(config.botHeader);
  const [telegramHandle, setTelegramHandle] = useState(config.telegramHandle);
  const [timezoneOffsetHours, setTimezoneOffsetHours] = useState(config.timezoneOffsetHours);

  const [market, setMarket] = useState<'otc' | 'live'>(config.market);
  const [timeframe, setTimeframe] = useState(config.timeframe);
  const [mode, setMode] = useState(config.mode);
  const [sendSignalScreenshot, setSendSignalScreenshot] = useState(config.sendSignalScreenshot);
  const [sendResultScreenshot, setSendResultScreenshot] = useState(config.sendResultScreenshot);

  const [selectedPairs, setSelectedPairs] = useState<string[]>(config.selectedPairs);
  const [pairSearch, setPairSearch] = useState('');
  const [payoutFilter, setPayoutFilter] = useState<'ALL' | '80'>('ALL');

  const [autoMode, setAutoMode] = useState(config.autoMode);
  const [manualEngine, setManualEngine] = useState(config.manualEngine);
  const [minConfidence, setMinConfidence] = useState(config.minConfidence);

  const [saving, setSaving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [testingApi, setTestingApi] = useState(false);
  const [testingTg, setTestingTg] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [feedback, setFeedback] = useState<{ok: boolean; text: string} | null>(null);

  // Keep form fields synced whenever saved server config updates
  useEffect(() => {
    setChatId(config.chatId);
    setBotHeader(config.botHeader);
    setTelegramHandle(config.telegramHandle);
    setTimezoneOffsetHours(config.timezoneOffsetHours);
    setMarket(config.market);
    setTimeframe(config.timeframe);
    setMode(config.mode);
    setSendSignalScreenshot(config.sendSignalScreenshot);
    setSendResultScreenshot(config.sendResultScreenshot);
    setSelectedPairs(config.selectedPairs);
    setAutoMode(config.autoMode);
    setManualEngine(config.manualEngine);
    setMinConfidence(config.minConfidence);
  }, [config]);

  const strategies = useMemo(() => getStrategyCatalog(), []);

  const marketPairs = useMemo(
    () =>
      pairs
        .filter((p) => p.market === market)
        .sort((a, b) => Number(b.open) - Number(a.open) || b.payout - a.payout),
    [pairs, market],
  );

  const filteredPairs = useMemo(() => {
    const q = pairSearch.trim().toLowerCase();
    return marketPairs.filter((p) => {
      if (payoutFilter === '80' && p.payout < 80) return false;
      if (q && !p.symbol.toLowerCase().includes(q) && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [marketPairs, pairSearch, payoutFilter]);

  const highPayoutOpenCount = useMemo(
    () => marketPairs.filter((p) => p.open && p.payout >= 80).length,
    [marketPairs],
  );

  const togglePair = (sym: string) => {
    setSelectedPairs((prev) => (prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]));
  };

  // Two quick market filters: 80%+ auto-select vs All Open
  const handleSelect80Plus = () => {
    setPayoutFilter('80');
    const above80 = marketPairs.filter((p) => p.open && p.payout >= 80).map((p) => p.symbol);
    setSelectedPairs(above80);
    setFeedback({ok: true, text: `Selected ${above80.length} open markets with 80%+ payout.`});
  };

  const handleSelectAllOpen = () => {
    setPayoutFilter('ALL');
    const allOpen = marketPairs.filter((p) => p.open).map((p) => p.symbol);
    setSelectedPairs(allOpen);
    setFeedback({ok: true, text: `Selected all ${allOpen.length} open ${market.toUpperCase()} markets.`});
  };

  const buildPatch = (): BotConfigUpdate => {
    const patch: BotConfigUpdate = {
      chatId,
      market,
      timeframe,
      mode,
      sendSignalScreenshot,
      sendResultScreenshot,
      selectedPairs,
      autoMode,
      manualEngine,
      botHeader,
      telegramHandle,
      timezoneOffsetHours,
      minPayout: payoutFilter === '80' ? 80 : 0,
      minConfidence,
    };
    if (apiKeyInput.trim()) patch.apiKey = apiKeyInput.trim();
    if (telegramTokenInput.trim()) patch.telegramToken = telegramTokenInput.trim();
    return patch;
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await onSaveConfig(buildPatch());
      setApiKeyInput('');
      setTelegramTokenInput('');
      setFeedback({ok: true, text: 'Settings & API key saved successfully.'});
      if (market !== config.market) {
        await onRefreshPairs();
      }
    } catch (err) {
      setFeedback({ok: false, text: err instanceof Error ? err.message : 'Failed to save settings.'});
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndStart = async () => {
    if (running) {
      onStopBot();
      return;
    }
    setStarting(true);
    setFeedback(null);
    try {
      await onStartWithConfig(buildPatch());
      setApiKeyInput('');
      setTelegramTokenInput('');
      setFeedback({ok: true, text: 'Bot started! Now auto-analyzing selected markets.'});
    } catch (err) {
      setFeedback({ok: false, text: err instanceof Error ? err.message : 'Failed to start bot.'});
    } finally {
      setStarting(false);
    }
  };

  const handleTestApi = async () => {
    setTestingApi(true);
    setFeedback(null);
    try {
      const r = await fetch('/api/test/api', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({apiKey: apiKeyInput.trim() || undefined}),
      });
      const data = (await r.json()) as {ok: boolean; message?: string; error?: string; config?: PublicBotConfig};
      if (data.ok && data.config) {
        onConfigSynced(data.config);
        setApiKeyInput('');
      }
      setFeedback({ok: data.ok, text: data.ok ? data.message || 'API key verified & saved!' : data.error || 'Connection failed.'});
    } catch (err) {
      setFeedback({ok: false, text: err instanceof Error ? err.message : 'Connection failed.'});
    } finally {
      setTestingApi(false);
    }
  };

  const handleTestTelegram = async () => {
    setTestingTg(true);
    setFeedback(null);
    try {
      const r = await fetch('/api/test/telegram', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          telegramToken: telegramTokenInput.trim() || undefined,
          chatId,
          botHeader,
          telegramHandle,
        }),
      });
      const data = (await r.json()) as {ok: boolean; message?: string; error?: string; config?: PublicBotConfig};
      if (data.ok && data.config) {
        onConfigSynced(data.config);
        setTelegramTokenInput('');
      }
      setFeedback({
        ok: data.ok,
        text: data.ok ? data.message || 'Telegram connected & saved!' : data.error || 'Telegram test failed.',
      });
    } catch (err) {
      setFeedback({ok: false, text: err instanceof Error ? err.message : 'Telegram test failed.'});
    } finally {
      setTestingTg(false);
    }
  };

  const tplCfg = {botHeader, telegramHandle, timezoneOffsetHours};
  const previewSignal = formatTelegramSignalMessage(
    {pair: 'USDJPY', pairDisplay: 'USD/JPY', timeframeLabel: `${timeframe / 60}M`, entryTime: '13:02', direction: 'CALL', mode},
    tplCfg,
  );
  const previewWin = formatTelegramResultMessage(
    {pair: 'EURJPY', entryTime: '12:27', direction: 'CALL', status: 'WIN'},
    tplCfg,
  );
  const previewMtg = formatTelegramResultMessage(
    {pair: 'EURJPY', entryTime: '12:27', direction: 'CALL', status: 'MTG'},
    tplCfg,
  );
  const previewLoss = formatTelegramResultMessage(
    {pair: 'EURJPY', entryTime: '12:27', direction: 'CALL', status: 'LOSS'},
    tplCfg,
  );

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Bot Setup</h1>
        <p className="mt-1 text-sm text-slate-400">
          Connect Telegram, choose your mode and markets, then click Start Bot at the bottom.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.ok
              ? 'border-[#10F095]/45 bg-[#10F095]/10 text-[#6EE7B7]'
              : 'border-[#FF3B6B]/45 bg-[#FF3B6B]/10 text-[#FF8FA8]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Telegram Credentials & Branding */}
        <section className="space-y-4 rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">Telegram Connection</h2>
            <span className={`inline-flex items-center gap-1 text-xs font-semibold ${config.hasTelegramToken && config.chatId ? 'text-[#10F095]' : 'text-slate-400'}`}>
              {config.hasTelegramToken && config.chatId && <ShieldCheck className="h-3.5 w-3.5" />}
              {config.hasTelegramToken && config.chatId ? 'Saved & Connected' : 'Not connected'}
            </span>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Bot Token</label>
            <div className="relative">
              <input
                type={showTgToken ? 'text' : 'password'}
                value={telegramTokenInput}
                onChange={(e) => setTelegramTokenInput(e.target.value)}
                placeholder={config.hasTelegramToken ? `Saved (${config.telegramTokenPreview}) — paste to replace` : '123456789:AAH...'}
                className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3.5 py-2.5 pr-10 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={() => setShowTgToken((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showTgToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Chat ID / Channel ID</label>
            <input
              type="text"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder="-1001234567890 or @your_channel"
              className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Signal Header</label>
              <input
                type="text"
                value={botHeader}
                onChange={(e) => setBotHeader(e.target.value)}
                className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Telegram Handle</label>
              <input
                type="text"
                value={telegramHandle}
                onChange={(e) => setTelegramHandle(e.target.value)}
                className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3.5 py-2.5 font-mono text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={testingTg}
              onClick={handleTestTelegram}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/20 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {testingTg ? 'Testing & Saving...' : 'Test & Save Telegram'}
            </button>
            {config.hasTelegramToken && config.chatId && (
              <span className="text-[11px] text-slate-400">
                Auto-sends next-candle signals to <span className="font-mono text-slate-200">{config.chatId}</span>
              </span>
            )}
          </div>
        </section>

        {/* 2. Mode, Screenshots & API Key (NO Base URL or endpoints shown!) */}
        <div className="flex flex-col gap-6">
          <section className="space-y-4 rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
            <h2 className="font-display text-base font-bold text-white">Mode & Screenshots</h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('NON_MTG')}
                className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                  mode === 'NON_MTG'
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-[#1B2847] bg-[#060A13] text-slate-400 hover:border-slate-600'
                }`}
              >
                <div className="text-sm font-bold">Non-MTG</div>
                <div className="mt-0.5 text-[11px] opacity-80">Direct signal only</div>
              </button>
              <button
                type="button"
                onClick={() => setMode('MTG_1')}
                className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                  mode === 'MTG_1'
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-[#1B2847] bg-[#060A13] text-slate-400 hover:border-slate-600'
                }`}
              >
                <div className="text-sm font-bold">MTG 1</div>
                <div className="mt-0.5 text-[11px] opacity-80">1-step recovery</div>
              </button>
            </div>

            <div className="space-y-2.5">
              <SwitchRow
                title="Signal Screenshot"
                description="Send chart screenshot with each signal"
                checked={sendSignalScreenshot}
                onChange={setSendSignalScreenshot}
              />
              <SwitchRow
                title="Result Screenshot"
                description="Send chart screenshot with each result"
                checked={sendResultScreenshot}
                onChange={setSendResultScreenshot}
              />
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <KeyRound className="h-4 w-4 text-violet-400" />
                API Key
              </h2>
              <span className="inline-flex items-center gap-1 text-xs text-[#10F095]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {config.hasApiKey ? 'Saved' : 'Not set'}
              </span>
            </div>

            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={config.hasApiKey ? `Saved (${config.apiKeyPreview}) — enter new key to update` : 'Enter API key'}
                className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3.5 py-2.5 pr-10 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-violet-400"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="rounded-xl border border-[#10F095]/45 bg-[#10F095]/10 px-4 py-2 text-xs font-semibold text-[#10F095] transition-colors hover:bg-[#10F095]/20 disabled:opacity-50"
              >
                Update Key
              </button>
              <button
                type="button"
                disabled={testingApi}
                onClick={handleTestApi}
                className="rounded-xl border border-violet-500/45 bg-violet-500/15 px-4 py-2 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/25 disabled:opacity-50"
              >
                {testingApi ? 'Checking...' : 'Test Key'}
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* 3. Compact Strategy Options */}
      <section className="rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <label className="mb-1.5 block text-xs text-slate-400">Market</label>
            <select
              value={market}
              onChange={(e) => setMarket(e.target.value as 'otc' | 'live')}
              className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3 py-2.5 text-xs text-white outline-none focus:border-cyan-400"
            >
              <option value="otc">OTC</option>
              <option value="live">Live / Real</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-slate-400">Timeframe</label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(Number(e.target.value))}
              className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3 py-2.5 font-mono text-xs text-white outline-none focus:border-cyan-400"
            >
              <option value={60}>1M</option>
              <option value={120}>2M</option>
              <option value={180}>3M</option>
              <option value={300}>5M</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-slate-400">Timezone (UTC)</label>
            <input
              type="number"
              min={-12}
              max={14}
              value={timezoneOffsetHours}
              onChange={(e) => setTimezoneOffsetHours(Number(e.target.value))}
              className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3 py-2.5 font-mono text-xs text-white outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-slate-400">Min Confidence %</label>
            <input
              type="number"
              min={50}
              max={95}
              value={minConfidence}
              onChange={(e) => setMinConfidence(Number(e.target.value))}
              className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3 py-2.5 font-mono text-xs text-white outline-none focus:border-cyan-400"
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="mb-1.5 block text-xs text-slate-400">Strategy Engine</label>
            <select
              value={autoMode ? 'AUTO' : manualEngine}
              onChange={(e) => {
                if (e.target.value === 'AUTO') setAutoMode(true);
                else {
                  setAutoMode(false);
                  setManualEngine(e.target.value);
                }
              }}
              className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] px-3 py-2.5 font-mono text-xs text-white outline-none focus:border-cyan-400"
            >
              <option value="AUTO">Auto Best Engine</option>
              {strategies.map((s) => (
                <option key={s.index} value={String(s.displayNumber)}>
                  #{s.displayNumber} {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 4. Markets Selection with 80%+ Payout Quick Filter */}
      <section className="rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-white">Select Markets</h2>
            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
              {selectedPairs.length} selected · {highPayoutOpenCount} open markets at 80%+ payout
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Two clear quick payout filters */}
            <div className="flex items-center rounded-xl border border-[#1B2847] bg-[#060A13] p-1">
              <button
                type="button"
                onClick={handleSelect80Plus}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  payoutFilter === '80'
                    ? 'bg-[#10F095] text-[#04120C]'
                    : 'text-[#10F095] hover:bg-[#10F095]/10'
                }`}
              >
                80%+ Payout
              </button>
              <button
                type="button"
                onClick={handleSelectAllOpen}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  payoutFilter === 'ALL'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                All Open
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSelectedPairs([])}
              className="whitespace-nowrap rounded-xl border border-[#1B2847] bg-[#060A13] px-3 py-2 text-xs text-slate-400 transition-colors hover:text-white"
            >
              Clear
            </button>

            <div className="relative w-44">
              <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={pairSearch}
                onChange={(e) => setPairSearch(e.target.value)}
                placeholder="Search pair..."
                className="w-full rounded-xl border border-[#1B2847] bg-[#060A13] py-2 pr-3 pl-9 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 lg:grid-cols-6">
          {filteredPairs.map((p) => {
            const active = selectedPairs.includes(p.symbol);
            return (
              <button
                key={p.symbol}
                type="button"
                onClick={() => togglePair(p.symbol)}
                className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/15 text-white'
                    : 'border-[#1B2847] bg-[#060A13] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="truncate font-mono text-[11px] font-bold">{p.name.replace(' (OTC)', '')}</div>
                <div className="mt-0.5 flex items-center justify-between font-mono text-[10px]">
                  <span className={p.open ? 'text-[#10F095]' : 'text-slate-500'}>{p.open ? 'OPEN' : 'CLOSED'}</span>
                  <span className={`tabular-nums ${p.payout >= 80 ? 'font-bold text-[#10F095]' : 'text-slate-300'}`}>
                    {p.payout}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Optional compact Message Preview toggle */}
      <section className="rounded-2xl border border-[#1B2847] bg-[#0B1221] p-4">
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
        >
          {showPreview ? 'Hide Telegram format preview' : 'Show Telegram format preview'}
        </button>
        {showPreview && (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <PreviewCard title="Signal" text={previewSignal} accent="border-cyan-500/35" />
            <PreviewCard title="Direct Win" text={previewWin} accent="border-[#10F095]/35" />
            <PreviewCard title="MTG 1 Win" text={previewMtg} accent="border-amber-400/35" />
            <PreviewCard title="Loss" text={previewLoss} accent="border-[#FF3B6B]/35" />
          </div>
        )}
      </section>

      {/* Bottom Save & Start Bot Bar (as requested) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#1B2847] bg-[#0B1221] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-slate-400">
          Ready with <span className="font-mono font-bold text-white">{selectedPairs.length}</span> markets ·{' '}
          <span className="font-mono font-bold text-cyan-300">{mode === 'MTG_1' ? 'MTG 1' : 'Non-MTG'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1B2847] bg-[#070C17] px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-cyan-400/50 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>

          <button
            type="button"
            disabled={starting}
            onClick={handleSaveAndStart}
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-7 py-3 text-sm font-bold transition-all disabled:opacity-50 ${
              running
                ? 'border border-[#FF3B6B]/60 bg-[#FF3B6B]/20 text-[#FF6B8A] hover:bg-[#FF3B6B]/30'
                : 'bg-[#10F095] text-[#04120C] shadow-[0_0_24px_-4px_rgba(16,240,149,0.6)] hover:bg-[#34F5A8]'
            }`}
          >
            {running ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            {starting ? 'Starting...' : running ? 'Stop Bot' : 'Start Bot'}
          </button>
        </div>
      </div>
    </form>
  );
};

const SwitchRow: React.FC<{
  title: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({title, description, checked, onChange}) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`flex w-full items-center justify-between gap-4 rounded-xl border px-4 py-2.5 text-left transition-colors ${
      checked ? 'border-[#10F095]/40 bg-[#10F095]/10' : 'border-[#1B2847] bg-[#060A13]'
    }`}
  >
    <div>
      <div className="text-xs font-semibold text-white">{title}</div>
      <div className="mt-0.5 text-[11px] text-slate-400">{description}</div>
    </div>
    <span
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[#10F095]' : 'bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-[#060A13] transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </span>
  </button>
);

const PreviewCard: React.FC<{title: string; text: string; accent: string}> = ({title, text, accent}) => (
  <div className={`rounded-xl border bg-[#060A13] p-3.5 ${accent}`}>
    <div className="mb-2 text-[11px] font-semibold text-slate-400">{title}</div>
    <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-slate-100">{text}</pre>
  </div>
);
