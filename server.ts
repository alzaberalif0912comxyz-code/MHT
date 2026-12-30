import dotenv from 'dotenv';
import express, {type Request, type Response} from 'express';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import {createServer as createViteServer} from 'vite';
import {analyzeMrf} from './src/shared/mrfEngine.ts';
import {
  computeHistoryStats,
  formatEpochInTz,
  formatPairSlash,
  formatPrice,
  formatTelegramParticularMessage,
  formatTelegramResultMessage,
  formatTelegramSignalMessage,
  formatTimeframeLabel,
} from './src/shared/formatters.ts';
import type {
  BotConfigUpdate,
  BotStatus,
  Candle,
  MarketPair,
  PendingScreenshotJob,
  PublicBotConfig,
  ScannerPairRow,
  SignalDirection,
  SignalHistoryItem,
  SignalMode,
  SignalOutcome,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

interface StoredBotConfig extends Omit<PublicBotConfig, 'hasApiKey' | 'apiKeyPreview' | 'hasTelegramToken' | 'telegramTokenPreview'> {
  apiKey: string;
  telegramToken: string;
}

const DEFAULT_BASE_URL = 'https://api.quantexbot.pro/v1';

const DEFAULT_CONFIG: StoredBotConfig = {
  baseUrl: process.env.QUANTEX_API_BASE_URL?.trim() || DEFAULT_BASE_URL,
  apiKey: process.env.QUANTEX_API_KEY?.trim() || '',
  telegramToken: process.env.TELEGRAM_BOT_TOKEN?.trim() || '',
  chatId: process.env.TELEGRAM_CHAT_ID?.trim() || '',
  broker: 'quotex',
  market: 'otc',
  selectedPairs: ['BNBUSD_otc', 'EURUSD_otc', 'GBPUSD_otc', 'USDJPY_otc', 'EURJPY_otc', 'AUDCAD_otc'],
  timeframe: 60,
  mode: 'MTG_1',
  sendSignalScreenshot: true,
  sendResultScreenshot: true,
  autoMode: true,
  manualEngine: '10',
  lockTop: false,
  entryMode: 'Next Candle',
  signalMode: 'Normal',
  emaRule: 'Strategy + EMA',
  gap: 3,
  winLen: 20,
  botHeader: '👑 TXL_KING_BOT 👑',
  telegramHandle: '@T_X_L_Trading',
  timezoneOffsetHours: 6,
  dashStyle: 'Neon Purple',
  listSize: 10,
  minPayout: 70,
  minConfidence: 60,
  scanIntervalSec: 5,
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function loadConfig(): StoredBotConfig {
  ensureDataDir();
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) as Partial<StoredBotConfig>;
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        apiKey: parsed.apiKey?.trim() || process.env.QUANTEX_API_KEY?.trim() || '',
        telegramToken: parsed.telegramToken?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim() || '',
        chatId: parsed.chatId?.trim() || process.env.TELEGRAM_CHAT_ID?.trim() || '',
        baseUrl: isSafeExternalHttpsUrl(parsed.baseUrl) ? parsed.baseUrl!.trim().replace(/\/+$/, '') : DEFAULT_CONFIG.baseUrl,
      };
    }
  } catch {
    // Fall back to defaults on corrupted file
  }
  return {...DEFAULT_CONFIG};
}

function saveConfig(cfg: StoredBotConfig) {
  ensureDataDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

function loadHistory(): SignalHistoryItem[] {
  ensureDataDir();
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore parse error
  }
  return [];
}

function saveHistory(items: SignalHistoryItem[]) {
  ensureDataDir();
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(items.slice(0, 500), null, 2), 'utf8');
}

function maskSecret(val: string): string {
  if (!val) return '';
  if (val.length <= 10) return '•••••' + val.slice(-2);
  return `${val.slice(0, 8)}•••••${val.slice(-5)}`;
}

function toPublicConfig(cfg: StoredBotConfig): PublicBotConfig {
  const {apiKey, telegramToken, ...rest} = cfg;
  return {
    ...rest,
    hasApiKey: Boolean(apiKey),
    apiKeyPreview: maskSecret(apiKey),
    hasTelegramToken: Boolean(telegramToken),
    telegramTokenPreview: maskSecret(telegramToken),
  };
}

function isPrivateIp(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80:')) return true;
  if (net.isIPv4(h)) {
    const parts = h.split('.').map(Number);
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  return false;
}

function isSafeExternalHttpsUrl(raw?: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateIp(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function sanitizeImageDataUrl(raw?: string): Buffer | null {
  if (!raw || typeof raw !== 'string') return null;
  const match = raw.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 6 * 1024 * 1024) return null;
  return buf;
}

// ===== State =====
let botConfig = loadConfig();
let history: SignalHistoryItem[] = loadHistory();
let botRunning = false;
let botStartedAt: string | null = null;
let lastScanAt: string | null = null;
let lastSignalAt: string | null = null;
let lastError: string | null = null;
let apiHealthy: boolean | null = null;
let activePair: string | null = null;
let scanTimer: NodeJS.Timeout | null = null;
let isScanning = false;
const lastDispatchedSigKey = new Map<string, string>();
const pendingScreenshots = new Map<string, PendingScreenshotJob>();
const screenshotFallbackTimers = new Map<string, NodeJS.Timeout>();

// Lightweight API cache
const pairsCache = new Map<string, {at: number; data: MarketPair[]}>();
const candlesCache = new Map<string, {at: number; data: Candle[]; payout?: number}>();

// ===== Upstream QuantexBot API helpers =====
async function fetchUpstreamPairs(broker: string, market: 'otc' | 'live', force = false): Promise<MarketPair[]> {
  const key = `${broker}:${market}`;
  const cached = pairsCache.get(key);
  if (!force && cached && Date.now() - cached.at < 25_000) {
    return cached.data;
  }
  const url = `${botConfig.baseUrl}/pairs?broker=${encodeURIComponent(broker)}&market=${encodeURIComponent(market)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${botConfig.apiKey}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`QuantexBot API error ${res.status}: ${text.slice(0, 160)}`);
  }
  const payload = (await res.json()) as {ok?: boolean; data?: MarketPair[]; error?: {message?: string}};
  if (!payload.ok || !Array.isArray(payload.data)) {
    throw new Error(payload.error?.message || 'Unexpected pairs response');
  }
  apiHealthy = true;
  pairsCache.set(key, {at: Date.now(), data: payload.data});
  return payload.data;
}

async function fetchUpstreamCandles(pair: string, timeframeSec: number, limit = 180, force = false): Promise<Candle[]> {
  const key = `${botConfig.broker}:${pair}:${timeframeSec}:${limit}`;
  const cached = candlesCache.get(key);
  if (!force && cached && Date.now() - cached.at < 5_000) {
    return cached.data;
  }
  const url = `${botConfig.baseUrl}/candles?broker=${encodeURIComponent(botConfig.broker)}&pair=${encodeURIComponent(pair)}&timeframe=${encodeURIComponent(String(timeframeSec))}&limit=${encodeURIComponent(String(limit))}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${botConfig.apiKey}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Candles API error ${res.status}: ${text.slice(0, 160)}`);
  }
  const payload = (await res.json()) as {ok?: boolean; data?: {candles?: Candle[]}; error?: {message?: string}};
  const raw = payload.data?.candles;
  if (!payload.ok || !Array.isArray(raw)) {
    throw new Error(payload.error?.message || 'Unexpected candles response');
  }
  const sorted = raw
    .map((c) => ({
      time: c.time,
      epoch: Number(c.epoch),
      open: Number(c.open),
      high: Number(c.high),
      low: Number(c.low),
      close: Number(c.close),
      volume: Number(c.volume || 1),
      payout: c.payout,
      chart_open: c.chart_open,
    }))
    .filter((c) => Number.isFinite(c.epoch) && Number.isFinite(c.close))
    .sort((a, b) => a.epoch - b.epoch);

  apiHealthy = true;
  candlesCache.set(key, {at: Date.now(), data: sorted});
  return sorted;
}

// ===== Telegram helpers =====
async function sendTelegramText(token: string, chatId: string, text: string): Promise<void> {
  if (!token || !chatId) throw new Error('Telegram bot token and chat ID are required.');
  const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as {ok?: boolean; description?: string};
  if (!res.ok || !data.ok) {
    throw new Error(data.description || `Telegram sendMessage failed (${res.status})`);
  }
}

async function sendTelegramPhoto(token: string, chatId: string, photoBuffer: Buffer, caption: string): Promise<void> {
  if (!token || !chatId) throw new Error('Telegram bot token and chat ID are required.');
  const form = new FormData();
  form.append('chat_id', chatId);
  form.append('caption', caption.slice(0, 1024));
  const blob = new Blob([new Uint8Array(photoBuffer)], {type: 'image/png'});
  form.append('photo', blob, 'mht-signal-chart.png');

  const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendPhoto`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as {ok?: boolean; description?: string};
  if (!res.ok || !data.ok) {
    throw new Error(data.description || `Telegram sendPhoto failed (${res.status})`);
  }
}

function getTemplateCfg() {
  return {
    botHeader: botConfig.botHeader,
    telegramHandle: botConfig.telegramHandle,
    timezoneOffsetHours: botConfig.timezoneOffsetHours,
  };
}

function scheduleBotNotification(kind: 'signal' | 'result', item: SignalHistoryItem, candles: Candle[], analysis: ReturnType<typeof analyzeMrf>) {
  if (!botConfig.telegramToken || !botConfig.chatId) return;
  const wantsScreenshot = kind === 'signal' ? botConfig.sendSignalScreenshot : botConfig.sendResultScreenshot;

  if (!wantsScreenshot) {
    const text =
      kind === 'signal'
        ? formatTelegramSignalMessage(item, getTemplateCfg())
        : formatTelegramResultMessage(item, getTemplateCfg());
    void sendTelegramText(botConfig.telegramToken, botConfig.chatId, text)
      .then(() => {
        if (kind === 'signal') item.telegramSignalSent = true;
        else item.telegramResultSent = true;
        saveHistory(history);
      })
      .catch((err) => {
        lastError = err instanceof Error ? err.message : 'Telegram send failed';
      });
    return;
  }

  // Queue job for open browser client to render neon PNG chart screenshot; fall back to text after 4.5s
  const jobId = `${kind}_${item.id}`;
  pendingScreenshots.set(jobId, {
    id: jobId,
    kind,
    item,
    candles: candles.slice(-55),
    analysis,
    createdAt: Date.now(),
  });

  const timer = setTimeout(() => {
    screenshotFallbackTimers.delete(jobId);
    if (!pendingScreenshots.has(jobId)) return;
    pendingScreenshots.delete(jobId);
    const text =
      kind === 'signal'
        ? formatTelegramSignalMessage(item, getTemplateCfg())
        : formatTelegramResultMessage(item, getTemplateCfg());
    void sendTelegramText(botConfig.telegramToken, botConfig.chatId, text)
      .then(() => {
        if (kind === 'signal') item.telegramSignalSent = true;
        else item.telegramResultSent = true;
        saveHistory(history);
      })
      .catch((err) => {
        lastError = err instanceof Error ? err.message : 'Telegram fallback failed';
      });
  }, 4500);
  screenshotFallbackTimers.set(jobId, timer);
}

// ===== Real-time Bot Scanner & Result Resolver =====
function resolveCandleOutcome(direction: SignalDirection, open: number, close: number): boolean {
  if (open === close) return true; // Doji = WIN per MRF engine rule
  return direction === 'CALL' ? close > open : close < open;
}

async function runBotScanCycle() {
  if (!botRunning || isScanning) return;
  if (!botConfig.apiKey) {
    lastError = 'QuantexBot API key is not configured.';
    return;
  }
  isScanning = true;
  try {
    lastScanAt = new Date().toISOString();
    const pairs = await fetchUpstreamPairs(botConfig.broker, botConfig.market);
    const openMap = new Map<string, MarketPair>();
    for (const p of pairs) {
      if (p.open) openMap.set(p.symbol, p);
    }

    const targets = botConfig.selectedPairs.filter((s) => openMap.has(s));
    const scanList = targets.length > 0 ? targets : pairs.filter((p) => p.open && p.payout >= botConfig.minPayout).slice(0, 6).map((p) => p.symbol);

    // 1. Resolve any WAIT signals first
    const pendingItems = history.filter((it) => it.status === 'WAIT');
    for (const item of pendingItems) {
      try {
        const candles = await fetchUpstreamCandles(item.pair, item.timeframe, 120, true);
        if (candles.length < 10) continue;
        const entryIdx = candles.findIndex((c) => c.epoch >= item.entryEpoch);
        if (entryIdx < 0) continue;
        const nowEpoch = Math.floor(Date.now() / 1000);
        const entryCandle = candles[entryIdx];
        if (nowEpoch < entryCandle.epoch + item.timeframe + 2) continue;

        const firstWin = resolveCandleOutcome(item.direction, entryCandle.open, entryCandle.close);
        if (firstWin) {
          item.status = 'WIN';
          item.exitPrice = entryCandle.close;
          item.evaluation = `Candle 1 WIN (${formatPrice(entryCandle.open)} → ${formatPrice(entryCandle.close)})`;
          item.resolvedAt = new Date().toISOString();
          saveHistory(history);
          const analysis = analyzeMrf(candles, {
            autoMode: botConfig.autoMode,
            manualEngine: botConfig.manualEngine,
            useMtg: item.mode === 'MTG_1',
            entryMode: botConfig.entryMode,
            signalMode: botConfig.signalMode,
            emaRule: botConfig.emaRule,
            gap: botConfig.gap,
            winLen: botConfig.winLen,
            timeframeSec: item.timeframe,
          });
          scheduleBotNotification('result', item, candles, analysis);
        } else if (item.mode === 'MTG_1') {
          const mtgCandle = candles[entryIdx + 1];
          if (!mtgCandle || nowEpoch < mtgCandle.epoch + item.timeframe + 2) continue;
          const mtgWin = resolveCandleOutcome(item.direction, mtgCandle.open, mtgCandle.close);
          item.status = mtgWin ? 'MTG' : 'LOSS';
          item.mtgPrice = mtgCandle.open;
          item.exitPrice = mtgCandle.close;
          item.evaluation = mtgWin
            ? `Step 1 MTG WIN (${formatPrice(entryCandle.open)} → ${formatPrice(entryCandle.close)} | ${formatPrice(mtgCandle.open)} → ${formatPrice(mtgCandle.close)})`
            : `C1 + C2 LOSS (${formatPrice(entryCandle.open)} → ${formatPrice(entryCandle.close)} | ${formatPrice(mtgCandle.open)} → ${formatPrice(mtgCandle.close)})`;
          item.resolvedAt = new Date().toISOString();
          saveHistory(history);
          const analysis = analyzeMrf(candles, {
            autoMode: botConfig.autoMode,
            manualEngine: botConfig.manualEngine,
            useMtg: true,
            entryMode: botConfig.entryMode,
            signalMode: botConfig.signalMode,
            emaRule: botConfig.emaRule,
            gap: botConfig.gap,
            winLen: botConfig.winLen,
            timeframeSec: item.timeframe,
          });
          scheduleBotNotification('result', item, candles, analysis);
        } else {
          item.status = 'LOSS';
          item.exitPrice = entryCandle.close;
          item.evaluation = `Non-MTG LOSS (${formatPrice(entryCandle.open)} → ${formatPrice(entryCandle.close)})`;
          item.resolvedAt = new Date().toISOString();
          saveHistory(history);
          const analysis = analyzeMrf(candles, {
            autoMode: botConfig.autoMode,
            manualEngine: botConfig.manualEngine,
            useMtg: false,
            entryMode: botConfig.entryMode,
            signalMode: botConfig.signalMode,
            emaRule: botConfig.emaRule,
            gap: botConfig.gap,
            winLen: botConfig.winLen,
            timeframeSec: item.timeframe,
          });
          scheduleBotNotification('result', item, candles, analysis);
        }
      } catch {
        // Keep pending on transient fetch failure
      }
    }

    // 2. Scan target pairs for fresh NEXT-CANDLE auto-signals
    for (const symbol of scanList.slice(0, 12)) {
      if (!botRunning) break;
      activePair = symbol;
      const meta = openMap.get(symbol);
      if (meta && meta.payout < botConfig.minPayout) continue;

      const candles = await fetchUpstreamCandles(symbol, botConfig.timeframe, 180, true);
      if (candles.length < 25) continue;

      const analysis = analyzeMrf(candles, {
        autoMode: botConfig.autoMode,
        manualEngine: botConfig.manualEngine,
        useMtg: botConfig.mode === 'MTG_1',
        entryMode: 'Next Candle',
        signalMode: botConfig.signalMode,
        emaRule: botConfig.emaRule,
        gap: botConfig.gap,
        winLen: botConfig.winLen,
        timeframeSec: botConfig.timeframe,
      });

      if (!analysis.pendingDirection) continue;
      if (analysis.confidence < botConfig.minConfidence) continue;

      const lastCandle = candles[candles.length - 1];
      // Always target the upcoming NEXT candle so the user receives the signal before entry!
      const nextCandleEpoch = lastCandle.epoch + botConfig.timeframe;
      const sigEpoch = nextCandleEpoch;
      const dedupeKey = `${symbol}:${botConfig.timeframe}:${sigEpoch}`;
      if (lastDispatchedSigKey.get(symbol) === dedupeKey) continue;
      if (history.some((it) => it.pair === symbol && it.entryEpoch === sigEpoch)) {
        continue;
      }
      // Avoid spamming multiple overlapping WAIT signals on the exact same pair
      if (history.some((it) => it.pair === symbol && it.status === 'WAIT')) {
        continue;
      }

      lastDispatchedSigKey.set(symbol, dedupeKey);
      const item: SignalHistoryItem = {
        id: `sig_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        pair: symbol,
        pairDisplay: meta?.name || formatPairSlash(symbol),
        timeframe: botConfig.timeframe,
        timeframeLabel: formatTimeframeLabel(botConfig.timeframe),
        entryTime: formatEpochInTz(sigEpoch, botConfig.timezoneOffsetHours),
        entryEpoch: sigEpoch,
        direction: analysis.pendingDirection,
        mode: botConfig.mode,
        strategyNumber: analysis.selectedDisplayNumber,
        strategyName: analysis.selectedName,
        confidence: analysis.confidence,
        payout: meta?.payout ?? lastCandle.payout ?? 80,
        entryPrice: lastCandle.close,
        evaluation: `${botConfig.mode === 'MTG_1' ? '1-STEP MTG' : 'NON-MTG'} · Pending`,
        status: 'WAIT',
        createdAt: new Date().toISOString(),
      };

      history.unshift(item);
      if (history.length > 500) history = history.slice(0, 500);
      saveHistory(history);
      lastSignalAt = item.createdAt;
      lastError = null;
      scheduleBotNotification('signal', item, candles, analysis);
      break; // Dispatch at most 1 fresh signal per scan cycle to avoid spam bursts
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : 'Bot scan cycle failed';
    apiHealthy = false;
  } finally {
    isScanning = false;
  }
}

function startBotLoop() {
  botRunning = true;
  botStartedAt = new Date().toISOString();
  lastError = null;
  if (scanTimer) clearInterval(scanTimer);
  const ms = Math.max(4, Math.min(60, botConfig.scanIntervalSec || 5)) * 1000;
  scanTimer = setInterval(() => void runBotScanCycle(), ms);
  void runBotScanCycle();
}

function stopBotLoop() {
  botRunning = false;
  if (scanTimer) {
    clearInterval(scanTimer);
    scanTimer = null;
  }
  activePair = null;
}

// ===== Express App =====
async function main() {
  const app = express();
  app.use(express.json({limit: '10mb'}));

  // Config endpoints
  app.get('/api/config', (_req: Request, res: Response) => {
    res.json({ok: true, config: toPublicConfig(botConfig)});
  });

  app.put('/api/config', (req: Request, res: Response) => {
    const body = (req.body || {}) as BotConfigUpdate;
    const next: StoredBotConfig = {...botConfig};

    if (typeof body.baseUrl === 'string' && body.baseUrl.trim()) {
      if (!isSafeExternalHttpsUrl(body.baseUrl)) {
        res.status(400).json({ok: false, error: 'Base URL must be a valid public https:// URL.'});
        return;
      }
      next.baseUrl = body.baseUrl.trim().replace(/\/+$/, '');
    }
    if (typeof body.apiKey === 'string' && body.apiKey.trim() && !body.apiKey.includes('•••••')) {
      next.apiKey = body.apiKey.trim();
      pairsCache.clear();
      candlesCache.clear();
      apiHealthy = null;
    }
    if (typeof body.telegramToken === 'string' && body.telegramToken.trim() && !body.telegramToken.includes('•••••')) {
      next.telegramToken = body.telegramToken.trim();
    }
    if (typeof body.chatId === 'string') next.chatId = body.chatId.trim();
    if (typeof body.broker === 'string' && body.broker.trim()) next.broker = body.broker.trim();
    if (body.market === 'otc' || body.market === 'live') next.market = body.market;
    if (Array.isArray(body.selectedPairs)) {
      next.selectedPairs = body.selectedPairs.filter((s): s is string => typeof s === 'string' && s.length > 0).slice(0, 30);
    }
    if (typeof body.timeframe === 'number' && [30, 60, 120, 180, 300].includes(body.timeframe)) next.timeframe = body.timeframe;
    if (body.mode === 'NON_MTG' || body.mode === 'MTG_1') next.mode = body.mode;
    if (typeof body.sendSignalScreenshot === 'boolean') next.sendSignalScreenshot = body.sendSignalScreenshot;
    if (typeof body.sendResultScreenshot === 'boolean') next.sendResultScreenshot = body.sendResultScreenshot;
    if (typeof body.autoMode === 'boolean') next.autoMode = body.autoMode;
    if (typeof body.manualEngine === 'string') next.manualEngine = body.manualEngine.trim().slice(0, 12) || '1';
    if (typeof body.lockTop === 'boolean') next.lockTop = body.lockTop;
    if (body.entryMode === 'Running Candle' || body.entryMode === 'Next Candle') next.entryMode = body.entryMode;
    if (body.signalMode === 'Normal' || body.signalMode === 'Reverse') next.signalMode = body.signalMode;
    if (body.emaRule === 'Only EMA' || body.emaRule === 'Strategy + EMA') next.emaRule = body.emaRule;
    if (typeof body.gap === 'number') next.gap = Math.max(3, Math.min(15, Math.round(body.gap)));
    if (typeof body.winLen === 'number') next.winLen = Math.max(5, Math.min(100, Math.round(body.winLen)));
    if (typeof body.botHeader === 'string') next.botHeader = body.botHeader.trim().slice(0, 64) || '👑 TXL_KING_BOT 👑';
    if (typeof body.telegramHandle === 'string') next.telegramHandle = body.telegramHandle.trim().slice(0, 48) || '@T_X_L_Trading';
    if (typeof body.timezoneOffsetHours === 'number') next.timezoneOffsetHours = Math.max(-12, Math.min(14, Math.round(body.timezoneOffsetHours)));
    if (body.dashStyle === 'Neon Purple' || body.dashStyle === 'Gold Royal' || body.dashStyle === 'Emerald Glass') next.dashStyle = body.dashStyle;
    if (body.listSize === 10 || body.listSize === 20) next.listSize = body.listSize;
    if (typeof body.minPayout === 'number') next.minPayout = Math.max(0, Math.min(99, Math.round(body.minPayout)));
    if (typeof body.minConfidence === 'number') next.minConfidence = Math.max(50, Math.min(95, Math.round(body.minConfidence)));
    if (typeof body.scanIntervalSec === 'number') next.scanIntervalSec = Math.max(6, Math.min(60, Math.round(body.scanIntervalSec)));

    botConfig = next;
    saveConfig(botConfig);

    if (botRunning) {
      if (scanTimer) clearInterval(scanTimer);
      scanTimer = setInterval(() => void runBotScanCycle(), botConfig.scanIntervalSec * 1000);
    }

    res.json({ok: true, config: toPublicConfig(botConfig)});
  });

  // Status & bot control
  app.get('/api/status', (_req: Request, res: Response) => {
    const status: BotStatus = {
      running: botRunning,
      startedAt: botStartedAt,
      lastScanAt,
      scannedPairs: botConfig.selectedPairs.length,
      activePair,
      lastSignalAt,
      lastError,
      apiHealthy,
      telegramConfigured: Boolean(botConfig.telegramToken && botConfig.chatId),
      pendingScreenshots: Array.from(pendingScreenshots.values()),
    };
    res.json({ok: true, status});
  });

  app.post('/api/bot/start', (_req: Request, res: Response) => {
    startBotLoop();
    res.json({ok: true, running: true, startedAt: botStartedAt});
  });

  app.post('/api/bot/stop', (_req: Request, res: Response) => {
    stopBotLoop();
    res.json({ok: true, running: false});
  });

  // Connectivity tests
  app.post('/api/test/api', async (req: Request, res: Response) => {
    const candidateBase = typeof req.body?.baseUrl === 'string' && req.body.baseUrl.trim() ? req.body.baseUrl.trim().replace(/\/+$/, '') : botConfig.baseUrl;
    const candidateKey =
      typeof req.body?.apiKey === 'string' && req.body.apiKey.trim() && !req.body.apiKey.includes('•••••')
        ? req.body.apiKey.trim()
        : botConfig.apiKey;

    if (!isSafeExternalHttpsUrl(candidateBase)) {
      res.status(400).json({ok: false, error: 'Base URL must be a valid public https:// URL.'});
      return;
    }
    if (!candidateKey) {
      res.status(400).json({ok: false, error: 'Please enter an API key first.'});
      return;
    }
    try {
      const r = await fetch(`${candidateBase}/pairs?broker=${encodeURIComponent(botConfig.broker)}&market=${encodeURIComponent(botConfig.market)}`, {
        headers: {Authorization: `Bearer ${candidateKey}`, Accept: 'application/json'},
        signal: AbortSignal.timeout(10_000),
      });
      const data = (await r.json().catch(() => ({}))) as {ok?: boolean; data?: MarketPair[]; error?: {message?: string}};
      if (!r.ok || !data.ok) {
        apiHealthy = false;
        res.status(400).json({ok: false, error: data.error?.message || `API returned HTTP ${r.status}`});
        return;
      }
      apiHealthy = true;
      // Auto-save verified API key persistently so user never has to re-enter it
      let savedChanged = false;
      if (candidateKey !== botConfig.apiKey) {
        botConfig.apiKey = candidateKey;
        pairsCache.clear();
        candlesCache.clear();
        savedChanged = true;
      }
      if (candidateBase !== botConfig.baseUrl) {
        botConfig.baseUrl = candidateBase;
        savedChanged = true;
      }
      if (savedChanged) saveConfig(botConfig);

      const openCount = Array.isArray(data.data) ? data.data.filter((p) => p.open).length : 0;
      res.json({
        ok: true,
        message: `Connected & saved! ${Array.isArray(data.data) ? data.data.length : 0} pairs (${openCount} open).`,
        config: toPublicConfig(botConfig),
      });
    } catch (err) {
      apiHealthy = false;
      res.status(502).json({ok: false, error: err instanceof Error ? err.message : 'Failed to reach API'});
    }
  });

  app.post('/api/test/telegram', async (req: Request, res: Response) => {
    const token =
      typeof req.body?.telegramToken === 'string' && req.body.telegramToken.trim() && !req.body.telegramToken.includes('•••••')
        ? req.body.telegramToken.trim()
        : botConfig.telegramToken;
    const chatId = typeof req.body?.chatId === 'string' && req.body.chatId.trim() ? req.body.chatId.trim() : botConfig.chatId;
    const nextHeader =
      typeof req.body?.botHeader === 'string' && req.body.botHeader.trim()
        ? req.body.botHeader.trim().slice(0, 64)
        : botConfig.botHeader;
    const nextHandle =
      typeof req.body?.telegramHandle === 'string' && req.body.telegramHandle.trim()
        ? req.body.telegramHandle.trim().slice(0, 48)
        : botConfig.telegramHandle;

    if (!token || !chatId) {
      res.status(400).json({ok: false, error: 'Please enter both Telegram Bot Token and Chat ID.'});
      return;
    }
    try {
      const sample = [
        `${nextHeader}`,
        '╭━━━━━━━━━━━━━━━━━━━╮',
        '✅ Telegram connected & saved!',
        `Mode: ${botConfig.mode === 'MTG_1' ? 'MTG_1' : 'NON-MTG'}`,
        `Auto Signal: Next Candle`,
        `Signal Screenshot: ${botConfig.sendSignalScreenshot ? 'ON' : 'OFF'}`,
        `Result Screenshot: ${botConfig.sendResultScreenshot ? 'ON' : 'OFF'}`,
        '╰━━━━━━━━━━━━━━━━━━━╯',
        `📞 Telegram: ${nextHandle}`,
      ].join('\n');
      await sendTelegramText(token, chatId, sample);

      // Persist verified Telegram credentials immediately so user never has to re-enter them!
      botConfig.telegramToken = token;
      botConfig.chatId = chatId;
      botConfig.botHeader = nextHeader;
      botConfig.telegramHandle = nextHandle;
      saveConfig(botConfig);

      res.json({
        ok: true,
        message: 'Telegram connected & saved! Test message sent.',
        config: toPublicConfig(botConfig),
      });
    } catch (err) {
      res.status(400).json({ok: false, error: err instanceof Error ? err.message : 'Telegram test failed'});
    }
  });

  // Market data proxies
  app.get('/api/pairs', async (req: Request, res: Response) => {
    try {
      const marketParam = req.query.market === 'live' ? 'live' : req.query.market === 'otc' ? 'otc' : botConfig.market;
      const all = req.query.all === 'true';
      if (all) {
        const [otc, live] = await Promise.allSettled([
          fetchUpstreamPairs(botConfig.broker, 'otc'),
          fetchUpstreamPairs(botConfig.broker, 'live'),
        ]);
        const merged: MarketPair[] = [];
        if (otc.status === 'fulfilled') merged.push(...otc.value);
        if (live.status === 'fulfilled') merged.push(...live.value);
        res.json({ok: true, pairs: merged});
        return;
      }
      const pairs = await fetchUpstreamPairs(botConfig.broker, marketParam);
      res.json({ok: true, pairs});
    } catch (err) {
      res.status(502).json({ok: false, error: err instanceof Error ? err.message : 'Failed to load pairs'});
    }
  });

  app.get('/api/candles', async (req: Request, res: Response) => {
    const pair = typeof req.query.pair === 'string' && req.query.pair.trim() ? req.query.pair.trim() : botConfig.selectedPairs[0] || 'BNBUSD_otc';
    const tf = Number(req.query.timeframe) || botConfig.timeframe || 60;
    const limit = Math.max(50, Math.min(250, Number(req.query.limit) || 180));
    const useMtgParam = req.query.mode === 'NON_MTG' ? false : req.query.mode === 'MTG_1' ? true : botConfig.mode === 'MTG_1';
    const autoParam = req.query.autoMode === 'false' ? false : req.query.autoMode === 'true' ? true : botConfig.autoMode;
    const manualParam = typeof req.query.manualEngine === 'string' ? req.query.manualEngine : botConfig.manualEngine;
    const lockedIdx = typeof req.query.lockedIndex === 'string' && req.query.lockedIndex !== '' ? Number(req.query.lockedIndex) : null;

    try {
      const candles = await fetchUpstreamCandles(pair, tf, limit);
      const analysis = analyzeMrf(candles, {
        autoMode: autoParam,
        manualEngine: manualParam,
        useMtg: useMtgParam,
        entryMode: botConfig.entryMode,
        signalMode: botConfig.signalMode,
        emaRule: botConfig.emaRule,
        gap: botConfig.gap,
        winLen: botConfig.winLen,
        timeframeSec: tf,
        lockedIndex: Number.isFinite(lockedIdx as number) ? lockedIdx : null,
      });
      res.json({ok: true, pair, timeframe: tf, candles, analysis, dataSource: 'quantexbot'});
    } catch (err) {
      res.status(502).json({ok: false, error: err instanceof Error ? err.message : 'Failed to load candles'});
    }
  });

  const scannerCache = new Map<string, {at: number; rows: ScannerPairRow[]}>();

  app.get('/api/scanner', async (_req: Request, res: Response) => {
    try {
      const cacheKey = `${botConfig.broker}:${botConfig.timeframe}:${botConfig.mode}:${botConfig.autoMode}:${botConfig.manualEngine}:${botConfig.selectedPairs.join(',')}`;
      const cached = scannerCache.get(cacheKey);
      if (cached && Date.now() - cached.at < 12_000) {
        res.json({ok: true, rows: cached.rows, updatedAt: new Date(cached.at).toISOString()});
        return;
      }

      const [otcRes, liveRes] = await Promise.allSettled([
        fetchUpstreamPairs(botConfig.broker, 'otc'),
        fetchUpstreamPairs(botConfig.broker, 'live'),
      ]);
      const pairMap = new Map<string, MarketPair>();
      if (otcRes.status === 'fulfilled') for (const p of otcRes.value) pairMap.set(p.symbol, p);
      if (liveRes.status === 'fulfilled') for (const p of liveRes.value) pairMap.set(p.symbol, p);

      let targets = botConfig.selectedPairs.filter((s) => pairMap.has(s));
      if (targets.length === 0) {
        targets = Array.from(pairMap.values())
          .filter((p) => p.open && p.payout >= 80)
          .sort((a, b) => b.payout - a.payout)
          .slice(0, 8)
          .map((p) => p.symbol);
      }

      const limited = targets.slice(0, 12);
      const settled = await Promise.allSettled(
        limited.map(async (symbol) => {
          const meta = pairMap.get(symbol);
          const candles = await fetchUpstreamCandles(symbol, botConfig.timeframe, 140);
          const analysis = analyzeMrf(candles, {
            autoMode: botConfig.autoMode,
            manualEngine: botConfig.manualEngine,
            useMtg: botConfig.mode === 'MTG_1',
            entryMode: botConfig.entryMode,
            signalMode: botConfig.signalMode,
            emaRule: botConfig.emaRule,
            gap: botConfig.gap,
            winLen: botConfig.winLen,
            timeframeSec: botConfig.timeframe,
          });
          return {
            symbol,
            name: meta?.name || formatPairSlash(symbol),
            market: meta?.market || (symbol.endsWith('_otc') ? 'otc' : 'live'),
            open: meta?.open ?? true,
            payout: meta?.payout ?? candles[candles.length - 1]?.payout ?? 0,
            strategyNumber: analysis.selectedDisplayNumber,
            strategyName: analysis.selectedName,
            wins: analysis.wins,
            directWins: analysis.directWins,
            mtgWins: analysis.mtgWins,
            losses: analysis.losses,
            total: analysis.total,
            accuracy: analysis.accuracy,
            rating: analysis.rating,
            pendingDirection: analysis.pendingDirection,
            pendingIsMtg: analysis.pendingIsMtg,
            confidence: analysis.confidence,
            buyers: analysis.pressure.buyers,
            sellers: analysis.pressure.sellers,
            pressureLabel: analysis.pressure.label,
            bullish: analysis.pressure.bullish,
          };
        }),
      );

      const rows: ScannerPairRow[] = [];
      for (const s of settled) {
        if (s.status === 'fulfilled') rows.push(s.value);
      }
      rows.sort((a, b) => b.accuracy - a.accuracy);

      scannerCache.set(cacheKey, {at: Date.now(), rows});
      res.json({ok: true, rows, updatedAt: new Date().toISOString()});
    } catch (err) {
      res.status(502).json({ok: false, error: err instanceof Error ? err.message : 'Failed to scan pairs'});
    }
  });

  // History CRUD
  app.get('/api/history', (_req: Request, res: Response) => {
    res.json({ok: true, items: history, stats: computeHistoryStats(history)});
  });

  app.post('/api/history', (req: Request, res: Response) => {
    const b = req.body || {};
    const pair = typeof b.pair === 'string' ? b.pair.trim() : '';
    const direction: SignalDirection = b.direction === 'PUT' ? 'PUT' : 'CALL';
    const mode: SignalMode = b.mode === 'NON_MTG' ? 'NON_MTG' : 'MTG_1';
    if (!pair) {
      res.status(400).json({ok: false, error: 'Pair is required'});
      return;
    }
    const entryEpoch = Number(b.entryEpoch) || Math.floor(Date.now() / 1000);
    const timeframe = Number(b.timeframe) || botConfig.timeframe;
    const item: SignalHistoryItem = {
      id: `sig_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      pair,
      pairDisplay: typeof b.pairDisplay === 'string' ? b.pairDisplay : formatPairSlash(pair),
      timeframe,
      timeframeLabel: formatTimeframeLabel(timeframe),
      entryTime: typeof b.entryTime === 'string' ? b.entryTime : formatEpochInTz(entryEpoch, botConfig.timezoneOffsetHours),
      entryEpoch,
      direction,
      mode,
      strategyNumber: Number(b.strategyNumber) || 10,
      strategyName: typeof b.strategyName === 'string' ? b.strategyName : 'STO-REV 13',
      confidence: Number(b.confidence) || 70,
      payout: Number(b.payout) || 80,
      entryPrice: Number(b.entryPrice) || 0,
      evaluation: typeof b.evaluation === 'string' ? b.evaluation : `${mode === 'MTG_1' ? '1-STEP MTG' : 'NON-MTG'} · Pending`,
      status: (['WIN', 'MTG', 'LOSS', 'WAIT'].includes(b.status) ? b.status : 'WAIT') as SignalOutcome,
      createdAt: new Date().toISOString(),
    };
    history.unshift(item);
    saveHistory(history);
    res.json({ok: true, item, stats: computeHistoryStats(history)});
  });

  app.patch('/api/history/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    const idx = history.findIndex((it) => it.id === id);
    if (idx < 0) {
      res.status(404).json({ok: false, error: 'Signal not found'});
      return;
    }
    const b = req.body || {};
    if (['WIN', 'MTG', 'LOSS', 'WAIT'].includes(b.status)) {
      history[idx].status = b.status as SignalOutcome;
      history[idx].resolvedAt = new Date().toISOString();
      if (b.status === 'WIN') history[idx].evaluation = `Manual mark · Direct WIN`;
      if (b.status === 'MTG') history[idx].evaluation = `Manual mark · MTG 1 WIN`;
      if (b.status === 'LOSS') history[idx].evaluation = `Manual mark · LOSS`;
    }
    if (typeof b.gapFlag === 'string') history[idx].gapFlag = b.gapFlag.slice(0, 16);
    saveHistory(history);
    res.json({ok: true, item: history[idx], stats: computeHistoryStats(history)});
  });

  app.delete('/api/history/:id', (req: Request, res: Response) => {
    history = history.filter((it) => it.id !== req.params.id);
    saveHistory(history);
    res.json({ok: true, stats: computeHistoryStats(history)});
  });

  app.delete('/api/history', (_req: Request, res: Response) => {
    history = [];
    saveHistory(history);
    res.json({ok: true, stats: computeHistoryStats(history)});
  });

  // Acknowledge / fulfill automated screenshot job from browser client
  app.post('/api/telegram/complete-job', async (req: Request, res: Response) => {
    const jobId = typeof req.body?.jobId === 'string' ? req.body.jobId : '';
    const job = pendingScreenshots.get(jobId);
    if (!job) {
      res.json({ok: true, skipped: true});
      return;
    }
    pendingScreenshots.delete(jobId);
    const t = screenshotFallbackTimers.get(jobId);
    if (t) {
      clearTimeout(t);
      screenshotFallbackTimers.delete(jobId);
    }

    const caption =
      job.kind === 'signal'
        ? formatTelegramSignalMessage(job.item, getTemplateCfg())
        : formatTelegramResultMessage(job.item, getTemplateCfg());

    try {
      const photoBuf = sanitizeImageDataUrl(req.body?.imageDataUrl);
      if (photoBuf) {
        await sendTelegramPhoto(botConfig.telegramToken, botConfig.chatId, photoBuf, caption);
      } else {
        await sendTelegramText(botConfig.telegramToken, botConfig.chatId, caption);
      }
      const target = history.find((it) => it.id === job.item.id);
      if (target) {
        if (job.kind === 'signal') target.telegramSignalSent = true;
        else target.telegramResultSent = true;
        saveHistory(history);
      }
      res.json({ok: true});
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Telegram photo upload failed';
      res.status(400).json({ok: false, error: lastError});
    }
  });

  // Manual Telegram dispatches
  app.post('/api/telegram/send-signal', async (req: Request, res: Response) => {
    try {
      if (!botConfig.telegramToken || !botConfig.chatId) {
        res.status(400).json({ok: false, error: 'Configure Telegram Bot Token & Chat ID in Setup first.'});
        return;
      }
      const itemInput = req.body?.item as SignalHistoryItem | undefined;
      if (!itemInput?.pair) {
        res.status(400).json({ok: false, error: 'Signal payload missing.'});
        return;
      }
      const caption = formatTelegramSignalMessage(itemInput, getTemplateCfg());
      const useScreenshot = typeof req.body?.includeScreenshot === 'boolean' ? req.body.includeScreenshot : botConfig.sendSignalScreenshot;
      const photoBuf = useScreenshot ? sanitizeImageDataUrl(req.body?.imageDataUrl) : null;

      if (photoBuf) {
        await sendTelegramPhoto(botConfig.telegramToken, botConfig.chatId, photoBuf, caption);
      } else {
        await sendTelegramText(botConfig.telegramToken, botConfig.chatId, caption);
      }

      const existing = history.find((it) => it.id === itemInput.id);
      if (existing) {
        existing.telegramSignalSent = true;
        saveHistory(history);
      } else if (req.body?.saveToHistory !== false) {
        const saved: SignalHistoryItem = {
          ...itemInput,
          id: itemInput.id || `sig_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          createdAt: itemInput.createdAt || new Date().toISOString(),
          telegramSignalSent: true,
        };
        history.unshift(saved);
        saveHistory(history);
      }

      res.json({ok: true, sentWithScreenshot: Boolean(photoBuf), message: caption});
    } catch (err) {
      res.status(400).json({ok: false, error: err instanceof Error ? err.message : 'Failed to send signal to Telegram'});
    }
  });

  app.post('/api/telegram/send-result', async (req: Request, res: Response) => {
    try {
      if (!botConfig.telegramToken || !botConfig.chatId) {
        res.status(400).json({ok: false, error: 'Configure Telegram Bot Token & Chat ID in Setup first.'});
        return;
      }
      const itemInput = req.body?.item as SignalHistoryItem | undefined;
      if (!itemInput?.pair) {
        res.status(400).json({ok: false, error: 'Result payload missing.'});
        return;
      }
      const caption = formatTelegramResultMessage(itemInput, getTemplateCfg());
      const useScreenshot = typeof req.body?.includeScreenshot === 'boolean' ? req.body.includeScreenshot : botConfig.sendResultScreenshot;
      const photoBuf = useScreenshot ? sanitizeImageDataUrl(req.body?.imageDataUrl) : null;

      if (photoBuf) {
        await sendTelegramPhoto(botConfig.telegramToken, botConfig.chatId, photoBuf, caption);
      } else {
        await sendTelegramText(botConfig.telegramToken, botConfig.chatId, caption);
      }

      const existing = history.find((it) => it.id === itemInput.id);
      if (existing) {
        existing.telegramResultSent = true;
        saveHistory(history);
      }
      res.json({ok: true, sentWithScreenshot: Boolean(photoBuf), message: caption});
    } catch (err) {
      res.status(400).json({ok: false, error: err instanceof Error ? err.message : 'Failed to send result to Telegram'});
    }
  });

  app.post('/api/telegram/send-particular', async (req: Request, res: Response) => {
    try {
      const targetIds = Array.isArray(req.body?.ids) ? new Set<string>(req.body.ids) : null;
      const subset = targetIds ? history.filter((it) => targetIds.has(it.id)) : history;
      const message = formatTelegramParticularMessage(subset, getTemplateCfg());

      if (req.body?.previewOnly) {
        res.json({ok: true, message});
        return;
      }
      if (!botConfig.telegramToken || !botConfig.chatId) {
        res.status(400).json({ok: false, error: 'Configure Telegram Bot Token & Chat ID in Setup first.', preview: message});
        return;
      }
      await sendTelegramText(botConfig.telegramToken, botConfig.chatId, message);
      res.json({ok: true, message, count: subset.filter((i) => i.status !== 'WAIT').length});
    } catch (err) {
      res.status(400).json({ok: false, error: err instanceof Error ? err.message : 'Failed to send particular report'});
    }
  });

  // Vite dev / static production mounting
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MHT Premium Bot server running on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
