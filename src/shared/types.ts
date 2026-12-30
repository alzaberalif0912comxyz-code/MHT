export interface Candle {
  time: string;
  epoch: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  payout?: number;
  chart_open?: boolean;
}

export interface MarketPair {
  symbol: string;
  name: string;
  market: 'otc' | 'live';
  category: string;
  open: boolean;
  payout: number;
  updated_at?: string;
}

export type SignalDirection = 'CALL' | 'PUT';
export type SignalMode = 'NON_MTG' | 'MTG_1';
export type EntryTiming = 'Running Candle' | 'Next Candle';
export type StrategyDirectionMode = 'Normal' | 'Reverse';
export type EmaRuleMode = 'Only EMA' | 'Strategy + EMA';
export type DashStyle = 'Neon Purple' | 'Gold Royal' | 'Emerald Glass';
export type SignalOutcome = 'WIN' | 'MTG' | 'LOSS' | 'WAIT';

export interface StrategySignalRecord {
  sigIndex: number;
  endIndex: number;
  sigEpoch: number;
  endEpoch: number;
  direction: SignalDirection;
  win: boolean;
  mtg: boolean;
  entryOpen: number;
  exitClose: number;
}

export interface RankedStrategy {
  index: number;
  displayNumber: number;
  name: string;
  total: number;
  wins: number;
  losses: number;
  directWins: number;
  mtgWins: number;
  accuracy: number;
  score: number;
  pendingDirection: SignalDirection | null;
  pendingIsMtg: boolean;
  isSelected: boolean;
}

export interface CandlePressure {
  buyers: number;
  sellers: number;
  delta: number;
  label: string;
  bullish: boolean;
}

export interface MrfAnalysis {
  selectedIndex: number;
  selectedDisplayNumber: number;
  selectedName: string;
  autoMode: boolean;
  total: number;
  wins: number;
  directWins: number;
  mtgWins: number;
  losses: number;
  accuracy: number;
  rating: 'NO DATA' | 'EXCELLENT' | 'GOOD' | 'AVERAGE' | 'WEAK';
  pendingDirection: SignalDirection | null;
  pendingSigIndex: number;
  pendingIsNew: boolean;
  pendingIsMtg: boolean;
  confidence: number;
  history: StrategySignalRecord[];
  topStrategies: RankedStrategy[];
  pressure: CandlePressure;
  ema9: number[];
  ema21: number[];
  ema50: number[];
  bbUpper: number[];
  bbLower: number[];
  bbMid: number[];
  rsi14: number[];
  currentEpoch: number;
}

export interface SignalHistoryItem {
  id: string;
  pair: string;
  pairDisplay: string;
  timeframe: number; // seconds, e.g. 60
  timeframeLabel: string; // e.g. 1M
  entryTime: string; // e.g. 13:02
  entryEpoch: number;
  direction: SignalDirection;
  mode: SignalMode;
  strategyNumber: number;
  strategyName: string;
  confidence: number;
  payout: number;
  entryPrice: number;
  exitPrice?: number;
  mtgPrice?: number;
  evaluation: string;
  status: SignalOutcome;
  createdAt: string;
  resolvedAt?: string;
  telegramSignalSent?: boolean;
  telegramResultSent?: boolean;
  gapFlag?: string;
}

export interface HistoryStats {
  total: number;
  completed: number;
  totalWins: number;
  directWins: number;
  mtgWins: number;
  totalLosses: number;
  pending: number;
  directAccuracy: number;
  totalAccuracy: number;
}

export interface PublicBotConfig {
  baseUrl: string;
  hasApiKey: boolean;
  apiKeyPreview: string;
  hasTelegramToken: boolean;
  telegramTokenPreview: string;
  chatId: string;
  broker: string;
  market: 'otc' | 'live';
  selectedPairs: string[];
  timeframe: number;
  mode: SignalMode;
  sendSignalScreenshot: boolean;
  sendResultScreenshot: boolean;
  autoMode: boolean;
  manualEngine: string;
  lockTop: boolean;
  entryMode: EntryTiming;
  signalMode: StrategyDirectionMode;
  emaRule: EmaRuleMode;
  gap: number;
  winLen: number;
  botHeader: string;
  telegramHandle: string;
  timezoneOffsetHours: number;
  dashStyle: DashStyle;
  listSize: 10 | 20;
  minPayout: number;
  minConfidence: number;
  scanIntervalSec: number;
}

export interface BotConfigUpdate extends Partial<Omit<PublicBotConfig, 'hasApiKey' | 'apiKeyPreview' | 'hasTelegramToken' | 'telegramTokenPreview'>> {
  apiKey?: string;
  telegramToken?: string;
}

export interface PendingScreenshotJob {
  id: string;
  kind: 'signal' | 'result';
  item: SignalHistoryItem;
  candles: Candle[];
  analysis: MrfAnalysis;
  createdAt: number;
}

export interface BotStatus {
  running: boolean;
  startedAt: string | null;
  lastScanAt: string | null;
  scannedPairs: number;
  activePair: string | null;
  lastSignalAt: string | null;
  lastError: string | null;
  apiHealthy: boolean | null;
  telegramConfigured: boolean;
  pendingScreenshots: PendingScreenshotJob[];
}

export interface ScannerPairRow {
  symbol: string;
  name: string;
  market: 'otc' | 'live';
  open: boolean;
  payout: number;
  strategyNumber: number;
  strategyName: string;
  wins: number;
  directWins: number;
  mtgWins: number;
  losses: number;
  total: number;
  accuracy: number;
  rating: 'NO DATA' | 'EXCELLENT' | 'GOOD' | 'AVERAGE' | 'WEAK';
  pendingDirection: SignalDirection | null;
  pendingIsMtg: boolean;
  confidence: number;
  buyers: number;
  sellers: number;
  pressureLabel: string;
  bullish: boolean;
}

