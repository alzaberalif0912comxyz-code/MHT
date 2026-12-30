import type {
  Candle,
  CandlePressure,
  EmaRuleMode,
  EntryTiming,
  MrfAnalysis,
  RankedStrategy,
  SignalDirection,
  StrategyDirectionMode,
  StrategySignalRecord,
} from './types.ts';

// Exact 245 strategy catalog from MRF_UNLIMITED_V10_977538a0.txt
const DISP_NO_BASE: number[] = [
  10, 5, 83, 216, 124, 146, 20, 112, 49, 107, 84, 132, 214, 9, 81, 152, 170, 205, 163, 18, 44, 173, 6, 192, 36, 53, 74,
  61, 102, 138, 142, 8, 15, 201, 16, 117, 176, 181, 225, 3, 189, 65, 208, 174, 180, 52, 55, 143, 13, 178, 200, 153, 45,
  57, 19, 121, 206, 113, 147, 14, 11, 59, 207, 122, 165, 12, 56, 184, 204, 175, 68, 136, 47, 110, 188, 106, 100, 223,
  77, 133, 213, 215, 38, 1, 179, 155, 140, 48, 114, 99, 135, 128, 220, 187, 221, 195, 39, 101, 120, 75, 217, 92, 98,
  196, 224, 29, 130, 31, 89, 209, 145, 96, 182, 197, 28, 40, 186, 7, 79, 32, 103, 123, 50, 43, 85, 63, 167, 149, 87,
  129, 162, 23, 82, 210, 183, 116, 58, 95, 118, 154, 218, 72, 71, 66, 93, 211, 21, 156, 54, 51, 115, 104, 108, 193, 64,
  91, 35, 90, 160, 137, 134, 199, 194, 157, 109, 105, 42, 30, 67, 172, 212, 27, 2, 62, 151, 159, 37, 33, 161, 203, 88,
  17, 46, 168, 185, 144, 171, 24, 25, 148, 80, 86, 69, 169, 198, 126, 141, 111, 131, 222, 150, 76, 97, 127, 190, 60,
  119, 191, 94, 34, 22, 4, 202, 219, 158, 139, 164, 125, 166, 177, 41, 26, 73, 78, 70,
];

export const STRATEGY_DISPLAY_NUMBERS: number[] = [
  ...DISP_NO_BASE,
  ...Array.from({length: 20}, (_, i) => 226 + i),
];

export const STRATEGY_NAMES: string[] = [
  'HMA 5', 'HMA 8', 'HMA 13', 'HMA 21', 'HMA 34', 'HMA 55', 'HMA 89', 'HMA 144',
  'STO-REV 5', 'STO-REV 8', 'STO-REV 13', 'STO-REV 21', 'STO-REV 34', 'STO-REV 55', 'STO-REV 89', 'STO-REV 144',
  'RSI-X 5', 'RSI-X 8', 'RSI-X 13', 'RSI-X 21', 'RSI-X 34', 'RSI-X 55', 'RSI-X 89', 'RSI-X 144',
  'PULSE 3', 'PULSE 4', 'PULSE 5', 'PULSE 6', 'PULSE 7', 'PULSE 8', 'PULSE 9', 'PULSE 10', 'PULSE 11', 'PULSE 12',
  'SMC FULL', 'STRUCTURE', 'FVG', 'STOCH 5',
  'VOLGRP 3', 'VOLGRP 4', 'VOLGRP 5', 'VOLGRP 6', 'VOLGRP 7', 'VOLGRP 8', 'VOLGRP 9', 'VOLGRP 10', 'VOLGRP 11', 'VOLGRP 12',
  'DEMA9 TOUCH', 'EMA9 TOUCH', 'ZWC', 'ZWR', 'VOL SPIKE', 'RGR', 'FLW', 'RND', 'PPR', 'TRC', 'CCP', 'EMT',
  'BAND 2', 'BAND 3', 'BAND 4', 'BAND 5', 'BAND 6', 'BAND 7', 'BAND 8', 'BAND 9', 'BAND 10', 'BAND 11', 'BAND 12', 'BAND 13',
  'SMA10 X', 'SMA5 X', 'VWAP RSI', 'BB14+EMA', 'BB9', 'MARUF BAND', 'FOREX', 'CANDLE PAT',
  'BB20 TOUCH', 'AO TURN', 'EXHAUST', 'VORTEX', 'EAGLE MA', 'MKR TURN', 'SR BREAK', 'EAGLE COMBO', 'REVERSAL', 'AUTO CYCLE',
  'TL TOUCH', 'TL REJECT', 'COLOR PUSH', 'EMA PULL', 'RND REJ', 'SWING TL', 'Q30 PAT', 'BF COMBO', 'FOREX 8', 'BINARY 10',
  'SMX', 'STP', 'DON', 'VWP', 'KLT', 'ENG', 'PIN', 'INS', 'CLX', 'OBV', 'RSI', 'STO', 'CCI', 'MOM', 'ROC', 'BBW', 'ATR', 'WPR', 'ADX', 'AWO',
  'ZNO', 'WCK', 'ST5', 'VWO', 'MA30 X', 'BFX', 'FRX', 'BIN', 'EGR', 'EGN', 'EGA',
  'ZONE RETEST', 'PIVOT ZONE', 'WICK LEVEL', 'SMA10 G2', 'SMA5 G2', 'STOCH5 G2', 'STOCH8 G2', 'VWAP G2', 'TRIO G2',
  'TL2 TOUCH', 'TL2 INSIDE', 'ZONE CROSS', 'ZONE FLIP', 'WICK TOUCH', 'WICK BREAK', 'RND 3T',
  'ORDER BLOCK', 'BREAKER', 'BREAKER RT', 'BOS', 'CHOCH', 'MSS', 'FVG ZONE', 'IFVG',
  'TREND PLUS', 'STOCH8 RSI', 'TRIO SMA20', 'RSI DIVERG', 'MACD ZERO', 'DMI CROSS', 'ADX DRIVE',
  'EMA RIBBON', 'SMA50 X', 'WMA20 X', 'VWMA X', 'TEMA X', 'DON 55', 'KC BREAK', 'BB SQUEEZE', 'BB REVERT',
  'ATR TREND', 'NR7', 'INSIDE EXP', 'OUTSIDE BAR', '3 MOMENTUM', 'STAR REV', 'TWEEZER', 'VOL BREAK', 'VOL ENGULF',
  'VWAP PULL', 'VWAP RECLAIM', 'MFI X', 'CMF X', 'OBV SMA', 'AD LINE', 'VOL ROC', 'REL VOL', 'MFI DIVERG',
  'WPR REV', 'STOCH RSI', 'CCI HLC3', 'ROC 9', 'TSI', 'ULT OSC', 'FISHER', 'PSAR', 'ICHI TK', 'ICHI CLOUD',
  'PIVOT BREAK', 'PIVOT SWEEP', 'FRACTAL BRK', 'ST PULL', 'EMA PB CONT', 'ATR STOP', 'CH RECLAIM', 'VW MOMENTUM',
  'EMA MICRO', 'STOCH FAST', 'CCI REENTRY', 'BB BASIS', 'KC MID', 'DON 10', '3BAR BREAK', 'ATR IMPULSE',
  'VWAP TAP', 'VOL ZSCORE', 'OBV EMA', 'ROC 3', 'MACD ACCEL', 'DI EXPAND', 'HMA FLIP', 'EMA 5-13', 'RSI CONT', 'COMPRESSION',
  'A SNIPER 5', 'B SNIPER 9', 'C SNIPER 13', 'D TWEEZER', 'E TRC', 'F CCP', 'G EMA TOUCH', 'H MHT 3', 'I MHT 5', 'J MHT 7',
  'K HMA13 X', 'L STO 13', 'M RSI 13', 'N BB20', 'O AO', 'P EXHAUST', 'Q MKR', 'R SR 8', 'S VOL', 'T MARUF',
];

export const STRATEGY_COUNT = 245;

export function getStrategyCatalog() {
  return STRATEGY_NAMES.map((name, index) => ({
    index,
    displayNumber: STRATEGY_DISPLAY_NUMBERS[index],
    name,
    letter: index >= 225 ? 'ABCDEFGHIJKLMNOPQRST'[index - 225] : undefined,
  }));
}

export function resolveManualStrategyIndex(input: string): number {
  const tokens = input
    .toUpperCase()
    .replaceAll(' ', ',')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const one of tokens) {
    const num = Number(one);
    if (Number.isInteger(num) && num >= 1 && num <= STRATEGY_COUNT) {
      const idx = STRATEGY_DISPLAY_NUMBERS.indexOf(num);
      if (idx >= 0) return idx;
    }
    if (one.length === 1) {
      const at = 'ABCDEFGHIJKLMNOPQRST'.indexOf(one);
      if (at >= 0) return 225 + at;
    }
  }
  return 0;
}

// ===== Technical indicator primitives =====
function calcSma(src: number[], len: number): number[] {
  const out = new Array<number>(src.length).fill(NaN);
  let sum = 0;
  let valid = 0;
  for (let i = 0; i < src.length; i++) {
    const v = src[i];
    if (Number.isFinite(v)) {
      sum += v;
      valid++;
    }
    if (i >= len) {
      const old = src[i - len];
      if (Number.isFinite(old)) {
        sum -= old;
        valid--;
      }
    }
    if (i >= len - 1 && valid === len) out[i] = sum / len;
  }
  return out;
}

function calcStdev(src: number[], len: number, mean?: number[]): number[] {
  const avg = mean ?? calcSma(src, len);
  const out = new Array<number>(src.length).fill(NaN);
  for (let i = len - 1; i < src.length; i++) {
    const m = avg[i];
    if (!Number.isFinite(m)) continue;
    let acc = 0;
    let ok = true;
    for (let j = i - len + 1; j <= i; j++) {
      const v = src[j];
      if (!Number.isFinite(v)) {
        ok = false;
        break;
      }
      acc += (v - m) * (v - m);
    }
    if (ok) out[i] = Math.sqrt(acc / len);
  }
  return out;
}

function calcEma(src: number[], len: number): number[] {
  const out = new Array<number>(src.length).fill(NaN);
  if (len <= 1) return src.slice();
  const k = 2 / (len + 1);
  let prev = NaN;
  for (let i = 0; i < src.length; i++) {
    const v = src[i];
    if (!Number.isFinite(v)) {
      out[i] = prev;
      continue;
    }
    if (!Number.isFinite(prev)) {
      prev = v;
    } else {
      prev = v * k + prev * (1 - k);
    }
    out[i] = prev;
  }
  return out;
}

function calcWma(src: number[], len: number): number[] {
  const out = new Array<number>(src.length).fill(NaN);
  const denom = (len * (len + 1)) / 2;
  for (let i = len - 1; i < src.length; i++) {
    let sum = 0;
    let ok = true;
    for (let j = 0; j < len; j++) {
      const v = src[i - len + 1 + j];
      if (!Number.isFinite(v)) {
        ok = false;
        break;
      }
      sum += v * (j + 1);
    }
    if (ok) out[i] = sum / denom;
  }
  return out;
}

function calcHma(src: number[], len: number): number[] {
  const half = Math.max(1, Math.floor(len / 2));
  const sq = Math.max(1, Math.round(Math.sqrt(len)));
  const wHalf = calcWma(src, half);
  const wFull = calcWma(src, len);
  const diff = src.map((_, i) => (Number.isFinite(wHalf[i]) && Number.isFinite(wFull[i]) ? 2 * wHalf[i] - wFull[i] : NaN));
  return calcWma(diff, sq);
}

function calcVwma(src: number[], vol: number[], len: number): number[] {
  const out = new Array<number>(src.length).fill(NaN);
  for (let i = len - 1; i < src.length; i++) {
    let pv = 0;
    let vv = 0;
    for (let j = i - len + 1; j <= i; j++) {
      const v = vol[j] || 1;
      pv += src[j] * v;
      vv += v;
    }
    out[i] = vv > 0 ? pv / vv : src[i];
  }
  return out;
}

function calcRsi(src: number[], len: number): number[] {
  const out = new Array<number>(src.length).fill(NaN);
  if (src.length < 2) return out;
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i < src.length; i++) {
    const ch = src[i] - src[i - 1];
    const g = ch > 0 ? ch : 0;
    const l = ch < 0 ? -ch : 0;
    if (i <= len) {
      avgGain += g / len;
      avgLoss += l / len;
      if (i === len) {
        out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
      }
    } else {
      avgGain = (avgGain * (len - 1) + g) / len;
      avgLoss = (avgLoss * (len - 1) + l) / len;
      out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    }
  }
  return out;
}

function calcStoch(close: number[], high: number[], low: number[], len: number): number[] {
  const out = new Array<number>(close.length).fill(NaN);
  for (let i = len - 1; i < close.length; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - len + 1; j <= i; j++) {
      if (high[j] > hh) hh = high[j];
      if (low[j] < ll) ll = low[j];
    }
    out[i] = hh === ll ? 50 : ((close[i] - ll) / (hh - ll)) * 100;
  }
  return out;
}

function calcHighest(src: number[], len: number): number[] {
  const out = new Array<number>(src.length).fill(NaN);
  for (let i = len - 1; i < src.length; i++) {
    let mx = -Infinity;
    for (let j = i - len + 1; j <= i; j++) if (src[j] > mx) mx = src[j];
    out[i] = mx;
  }
  return out;
}

function calcLowest(src: number[], len: number): number[] {
  const out = new Array<number>(src.length).fill(NaN);
  for (let i = len - 1; i < src.length; i++) {
    let mn = Infinity;
    for (let j = i - len + 1; j <= i; j++) if (src[j] < mn) mn = src[j];
    out[i] = mn;
  }
  return out;
}

function calcTr(high: number[], low: number[], close: number[]): number[] {
  const out = new Array<number>(close.length).fill(0);
  for (let i = 0; i < close.length; i++) {
    if (i === 0) out[i] = high[i] - low[i];
    else out[i] = Math.max(high[i] - low[i], Math.abs(high[i] - close[i - 1]), Math.abs(low[i] - close[i - 1]));
  }
  return out;
}

function calcAtr(high: number[], low: number[], close: number[], len: number): number[] {
  const tr = calcTr(high, low, close);
  const out = new Array<number>(close.length).fill(NaN);
  let prev = NaN;
  for (let i = 0; i < tr.length; i++) {
    if (i < len - 1) continue;
    if (!Number.isFinite(prev)) {
      let s = 0;
      for (let j = 0; j < len; j++) s += tr[j];
      prev = s / len;
    } else {
      prev = (prev * (len - 1) + tr[i]) / len;
    }
    out[i] = prev;
  }
  return out;
}

function calcCci(src: number[], len: number): number[] {
  const sma = calcSma(src, len);
  const out = new Array<number>(src.length).fill(NaN);
  for (let i = len - 1; i < src.length; i++) {
    const m = sma[i];
    if (!Number.isFinite(m)) continue;
    let md = 0;
    for (let j = i - len + 1; j <= i; j++) md += Math.abs(src[j] - m);
    md /= len;
    out[i] = md === 0 ? 0 : (src[i] - m) / (0.015 * md);
  }
  return out;
}

function calcWpr(close: number[], high: number[], low: number[], len: number): number[] {
  const out = new Array<number>(close.length).fill(NaN);
  for (let i = len - 1; i < close.length; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - len + 1; j <= i; j++) {
      if (high[j] > hh) hh = high[j];
      if (low[j] < ll) ll = low[j];
    }
    out[i] = hh === ll ? -50 : ((hh - close[i]) / (hh - ll)) * -100;
  }
  return out;
}

function calcVwap(high: number[], low: number[], close: number[], vol: number[]): number[] {
  const out = new Array<number>(close.length).fill(NaN);
  let pv = 0;
  let vv = 0;
  for (let i = 0; i < close.length; i++) {
    const tp = (high[i] + low[i] + close[i]) / 3;
    const v = vol[i] > 0 ? vol[i] : 1;
    pv += tp * v;
    vv += v;
    out[i] = pv / vv;
  }
  return out;
}

function calcObv(close: number[], vol: number[]): number[] {
  const out = new Array<number>(close.length).fill(0);
  for (let i = 1; i < close.length; i++) {
    const sign = close[i] > close[i - 1] ? 1 : close[i] < close[i - 1] ? -1 : 0;
    out[i] = out[i - 1] + sign * (vol[i] || 1);
  }
  return out;
}

function calcMfi(hlc3: number[], vol: number[], len: number): number[] {
  const out = new Array<number>(hlc3.length).fill(50);
  for (let i = len; i < hlc3.length; i++) {
    let pos = 0;
    let neg = 0;
    for (let j = i - len + 1; j <= i; j++) {
      const mf = hlc3[j] * (vol[j] || 1);
      if (hlc3[j] > hlc3[j - 1]) pos += mf;
      else if (hlc3[j] < hlc3[j - 1]) neg += mf;
    }
    out[i] = neg === 0 ? 100 : 100 - 100 / (1 + pos / neg);
  }
  return out;
}

function calcAdx(high: number[], low: number[], close: number[], len: number) {
  const n = close.length;
  const diPlus = new Array<number>(n).fill(0);
  const diMinus = new Array<number>(n).fill(0);
  const adx = new Array<number>(n).fill(0);
  let smTr = 0;
  let smP = 0;
  let smM = 0;
  let adxVal = 0;
  for (let i = 1; i < n; i++) {
    const up = high[i] - high[i - 1];
    const dn = low[i - 1] - low[i];
    const pdm = up > dn && up > 0 ? up : 0;
    const mdm = dn > up && dn > 0 ? dn : 0;
    const tr = Math.max(high[i] - low[i], Math.abs(high[i] - close[i - 1]), Math.abs(low[i] - close[i - 1]));
    if (i <= len) {
      smTr += tr;
      smP += pdm;
      smM += mdm;
    } else {
      smTr = smTr - smTr / len + tr;
      smP = smP - smP / len + pdm;
      smM = smM - smM / len + mdm;
    }
    if (i >= len && smTr > 0) {
      diPlus[i] = (100 * smP) / smTr;
      diMinus[i] = (100 * smM) / smTr;
      const sum = diPlus[i] + diMinus[i];
      const dx = sum > 0 ? (100 * Math.abs(diPlus[i] - diMinus[i])) / sum : 0;
      adxVal = i === len ? dx : (adxVal * (len - 1) + dx) / len;
      adx[i] = adxVal;
    }
  }
  return {diPlus, diMinus, adx};
}

function calcSupertrend(high: number[], low: number[], close: number[], factor: number, len: number) {
  const atr = calcAtr(high, low, close, len);
  const n = close.length;
  const line = new Array<number>(n).fill(NaN);
  const dir = new Array<number>(n).fill(1);
  let upper = NaN;
  let lower = NaN;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(atr[i])) continue;
    const hl2 = (high[i] + low[i]) / 2;
    const basicU = hl2 + factor * atr[i];
    const basicL = hl2 - factor * atr[i];
    if (!Number.isFinite(upper)) {
      upper = basicU;
      lower = basicL;
      dir[i] = -1;
      line[i] = lower;
      continue;
    }
    upper = basicU < upper || close[i - 1] > upper ? basicU : upper;
    lower = basicL > lower || close[i - 1] < lower ? basicL : lower;
    let d = dir[i - 1];
    if (close[i] > upper) d = -1;
    else if (close[i] < lower) d = 1;
    dir[i] = d;
    line[i] = d === -1 ? lower : upper;
  }
  return {line, dir};
}

function calcPsar(high: number[], low: number[], step = 0.02, maxStep = 0.2): number[] {
  const n = high.length;
  const sar = new Array<number>(n).fill(NaN);
  if (n < 2) return sar;
  let up = true;
  let af = step;
  let ep = high[0];
  let cur = low[0];
  sar[0] = cur;
  for (let i = 1; i < n; i++) {
    cur = cur + af * (ep - cur);
    if (up) {
      if (low[i] < cur) {
        up = false;
        cur = ep;
        ep = low[i];
        af = step;
      } else {
        if (high[i] > ep) {
          ep = high[i];
          af = Math.min(maxStep, af + step);
        }
      }
    } else {
      if (high[i] > cur) {
        up = true;
        cur = ep;
        ep = high[i];
        af = step;
      } else {
        if (low[i] < ep) {
          ep = low[i];
          af = Math.min(maxStep, af + step);
        }
      }
    }
    sar[i] = cur;
  }
  return sar;
}

const crossOver = (a: number[], b: number[] | number, i: number) => {
  if (i < 1) return false;
  const b0 = typeof b === 'number' ? b : b[i];
  const b1 = typeof b === 'number' ? b : b[i - 1];
  return Number.isFinite(a[i]) && Number.isFinite(a[i - 1]) && Number.isFinite(b0) && Number.isFinite(b1) && a[i - 1] <= b1 && a[i] > b0;
};

const crossUnder = (a: number[], b: number[] | number, i: number) => {
  if (i < 1) return false;
  const b0 = typeof b === 'number' ? b : b[i];
  const b1 = typeof b === 'number' ? b : b[i - 1];
  return Number.isFinite(a[i]) && Number.isFinite(a[i - 1]) && Number.isFinite(b0) && Number.isFinite(b1) && a[i - 1] >= b1 && a[i] < b0;
};

export interface MrfAnalyzeOptions {
  autoMode?: boolean;
  manualEngine?: string;
  useMtg?: boolean;
  entryMode?: EntryTiming;
  signalMode?: StrategyDirectionMode;
  emaRule?: EmaRuleMode;
  gap?: number;
  winLen?: number;
  bandDev?: number;
  timeframeSec?: number;
  lockedIndex?: number | null;
}

export function calculateCandlePressure(candles: Candle[]): CandlePressure {
  const recent = candles.slice(-14);
  if (recent.length === 0) {
    return {buyers: 50, sellers: 50, delta: 0, label: 'NEUTRAL', bullish: true};
  }
  let buyForce = 0;
  let sellForce = 0;
  for (let i = 0; i < recent.length; i++) {
    const c = recent[i];
    const weight = 0.7 + (i / recent.length) * 0.6;
    const rng = Math.max(c.high - c.low, 1e-9);
    const buyPart = ((c.close - c.low) / rng) * (c.volume > 0 ? Math.log10(c.volume + 10) : 1);
    const sellPart = ((c.high - c.close) / rng) * (c.volume > 0 ? Math.log10(c.volume + 10) : 1);
    buyForce += buyPart * weight;
    sellForce += sellPart * weight;
  }
  const total = buyForce + sellForce;
  const buyers = total > 0 ? Math.round((buyForce / total) * 100) : 50;
  const sellers = 100 - buyers;
  const delta = buyers - sellers;
  return {
    buyers,
    sellers,
    delta,
    label: delta >= 0 ? `+${delta}% BUY` : `${delta}% SELL`,
    bullish: delta >= 0,
  };
}

export function analyzeMrf(candles: Candle[], opts: MrfAnalyzeOptions = {}): MrfAnalysis {
  const autoMode = opts.autoMode ?? true;
  const useMtg = opts.useMtg ?? true;
  const entryMode: EntryTiming = opts.entryMode ?? 'Running Candle';
  const runMode = entryMode === 'Running Candle';
  const rv = (opts.signalMode ?? 'Normal') === 'Reverse';
  const pure = (opts.emaRule ?? 'Strategy + EMA') === 'Only EMA';
  const gap = Math.max(3, Math.min(15, opts.gap ?? 3));
  const winLen = Math.max(5, Math.min(100, opts.winLen ?? 20));
  const bandDev = opts.bandDev ?? 0.3;
  const tfSec = opts.timeframeSec ?? 60;

  const n = candles.length;
  const pressure = calculateCandlePressure(candles);

  if (n < 15) {
    return {
      selectedIndex: 0,
      selectedDisplayNumber: STRATEGY_DISPLAY_NUMBERS[0],
      selectedName: STRATEGY_NAMES[0],
      autoMode,
      total: 0,
      wins: 0,
      directWins: 0,
      mtgWins: 0,
      losses: 0,
      accuracy: 0,
      rating: 'NO DATA',
      pendingDirection: null,
      pendingSigIndex: -1,
      pendingIsNew: false,
      pendingIsMtg: false,
      confidence: 50,
      history: [],
      topStrategies: [],
      pressure,
      ema9: [],
      ema21: [],
      ema50: [],
      bbUpper: [],
      bbLower: [],
      bbMid: [],
      rsi14: [],
      currentEpoch: candles[n - 1]?.epoch ?? Math.floor(Date.now() / 1000),
    };
  }

  const open = candles.map((c) => c.open);
  const high = candles.map((c) => c.high);
  const low = candles.map((c) => c.low);
  const close = candles.map((c) => c.close);
  const vol = candles.map((c) => (c.volume > 0 ? c.volume : 1));
  const hl2 = candles.map((c) => (c.high + c.low) / 2);
  const hlc3 = candles.map((c) => (c.high + c.low + c.close) / 3);
  const epochs = candles.map((c) => c.epoch);

  // Shared indicators computed once across the candle series
  const atr14 = calcAtr(high, low, close, 14);
  const ema5 = calcEma(close, 5);
  const ema8 = calcEma(close, 8);
  const ema9 = calcEma(close, 9);
  const ema13 = calcEma(close, 13);
  const ema20 = calcEma(close, 20);
  const ema21 = calcEma(close, 21);
  const ema34 = calcEma(close, 34);
  const ema50 = calcEma(close, 50);
  const ema55 = calcEma(close, 55);
  const ema100 = calcEma(close, 100);
  const ema200 = calcEma(close, 200);
  const dema9 = ema9.map((v, i) => 2 * v - calcEma(ema9, 9)[i]);
  const tema20 = (() => {
    const t2 = calcEma(ema20, 20);
    const t3 = calcEma(t2, 20);
    return ema20.map((v, i) => 3 * (v - t2[i]) + t3[i]);
  })();

  const smaPeriods = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 20, 30, 34, 50];
  const smaMap: Record<number, number[]> = {};
  const sdMap: Record<number, number[]> = {};
  for (const p of smaPeriods) {
    smaMap[p] = calcSma(close, p);
    sdMap[p] = calcStdev(close, p, smaMap[p]);
  }
  const wma20 = calcWma(close, 20);
  const vwma20 = calcVwma(close, vol, 20);

  const hmaPeriods = [5, 8, 9, 13, 21, 34, 55, 89, 144];
  const hmaMap: Record<number, number[]> = {};
  for (const p of hmaPeriods) hmaMap[p] = calcHma(close, p);

  const rsiPeriods = [1, 5, 7, 8, 13, 14, 21, 34, 55, 89, 144];
  const rsiMap: Record<number, number[]> = {};
  for (const p of rsiPeriods) rsiMap[p] = calcRsi(close, p);
  const rsi14 = rsiMap[14];

  const stPeriods = [5, 8, 13, 14, 21, 34, 55, 89, 144];
  const stKMap: Record<number, number[]> = {};
  const stDMap: Record<number, number[]> = {};
  for (const p of stPeriods) {
    stKMap[p] = calcStoch(close, high, low, p);
    stDMap[p] = calcSma(stKMap[p], 3);
  }
  const stochRsiK = calcStoch(rsi14, rsi14, rsi14, 14);
  const stochRsiD = calcSma(stochRsiK, 3);

  const macdLine = calcEma(close, 12).map((v, i) => v - calcEma(close, 26)[i]);
  const macdSig = calcEma(macdLine, 9);
  const macdHist = macdLine.map((v, i) => v - macdSig[i]);

  const macdFast = calcEma(close, 8).map((v, i) => v - calcEma(close, 21)[i]);
  const macdFastSig = calcEma(macdFast, 5);
  const macdFastHist = macdFast.map((v, i) => v - macdFastSig[i]);

  const vwap = calcVwap(high, low, close, vol);
  const ao = calcSma(hl2, 5).map((v, i) => v - calcSma(hl2, 34)[i]);
  const cci20 = calcCci(close, 20);
  const cci14 = calcCci(hlc3, 14);
  const wpr14 = calcWpr(close, high, low, 14);
  const obv = calcObv(close, vol);
  const obvSma20 = calcSma(obv, 20);
  const obvEma8 = calcEma(obv, 8);
  const mfi14 = calcMfi(hlc3, vol, 14);
  const volSma20 = calcSma(vol, 20);
  const {diPlus, diMinus, adx} = calcAdx(high, low, close, 14);
  const {line: stLine3, dir: stDir3} = calcSupertrend(high, low, close, 3, 10);
  const {line: stLine2, dir: stDir2} = calcSupertrend(high, low, close, 2, 14);
  const psar = calcPsar(high, low);

  const hi5 = calcHighest(high, 5);
  const lo5 = calcLowest(low, 5);
  const hi8 = calcHighest(high, 8);
  const lo8 = calcLowest(low, 8);
  const hi9 = calcHighest(high, 9);
  const lo9 = calcLowest(low, 9);
  const hi10 = calcHighest(high, 10);
  const lo10 = calcLowest(low, 10);
  const hi20 = calcHighest(high, 20);
  const lo20 = calcLowest(low, 20);
  const hi26 = calcHighest(high, 26);
  const lo26 = calcLowest(low, 26);
  const hi52 = calcHighest(high, 52);
  const lo52 = calcLowest(low, 52);
  const hi55 = calcHighest(high, 55);
  const lo55 = calcLowest(low, 55);
  const hi3 = calcHighest(high, 3);
  const lo3 = calcLowest(low, 3);

  const bbMid = smaMap[20];
  const bbUpper = bbMid.map((m, i) => (Number.isFinite(m) && Number.isFinite(sdMap[20][i]) ? m + 2 * sdMap[20][i] : NaN));
  const bbLower = bbMid.map((m, i) => (Number.isFinite(m) && Number.isFinite(sdMap[20][i]) ? m - 2 * sdMap[20][i] : NaN));
  const bbWidth = bbUpper.map((u, i) => (Number.isFinite(u) && Number.isFinite(bbLower[i]) ? u - bbLower[i] : NaN));
  const bbWidthSma = calcSma(bbWidth, 20);
  const kcAtr = calcEma(calcTr(high, low, close), 20);

  // Per-strategy state arrays (mirroring Pine Script engine)
  const tDir = new Int8Array(STRATEGY_COUNT);
  const tSig = new Int32Array(STRATEGY_COUNT).fill(-999);
  const tCnt = new Int16Array(STRATEGY_COUNT);
  const tPos = new Int16Array(STRATEGY_COUNT);
  const tWin = new Int16Array(STRATEGY_COUNT);
  const tDirectWin = new Int16Array(STRATEGY_COUNT);
  const tMtgWin = new Int16Array(STRATEGY_COUNT);
  const prevB = new Uint8Array(STRATEGY_COUNT);
  const prevS = new Uint8Array(STRATEGY_COUNT);

  const recHist: StrategySignalRecord[][] = Array.from({length: STRATEGY_COUNT}, () => []);
  const sBuy = new Uint8Array(STRATEGY_COUNT);
  const sSell = new Uint8Array(STRATEGY_COUNT);

  // Helper to record signal safely (exclusive)
  const setSig = (idx: number, b: boolean, s: boolean) => {
    if (b && !s) {
      sBuy[idx] = 1;
      sSell[idx] = 0;
    } else if (s && !b) {
      sBuy[idx] = 0;
      sSell[idx] = 1;
    } else {
      sBuy[idx] = 0;
      sSell[idx] = 0;
    }
  };

  // Pre-track pivot highs/lows for SMC / SR / Zones
  let lastSwH = NaN;
  let lastSwL = NaN;
  let msDir = 0;
  let lastBullFvg = -999;
  let lastBearFvg = -999;
  let lastSwpLo = -999;
  let lastSwpHi = -999;
  let vwCd = 0;
  let cycCountA = 0;
  let cycPhaseA = 0;
  let cycGapA = 0;
  let cycLastA = -9999;
  let cycCountR = 0;
  let cycPhaseR = 0;
  let cycGapR = 0;
  let cycLastR = -9999;
  const gPos = new Int16Array(10);
  const gBv = new Float64Array(10);
  const gRv = new Float64Array(10);
  const gBc = new Int16Array(10);
  const gRc = new Int16Array(10);

  // Process all closed bars up to n-2 (last bar n-1 is the running candle for real-time display)
  const lastClosed = n - 2;
  for (let i = 5; i <= lastClosed; i++) {
    sBuy.fill(0);
    sSell.fill(0);

    const c0 = close[i];
    const o0 = open[i];
    const h0 = high[i];
    const l0 = low[i];
    const c1 = close[i - 1];
    const o1 = open[i - 1];
    const h1 = high[i - 1];
    const l1 = low[i - 1];
    const rng = h0 - l0;
    const body = Math.abs(c0 - o0);
    const bodyPct = rng > 0 ? (body / rng) * 100 : 0;
    const upperW = h0 - Math.max(o0, c0);
    const lowerW = Math.min(o0, c0) - l0;
    const gr0 = c0 > o0;
    const gr1 = c1 > o1;
    const gr2 = close[i - 2] > open[i - 2];
    const gr3 = close[i - 3] > open[i - 3];
    const rd0 = c0 < o0;
    const rd1 = c1 < o1;
    const rd2 = close[i - 2] < open[i - 2];
    const rd3 = close[i - 3] < open[i - 3];
    const atr = Number.isFinite(atr14[i]) ? atr14[i] : Math.max(rng, 1e-5);

    // Update pivots (3-bar confirmed pivot)
    if (i >= 6) {
      const pIdx = i - 3;
      if (
        high[pIdx] >= high[pIdx - 1] &&
        high[pIdx] >= high[pIdx - 2] &&
        high[pIdx] >= high[pIdx + 1] &&
        high[pIdx] >= high[pIdx + 2]
      ) {
        lastSwH = high[pIdx];
      }
      if (
        low[pIdx] <= low[pIdx - 1] &&
        low[pIdx] <= low[pIdx - 2] &&
        low[pIdx] <= low[pIdx + 1] &&
        low[pIdx] <= low[pIdx + 2]
      ) {
        lastSwL = low[pIdx];
      }
    }

    // S1-S8: HMA cross
    [5, 8, 13, 21, 34, 55, 89, 144].forEach((p, k) => {
      setSig(k, crossOver(close, hmaMap[p], i), crossUnder(close, hmaMap[p], i));
    });
    // S9-S16: STO-REV
    [5, 8, 13, 21, 34, 55, 89, 144].forEach((p, k) => {
      const K = stKMap[p];
      const D = stDMap[p];
      setSig(8 + k, crossOver(K, D, i) && K[i] < 30, crossUnder(K, D, i) && K[i] > 70);
    });
    // S17-S24: RSI-X
    [5, 8, 13, 21, 34, 55, 89, 144].forEach((p, k) => {
      setSig(16 + k, crossOver(rsiMap[p], 45, i), crossUnder(rsiMap[p], 55, i));
    });
    // S25-S34: PULSE 3..12
    for (let m = 3; m <= 12; m++) {
      const hit = (i + 1) % m === 0;
      setSig(24 + m - 3, hit && gr1, hit && rd1);
    }

    // S35-S38: SMC FULL / STRUCTURE / FVG / STOCH 5
    const eq = (lastSwH + lastSwL) / 2;
    const sPrem = Number.isFinite(eq) && c0 > eq;
    const sDisc = Number.isFinite(eq) && c0 < eq;
    const sBullBrk = Number.isFinite(lastSwH) && c0 > lastSwH && c1 <= lastSwH;
    const sBearBrk = Number.isFinite(lastSwL) && c0 < lastSwL && c1 >= lastSwL;
    if (sBullBrk) msDir = 1;
    if (sBearBrk) msDir = -1;
    if (Number.isFinite(lastSwL) && l0 < lastSwL && c0 > lastSwL) lastSwpLo = i;
    if (Number.isFinite(lastSwH) && h0 > lastSwH && c0 < lastSwH) lastSwpHi = i;
    if (l0 > high[i - 2]) lastBullFvg = i;
    if (h0 < low[i - 2]) lastBearFvg = i;
    const recSwpLo = i - lastSwpLo <= 5;
    const recSwpHi = i - lastSwpHi <= 5;
    const recBullFvg = i - lastBullFvg <= 5;
    const recBearFvg = i - lastBearFvg <= 5;
    const bullTr = ema20[i] > ema50[i];
    const bearTr = ema20[i] < ema50[i];
    setSig(
      34,
      sDisc && recSwpLo && recBullFvg && bullTr && gr0,
      sPrem && recSwpHi && recBearFvg && bearTr && rd0,
    );
    setSig(35, sBullBrk && bullTr && gr0, sBearBrk && bearTr && rd0);
    setSig(36, recBullFvg && sDisc && bullTr && gr0, recBearFvg && sPrem && bearTr && rd0);
    setSig(
      37,
      crossOver(stKMap[5], stDMap[5], i) && stKMap[5][i] < 20 && rsi14[i] > 20 && rsi14[i] < 70,
      crossUnder(stKMap[5], stDMap[5], i) && stKMap[5][i] > 80 && rsi14[i] < 80 && rsi14[i] > 30,
    );

    // S39-S48: VOLGRP 3..12
    for (let k = 0; k < 10; k++) {
      const g = k + 3;
      if (gPos[k] === 0) {
        gBv[k] = 0;
        gRv[k] = 0;
        gBc[k] = 0;
        gRc[k] = 0;
      }
      if (gr0) {
        gBv[k] += vol[i];
        gBc[k]++;
      } else if (rd0) {
        gRv[k] += vol[i];
        gRc[k]++;
      }
      gPos[k] = (gPos[k] + 1) % g;
      const fin = gPos[k] === 0;
      const bull = gBv[k] > gRv[k] || (gBv[k] === gRv[k] && gBc[k] > gRc[k]);
      const bear = gRv[k] > gBv[k] || (gBv[k] === gRv[k] && gRc[k] > gBc[k]);
      setSig(38 + k, fin && bull, fin && bear);
    }

    // S49-S50: DEMA9 / EMA9 touch
    const touchFn = (idx: number, ln: number) => {
      const tv = atr * 0.1;
      const b = (c0 > ln && l0 > ln && Math.abs(c0 - ln) <= tv) || (l0 <= ln && o0 > ln + tv && rd0 && c0 >= ln);
      const s = (c0 < ln && h0 < ln && Math.abs(c0 - ln) <= tv) || (h0 >= ln && o0 < ln - tv && gr0 && c0 <= ln);
      setSig(idx, b, s);
    };
    touchFn(48, dema9[i]);
    touchFn(49, ema9[i]);

    // S51-S52: ZWC / ZWR
    const sideZ = adx[i] < 25;
    setSig(50, sideZ && l0 <= lo10[i - 1] && gr0, sideZ && h0 >= hi10[i - 1] && rd0);
    setSig(51, sideZ && rd1 && gr0 && c0 > c1, sideZ && gr1 && rd0 && c0 < c1);

    // S53-S55: VOL SPIKE / RGR / FLW
    const volSpike = vol[i] >= 1.5 * vol[i - 1] && vol[i] >= (volSma20[i] || 1) && bodyPct >= 40;
    setSig(52, volSpike && gr0, volSpike && rd0);
    setSig(53, rd2 && gr1 && rd0, gr2 && rd1 && gr0);
    const buyV = rng > 0 ? vol[i] * ((c0 - l0) / rng) : 0;
    const sellV = rng > 0 ? vol[i] * ((h0 - c0) / rng) : 0;
    const pSum = vol[i] + vol[i - 1];
    const press = pSum > 0 ? (buyV - sellV) / pSum : 0;
    setSig(54, press >= 0.25 && gr0, press <= -0.25 && rd0);

    // S56-S60: RND / PPR / TRC / CCP / EMT
    const step50 = atr * 0.5 || 0.0005;
    const nearRound = Math.round(c0 / step50) * step50;
    setSig(55, Math.abs(c0 - nearRound) <= atr * 0.08 && gr0, Math.abs(c0 - nearRound) <= atr * 0.08 && rd0);
    setSig(
      56,
      rng > 0 && lowerW >= rng * 0.2 && Math.abs(l0 - l1) <= atr * 0.1,
      rng > 0 && upperW >= rng * 0.2 && Math.abs(h0 - h1) <= atr * 0.1,
    );
    const gb3 = close[i - 3] - open[i - 3];
    const rb3 = open[i - 3] - close[i - 3];
    setSig(57, gr3 && rd2 && rd1 && rd0 && gb3 >= 0.2 * atr && c0 <= close[i - 3] - gb3 * 0.5, rd3 && gr2 && gr1 && gr0 && rb3 >= 0.2 * atr && c0 >= close[i - 3] + rb3 * 0.5);
    setSig(58, gr3 && rd2 && gr1 && rd0, rd3 && gr2 && rd1 && gr0);
    setSig(59, o0 > ema9[i] && l0 <= ema9[i], o0 < ema9[i] && h0 >= ema9[i]);

    // S61-S72: BAND 2..13
    for (let len = 2; len <= 13; len++) {
      const m = smaMap[len][i];
      const sd = sdMap[len][i];
      const mP = smaMap[len][i - 1];
      const sdP = sdMap[len][i - 1];
      const b = c0 < m - bandDev * sd && c1 >= mP - bandDev * sdP;
      const s = c0 > m + bandDev * sd && c1 <= mP + bandDev * sdP;
      setSig(60 + len - 2, b, s);
    }

    // S73-S78: SMA10 X, SMA5 X, VWAP RSI, BB14+EMA, BB9, MARUF BAND
    setSig(72, crossOver(close, smaMap[10], i), crossUnder(close, smaMap[10], i));
    setSig(73, crossOver(close, smaMap[5], i), crossUnder(close, smaMap[5], i));
    const vwCallRaw = c0 > vwap[i] && rsiMap[7][i] > 50 && c0 > ema21[i];
    const vwPutRaw = c0 < vwap[i] && rsiMap[7][i] < 50 && c0 < ema21[i];
    const vwB = vwCd <= 0 && vwCallRaw;
    const vwS = vwCd <= 0 && !vwCallRaw && vwPutRaw;
    vwCd = vwCd <= 0 ? (vwB || vwS ? 5 : 0) : vwCd - 1;
    setSig(74, vwB, vwS);
    const emaUp = crossOver(ema9, ema21, i);
    const emaDn = crossUnder(ema9, ema21, i);
    const bb14U = smaMap[14][i] + 2 * sdMap[14][i];
    const bb14L = smaMap[14][i] - 2 * sdMap[14][i];
    const bb14UP = smaMap[14][i - 1] + 2 * sdMap[14][i - 1];
    const bb14LP = smaMap[14][i - 1] - 2 * sdMap[14][i - 1];
    setSig(75, (c0 < bb14L && c1 >= bb14LP) || emaUp, (c0 > bb14U && c1 <= bb14UP) || emaDn);
    const bb9U = smaMap[9][i] + 1.2 * sdMap[9][i];
    const bb9L = smaMap[9][i] - 1.2 * sdMap[9][i];
    const bb9UP = smaMap[9][i - 1] + 1.2 * sdMap[9][i - 1];
    const bb9LP = smaMap[9][i - 1] - 1.2 * sdMap[9][i - 1];
    setSig(76, c0 < bb9L && c1 >= bb9LP, c0 > bb9U && c1 <= bb9UP);
    const mfU = smaMap[4][i] + 0.4 * sdMap[4][i];
    const mfL = smaMap[4][i] - 0.4 * sdMap[4][i];
    const mfUP = smaMap[4][i - 1] + 0.4 * sdMap[4][i - 1];
    const mfLP = smaMap[4][i - 1] - 0.4 * sdMap[4][i - 1];
    setSig(77, ema21[i] > ema9[i] && c0 < mfL && c1 >= mfLP, ema21[i] < ema9[i] && c0 > mfU && c1 <= mfUP);

    // S79-S90: FOREX, CANDLE PAT, BB20 TOUCH, AO TURN, EXHAUST, VORTEX, EAGLE MA, MKR TURN, SR BREAK, EAGLE COMBO, REVERSAL, AUTO CYCLE
    const fxMacdUp = crossOver(macdLine, macdSig, i);
    const fxMacdDn = crossUnder(macdLine, macdSig, i);
    setSig(78, fxMacdUp || c0 > hi20[i - 1] || emaUp, fxMacdDn || c0 < lo20[i - 1] || emaDn);
    const pinUp = rng > 0 && lowerW >= rng * 0.5 && lowerW >= 2 * body;
    const pinDn = rng > 0 && upperW >= rng * 0.5 && upperW >= 2 * body;
    const engUp = rd1 && gr0 && c0 > o1 && o0 < c1;
    const engDn = gr1 && rd0 && c0 < o1 && o0 > c1;
    setSig(79, engUp || pinUp, engDn || pinDn);
    setSig(80, l0 <= bbLower[i] && c0 > bbLower[i], h0 >= bbUpper[i] && c0 < bbUpper[i]);
    setSig(81, ao[i] > ao[i - 1] && ao[i - 1] < ao[i - 2], ao[i] < ao[i - 1] && ao[i - 1] > ao[i - 2]);
    setSig(
      82,
      rd2 && rd3 && gr0 && bodyPct >= 55 && c0 > h1,
      gr2 && gr3 && rd0 && bodyPct >= 55 && c0 < l1,
    );
    setSig(83, close[i] > ema100[i] && crossOver(rsiMap[1], 50, i), close[i] < ema100[i] && crossUnder(rsiMap[1], 50, i));
    const egDiff = close.map((v, idx) => v - smaMap[34][idx]);
    const egSigArr = calcSma(egDiff, 4);
    const egB = crossOver(egDiff, egSigArr, i);
    const egS = crossUnder(egDiff, egSigArr, i);
    setSig(84, egB, egS);
    const mkK = stDMap[14];
    const mkD = calcSma(mkK, 3);
    const mkB = crossOver(mkK, mkD, i) && mkK[i - 1] < 38;
    const mkS = crossUnder(mkK, mkD, i) && mkK[i - 1] > 62;
    setSig(85, mkB, mkS);
    const srB = crossOver(close, hi8.map((_, k) => (k > 0 ? hi8[k - 1] : NaN)), i) && gr0;
    const srS = crossUnder(close, lo8.map((_, k) => (k > 0 ? lo8[k - 1] : NaN)), i) && rd0;
    setSig(86, srB, srS);
    const tpBull = (c0 > ema55[i] && ema21[i] >= ema55[i]) || c0 > ema200[i];
    setSig(87, tpBull && (egB || mkB || srB) && body >= atr * 0.15, !tpBull && (egS || mkS || srS) && body >= atr * 0.15);

    if (i - cycLastR > cycGapR) {
      const cb = !(gr0 || mkK[i] > 50);
      setSig(88, cb, !cb);
      cycLastR = i;
      cycCountR++;
      if (cycCountR < 3) cycGapR = 2;
      else {
        cycCountR = 0;
        cycGapR = cycPhaseR === 0 ? 5 : 4;
        cycPhaseR = 1 - cycPhaseR;
      }
    }
    if (i - cycLastA > cycGapA) {
      const cb = tpBull && egDiff[i] > 0;
      setSig(89, cb, !cb);
      cycLastA = i;
      cycCountA++;
      if (cycCountA < 3) cycGapA = 2;
      else {
        cycCountA = 0;
        cycGapA = cycPhaseA === 0 ? 5 : 4;
        cycPhaseA = 1 - cycPhaseA;
      }
    }

    // S91-S100: Binary logic & GC/G1 groups
    const gcB = c0 > ema21[i] && c0 > vwap[i];
    const gcS = c0 < ema21[i] && c0 < vwap[i];
    setSig(90, Number.isFinite(lastSwL) && l0 <= lastSwL + atr * 0.15 && c0 > lastSwL && gcB, Number.isFinite(lastSwH) && h0 >= lastSwH - atr * 0.15 && c0 < lastSwH && gcS);
    setSig(91, Number.isFinite(lastSwL) && l0 <= lastSwL + atr * 0.15 && c0 > lastSwL && gr0 && gcB, Number.isFinite(lastSwH) && h0 >= lastSwH - atr * 0.15 && c0 < lastSwH && rd0 && gcS);
    setSig(92, gr1 && gr0 && bodyPct >= 60 && c0 > h1 && gcB, rd1 && rd0 && bodyPct >= 60 && c0 < l1 && gcS);
    setSig(93, ema9[i] > ema21[i] && l0 <= ema9[i] && c0 > ema9[i] && gr0, ema9[i] < ema21[i] && h0 >= ema9[i] && c0 < ema9[i] && rd0);
    setSig(94, lowerW >= 0.4 * Math.max(rng, 1e-9) && gr0 && gcB, upperW >= 0.4 * Math.max(rng, 1e-9) && rd0 && gcS);
    setSig(95, sBullBrk && gcB, sBearBrk && gcS);
    setSig(96, (engUp || pinUp) && gcB, (engDn || pinDn) && gcS);
    setSig(97, (fxMacdUp || engUp || srB) && gcB, (fxMacdDn || engDn || srS) && gcS);
    setSig(98, (fxMacdUp || c0 > hi20[i - 1]) && gcB, (fxMacdDn || c0 < lo20[i - 1]) && gcS);
    setSig(99, (ema9[i] > ema21[i] ? 1 : 0) + (rsi14[i] > 50 ? 1 : 0) + (gr0 ? 1 : 0) >= 3 && gcB, (ema9[i] < ema21[i] ? 1 : 0) + (rsi14[i] < 50 ? 1 : 0) + (rd0 ? 1 : 0) >= 3 && gcS);

    // S101-S131
    setSig(100, emaUp, emaDn);
    setSig(101, stDir3[i] === -1 && stDir3[i - 1] === 1, stDir3[i] === 1 && stDir3[i - 1] === -1);
    setSig(102, c0 > hi20[i - 1], c0 < lo20[i - 1]);
    setSig(103, crossOver(close, vwap, i), crossUnder(close, vwap, i));
    const kcU = ema20[i] + 2 * kcAtr[i];
    const kcD = ema20[i] - 2 * kcAtr[i];
    setSig(104, l0 <= kcD && c0 > kcD, h0 >= kcU && c0 < kcU);
    setSig(105, engUp, engDn);
    setSig(106, pinUp && gr0, pinDn && rd0);
    const insSetup = i >= 3 && high[i - 1] <= high[i - 2] && low[i - 1] >= low[i - 2];
    setSig(107, insSetup && c0 > h1, insSetup && c0 < l1);
    setSig(108, vol[i] > (volSma20[i] || 1) * 1.8 && l0 < l1 && gr0, vol[i] > (volSma20[i] || 1) * 1.8 && h0 > h1 && rd0);
    setSig(109, c0 < close[i - 3] && obv[i] > obv[i - 3] && gr0, c0 > close[i - 3] && obv[i] < obv[i - 3] && rd0);
    setSig(110, rsi14[i] < 30 && rsi14[i] > rsi14[i - 1], rsi14[i] > 70 && rsi14[i] < rsi14[i - 1]);
    setSig(111, crossOver(stKMap[14], stDMap[14], i) && stKMap[14][i] < 30, crossUnder(stKMap[14], stDMap[14], i) && stKMap[14][i] > 70);
    setSig(112, crossOver(cci20, 0, i), crossUnder(cci20, 0, i));
    setSig(113, i >= 10 && c0 - close[i - 10] > 0 && c1 - close[i - 11] <= 0, i >= 10 && c0 - close[i - 10] < 0 && c1 - close[i - 11] >= 0);
    setSig(114, i >= 10 && ((c0 - close[i - 10]) / close[i - 10]) * 100 > 0.1, i >= 10 && ((c0 - close[i - 10]) / close[i - 10]) * 100 < -0.1);
    const sqz = bbWidth[i - 1] < (bbWidthSma[i - 1] || Infinity) * 0.75;
    setSig(115, sqz && c0 > bbUpper[i - 1], sqz && c0 < bbLower[i - 1]);
    setSig(116, atr14[i] > atr14[i - 1] * 1.2 && gr0 && bodyPct > 55, atr14[i] > atr14[i - 1] * 1.2 && rd0 && bodyPct > 55);
    setSig(117, wpr14[i] < -80 && wpr14[i] > wpr14[i - 1], wpr14[i] > -20 && wpr14[i] < wpr14[i - 1]);
    setSig(118, adx[i] > 20 && crossOver(diPlus, diMinus, i), adx[i] > 20 && crossUnder(diPlus, diMinus, i));
    setSig(119, crossOver(ao, 0, i), crossUnder(ao, 0, i));
    setSig(120, Number.isFinite(lastSwL) && l0 <= lastSwL + atr * 0.2 && c0 > lastSwL && gr0, Number.isFinite(lastSwH) && h0 >= lastSwH - atr * 0.2 && c0 < lastSwH && rd0);
    setSig(121, lowerW > body * 1.5 && lowerW > upperW && gr0, upperW > body * 1.5 && upperW > lowerW && rd0);
    setSig(122, crossOver(stKMap[5], stDMap[5], i) && stKMap[5][i] < 30 && rsi14[i] > 30, crossUnder(stKMap[5], stDMap[5], i) && stKMap[5][i] > 70 && rsi14[i] < 70);
    setSig(123, c0 > vwap[i] && c0 > ema21[i] && rsiMap[7][i] > 50 && gr0, c0 < vwap[i] && c0 < ema21[i] && rsiMap[7][i] < 50 && rd0);
    setSig(124, crossOver(close, smaMap[30], i) && gr0, crossUnder(close, smaMap[30], i) && rd0);
    setSig(125, c0 > hi20[i - 1] && gr0, c0 < lo20[i - 1] && rd0);
    setSig(126, ema20[i] > ema50[i] && rsi14[i] > 50 && macdHist[i] > 0, ema20[i] < ema50[i] && rsi14[i] < 50 && macdHist[i] < 0);
    const binB = (ema9[i] > ema21[i] ? 1 : 0) + (rsi14[i] > 50 ? 1 : 0) + (gr0 && bodyPct > 40 ? 1 : 0);
    const binS = (ema9[i] < ema21[i] ? 1 : 0) + (rsi14[i] < 50 ? 1 : 0) + (rd0 && bodyPct > 40 ? 1 : 0);
    setSig(127, binB >= 2 && binS === 0, binS >= 2 && binB === 0);
    setSig(128, crossOver(stKMap[5], stDMap[5], i) && stKMap[5][i] < 20 && rsi14[i] > 20 && rsi14[i] < 70, crossUnder(stKMap[5], stDMap[5], i) && stKMap[5][i] > 80 && rsi14[i] < 80 && rsi14[i] > 30);
    setSig(129, crossOver(close, smaMap[5], i) && rsi14[i] > 20 && rsi14[i] < 70, crossUnder(close, smaMap[5], i) && rsi14[i] < 80 && rsi14[i] > 30);
    setSig(130, crossOver(rsiMap[5], 50, i), crossUnder(rsiMap[5], 50, i));

    // S132-S225: Dynamic X PRO strategies
    const trUp = ema9[i] > ema21[i] && c0 > vwap[i];
    const trDn = ema9[i] < ema21[i] && c0 < vwap[i];
    setSig(131, trUp && sBullBrk, trDn && sBearBrk);
    setSig(132, Number.isFinite(lastSwL) && l0 <= lastSwL + atr * 0.25 && gr0, Number.isFinite(lastSwH) && h0 >= lastSwH - atr * 0.25 && rd0);
    setSig(133, lowerW >= 0.35 * Math.max(rng, 1e-9) && gr0, upperW >= 0.35 * Math.max(rng, 1e-9) && rd0);
    setSig(134, crossOver(close, smaMap[10], i) && trUp, crossUnder(close, smaMap[10], i) && trDn);
    setSig(135, crossOver(close, smaMap[5], i) && trUp, crossUnder(close, smaMap[5], i) && trDn);
    setSig(136, crossOver(stKMap[5], stDMap[5], i) && stKMap[5][i] < 25 && trUp, crossUnder(stKMap[5], stDMap[5], i) && stKMap[5][i] > 75 && trDn);
    setSig(137, crossOver(stKMap[8], stDMap[8], i) && stKMap[8][i] < 25 && trUp, crossUnder(stKMap[8], stDMap[8], i) && stKMap[8][i] > 75 && trDn);
    setSig(138, c0 > vwap[i] && rsiMap[7][i] > 50 && trUp, c0 < vwap[i] && rsiMap[7][i] < 50 && trDn);
    setSig(139, rd1 && rd2 && rd3 && gr0 && trUp, gr1 && gr2 && gr3 && rd0 && trDn);
    setSig(140, l0 <= ema21[i] && c0 > ema21[i] && gr0, h0 >= ema21[i] && c0 < ema21[i] && rd0);
    setSig(141, l0 <= ema34[i] && c0 > ema34[i], h0 >= ema34[i] && c0 < ema34[i]);
    setSig(142, crossOver(close, ema13, i), crossUnder(close, ema13, i));
    setSig(143, crossOver(close, ema21, i), crossUnder(close, ema21, i));
    setSig(144, l0 <= lo5[i - 1] && c0 > lo5[i - 1], h0 >= hi5[i - 1] && c0 < hi5[i - 1]);
    setSig(145, c0 > hi5[i - 1] && gr0, c0 < lo5[i - 1] && rd0);
    setSig(146, Math.abs(c0 - nearRound) <= atr * 0.12 && gr0, Math.abs(c0 - nearRound) <= atr * 0.12 && rd0);
    setSig(147, rd1 && gr0 && c0 > h1 && bullTr, gr1 && rd0 && c0 < l1 && bearTr);
    setSig(148, sBullBrk && msDir === 1, sBearBrk && msDir === -1);
    setSig(149, sBullBrk && gr0, sBearBrk && rd0);
    setSig(150, sBullBrk && ema9[i] > ema21[i], sBearBrk && ema9[i] < ema21[i]);
    setSig(151, sBullBrk && msDir === 1 && gr0, sBearBrk && msDir === -1 && rd0);
    setSig(152, sBullBrk && body > atr * 1.1, sBearBrk && body > atr * 1.1);
    setSig(153, recBullFvg && gr0, recBearFvg && rd0);
    setSig(154, recBearFvg && c0 > ema21[i] && gr0, recBullFvg && c0 < ema21[i] && rd0);
    setSig(155, ema20[i] > ema50[i] && c0 > ema20[i] && rsi14[i] > 50 && macdHist[i] > 0, ema20[i] < ema50[i] && c0 < ema20[i] && rsi14[i] < 50 && macdHist[i] < 0);
    setSig(156, crossOver(stKMap[8], stDMap[8], i) && stKMap[8][i] < 35 && rsi14[i] > 25, crossUnder(stKMap[8], stDMap[8], i) && stKMap[8][i] > 65 && rsi14[i] < 75);
    setSig(157, gr0 && gr1 && gr2 && crossOver(close, smaMap[20], i), rd0 && rd1 && rd2 && crossUnder(close, smaMap[20], i));
    setSig(158, c0 < close[i - 5] && rsi14[i] > rsi14[i - 5] && rsi14[i] < 55, c0 > close[i - 5] && rsi14[i] < rsi14[i - 5] && rsi14[i] > 45);
    setSig(159, crossOver(macdHist, 0, i), crossUnder(macdHist, 0, i));
    setSig(160, crossOver(diPlus, diMinus, i), crossUnder(diPlus, diMinus, i));
    setSig(161, adx[i] > 20 && diPlus[i] > diMinus[i] && adx[i] > adx[i - 1], adx[i] > 20 && diMinus[i] > diPlus[i] && adx[i] > adx[i - 1]);
    setSig(162, ema8[i] > ema13[i] && ema13[i] > ema21[i] && ema21[i] > ema34[i] && c0 > ema8[i], ema8[i] < ema13[i] && ema13[i] < ema21[i] && ema21[i] < ema34[i] && c0 < ema8[i]);
    setSig(163, crossOver(close, smaMap[50], i), crossUnder(close, smaMap[50], i));
    setSig(164, crossOver(close, wma20, i), crossUnder(close, wma20, i));
    setSig(165, crossOver(close, vwma20, i), crossUnder(close, vwma20, i));
    setSig(166, crossOver(close, tema20, i), crossUnder(close, tema20, i));
    setSig(167, c0 > hi55[i - 1], c0 < lo55[i - 1]);
    setSig(168, c0 > kcU && c1 <= ema20[i - 1] + 2 * kcAtr[i - 1], c0 < kcD && c1 >= ema20[i - 1] - 2 * kcAtr[i - 1]);
    setSig(169, sqz && c0 > bbUpper[i], sqz && c0 < bbLower[i]);
    setSig(170, c0 < bbLower[i] && gr0 && rsi14[i] < 38, c0 > bbUpper[i] && rd0 && rsi14[i] > 62);
    setSig(171, atr > (atr14[i - 1] || atr) * 1.15 && gr0 && c0 > c1, atr > (atr14[i - 1] || atr) * 1.15 && rd0 && c0 < c1);
    setSig(172, i >= 7 && c0 > h1 && h1 - l1 <= atr * 0.8, i >= 7 && c0 < l1 && h1 - l1 <= atr * 0.8);
    setSig(173, insSetup && c0 > h1, insSetup && c0 < l1);
    setSig(174, h0 > h1 && l0 < l1 && gr0 && c0 > hl2[i], h0 > h1 && l0 < l1 && rd0 && c0 < hl2[i]);
    setSig(175, gr0 && gr1 && gr2 && c0 > c1 && c1 > close[i - 2], rd0 && rd1 && rd2 && c0 < c1 && c1 < close[i - 2]);
    setSig(176, rd2 && Math.abs(c1 - o1) < Math.abs(close[i - 2] - open[i - 2]) * 0.5 && gr0 && c0 > (open[i - 2] + close[i - 2]) / 2, gr2 && Math.abs(c1 - o1) < Math.abs(close[i - 2] - open[i - 2]) * 0.5 && rd0 && c0 < (open[i - 2] + close[i - 2]) / 2);
    setSig(177, Math.abs(l0 - l1) <= atr * 0.08 && gr0 && rd1, Math.abs(h0 - h1) <= atr * 0.08 && rd0 && gr1);
    setSig(178, c0 > h1 && gr0 && vol[i] > (volSma20[i] || 1) * 1.3, c0 < l1 && rd0 && vol[i] > (volSma20[i] || 1) * 1.3);
    setSig(179, engUp && vol[i] > (volSma20[i] || 1), engDn && vol[i] > (volSma20[i] || 1));
    setSig(180, c0 > ema34[i] && l0 <= vwap[i] && c0 > vwap[i], c0 < ema34[i] && h0 >= vwap[i] && c0 < vwap[i]);
    setSig(181, c0 > ema50[i] && crossOver(close, vwap, i), c0 < ema50[i] && crossUnder(close, vwap, i));
    setSig(182, crossOver(mfi14, 50, i), crossUnder(mfi14, 50, i));
    setSig(183, crossOver(close, smaMap[20], i) && mfi14[i] > 50, crossUnder(close, smaMap[20], i) && mfi14[i] < 50);
    setSig(184, crossOver(obv, obvSma20, i), crossUnder(obv, obvSma20, i));
    setSig(185, crossOver(obv, obvEma8, i) && gr0, crossUnder(obv, obvEma8, i) && rd0);
    setSig(186, vol[i] > (vol[i - 1] || 1) * 1.4 && c0 > h1, vol[i] > (vol[i - 1] || 1) * 1.4 && c0 < l1);
    setSig(187, vol[i] > (volSma20[i] || 1) * 1.5 && c0 > ema20[i] && gr0, vol[i] > (volSma20[i] || 1) * 1.5 && c0 < ema20[i] && rd0);
    setSig(188, c0 < close[i - 5] && mfi14[i] > mfi14[i - 5], c0 > close[i - 5] && mfi14[i] < mfi14[i - 5]);
    setSig(189, crossOver(wpr14, -80, i), crossUnder(wpr14, -20, i));
    setSig(190, crossOver(stochRsiK, stochRsiD, i) && stochRsiK[i] < 25, crossUnder(stochRsiK, stochRsiD, i) && stochRsiK[i] > 75);
    setSig(191, crossOver(cci14, 0, i), crossUnder(cci14, 0, i));
    setSig(192, i >= 9 && c0 > close[i - 9] && c1 <= close[i - 10], i >= 9 && c0 < close[i - 9] && c1 >= close[i - 10]);
    setSig(193, crossOver(macdLine, macdSig, i) && macdLine[i] < 0, crossUnder(macdLine, macdSig, i) && macdLine[i] > 0);
    setSig(194, rsi14[i] > 50 && rsi14[i - 1] <= 50, rsi14[i] < 50 && rsi14[i - 1] >= 50);
    setSig(195, crossOver(stKMap[13], 50, i), crossUnder(stKMap[13], 50, i));
    setSig(196, c0 > psar[i] && c1 <= psar[i - 1], c0 < psar[i] && c1 >= psar[i - 1]);
    const tk = (hi9[i] + lo9[i]) / 2;
    const kj = (hi26[i] + lo26[i]) / 2;
    const tkP = (hi9[i - 1] + lo9[i - 1]) / 2;
    const kjP = (hi26[i - 1] + lo26[i - 1]) / 2;
    setSig(197, tkP <= kjP && tk > kj, tkP >= kjP && tk < kj);
    const spMax = Math.max((tk + kj) / 2, (hi52[i] + lo52[i]) / 2);
    const spMin = Math.min((tk + kj) / 2, (hi52[i] + lo52[i]) / 2);
    setSig(198, c0 > spMax && c1 <= spMax, c0 < spMin && c1 >= spMin);
    setSig(199, Number.isFinite(lastSwH) && c0 > lastSwH && c1 <= lastSwH, Number.isFinite(lastSwL) && c0 < lastSwL && c1 >= lastSwL);
    setSig(200, Number.isFinite(lastSwL) && l0 < lastSwL && c0 > lastSwL, Number.isFinite(lastSwH) && h0 > lastSwH && c0 < lastSwH);
    setSig(201, c0 > hi5[i - 1] && c1 <= hi5[i - 1], c0 < lo5[i - 1] && c1 >= lo5[i - 1]);
    setSig(202, stDir2[i] === -1 && l0 <= stLine2[i] && c0 > stLine2[i], stDir2[i] === 1 && h0 >= stLine2[i] && c0 < stLine2[i]);
    setSig(203, ema9[i] > ema21[i] && l0 <= ema9[i] && c0 > ema9[i] && gr0, ema9[i] < ema21[i] && h0 >= ema9[i] && c0 < ema9[i] && rd0);
    setSig(204, c0 > ema20[i] && l0 <= ema20[i] - atr * 1.5, c0 < ema20[i] && h0 >= ema20[i] + atr * 1.5);
    const cm = (hi20[i - 1] + lo20[i - 1]) / 2;
    setSig(205, c0 > cm && c1 <= cm && c0 > ema20[i], c0 < cm && c1 >= cm && c0 < ema20[i]);
    setSig(206, vwma20[i] > vwma20[i - 1] && c0 > vwma20[i], vwma20[i] < vwma20[i - 1] && c0 < vwma20[i]);
    setSig(207, l0 <= ema13[i] && c0 > ema5[i] && ema5[i] > ema13[i] && ema13[i] > ema34[i], h0 >= ema13[i] && c0 < ema5[i] && ema5[i] < ema13[i] && ema13[i] < ema34[i]);
    setSig(208, crossOver(stKMap[5], stDMap[5], i) && stKMap[5][i] < 65, crossUnder(stKMap[5], stDMap[5], i) && stKMap[5][i] > 35);
    setSig(209, crossOver(cci14, -100, i), crossUnder(cci14, 100, i));
    setSig(210, l0 < bbMid[i] && c0 > bbMid[i] && gr0, h0 > bbMid[i] && c0 < bbMid[i] && rd0);
    setSig(211, crossOver(close, ema20, i), crossUnder(close, ema20, i));
    setSig(212, c0 > hi10[i - 1] && c1 <= hi10[i - 1], c0 < lo10[i - 1] && c1 >= lo10[i - 1]);
    setSig(213, c0 > hi3[i - 1] && gr0, c0 < lo3[i - 1] && rd0);
    setSig(214, gr0 && body > atr * 0.65 && c0 > h1, rd0 && body > atr * 0.65 && c0 < l1);
    setSig(215, l0 <= vwap[i] && c0 > vwap[i] && gr0, h0 >= vwap[i] && c0 < vwap[i] && rd0);
    setSig(216, vol[i] > (volSma20[i] || 1) * 1.4 && gr0 && c0 > c1, vol[i] > (volSma20[i] || 1) * 1.4 && rd0 && c0 < c1);
    setSig(217, crossOver(obv, obvEma8, i), crossUnder(obv, obvEma8, i));
    setSig(218, i >= 3 && c0 > close[i - 3] && c1 <= close[i - 4], i >= 3 && c0 < close[i - 3] && c1 >= close[i - 4]);
    setSig(219, macdFastHist[i] > macdFastHist[i - 1] && macdFastHist[i - 1] <= macdFastHist[i - 2] && macdFastHist[i] > 0, macdFastHist[i] < macdFastHist[i - 1] && macdFastHist[i - 1] >= macdFastHist[i - 2] && macdFastHist[i] < 0);
    setSig(220, adx[i] > 12 && crossOver(diPlus, diMinus, i), adx[i] > 12 && crossOver(diMinus, diPlus, i));
    const hm9 = hmaMap[9];
    setSig(221, hm9[i] > hm9[i - 1] && hm9[i - 1] <= hm9[i - 2] && c0 > hm9[i], hm9[i] < hm9[i - 1] && hm9[i - 1] >= hm9[i - 2] && c0 < hm9[i]);
    setSig(222, crossOver(ema5, ema13, i), crossUnder(ema5, ema13, i));
    setSig(223, c0 > ema21[i] && rsi14[i] > 48 && rsi14[i] > rsi14[i - 1], c0 < ema21[i] && rsi14[i] < 52 && rsi14[i] < rsi14[i - 1]);
    setSig(224, hi5[i - 1] - lo5[i - 1] < atr * 2.5 && c0 > hi5[i - 1], hi5[i - 1] - lo5[i - 1] < atr * 2.5 && c0 < lo5[i - 1]);

    // S226-S245: MRF A-T (exact rules from attached script)
    setSig(225, c0 < smaMap[5][i] - bandDev * sdMap[5][i] && c1 >= smaMap[5][i - 1] - bandDev * sdMap[5][i - 1], c0 > smaMap[5][i] + bandDev * sdMap[5][i] && c1 <= smaMap[5][i - 1] + bandDev * sdMap[5][i - 1]);
    setSig(226, c0 < smaMap[9][i] - bandDev * sdMap[9][i] && c1 >= smaMap[9][i - 1] - bandDev * sdMap[9][i - 1], c0 > smaMap[9][i] + bandDev * sdMap[9][i] && c1 <= smaMap[9][i - 1] + bandDev * sdMap[9][i - 1]);
    setSig(227, c0 < smaMap[13][i] - bandDev * sdMap[13][i] && c1 >= smaMap[13][i - 1] - bandDev * sdMap[13][i - 1], c0 > smaMap[13][i] + bandDev * sdMap[13][i] && c1 <= smaMap[13][i - 1] + bandDev * sdMap[13][i - 1]);
    setSig(228, rng > 0 && lowerW >= rng * 0.2 && Math.abs(l0 - l1) <= atr * 0.1, rng > 0 && upperW >= rng * 0.2 && Math.abs(h0 - h1) <= atr * 0.1);
    setSig(229, gr3 && rd2 && rd1 && rd0 && gb3 >= atr * 0.3 && c0 <= close[i - 3] - gb3 * 0.5, rd3 && gr2 && gr1 && gr0 && rb3 >= atr * 0.3 && c0 >= close[i - 3] + rb3 * 0.5);
    setSig(230, gr3 && rd2 && gr1 && rd0, rd3 && gr2 && rd1 && gr0);
    setSig(231, o0 > ema9[i] && l0 <= ema9[i] + atr * 0.2, o0 < ema9[i] && h0 >= ema9[i] - atr * 0.2);
    const cyc = Math.floor(epochs[i] / tfSec);
    setSig(232, cyc % 3 === 0 && gr0, cyc % 3 === 0 && rd0);
    setSig(233, cyc % 5 === 0 && gr0, cyc % 5 === 0 && rd0);
    setSig(234, cyc % 7 === 0 && gr0, cyc % 7 === 0 && rd0);
    setSig(235, crossOver(close, hmaMap[13], i), crossUnder(close, hmaMap[13], i));
    setSig(236, crossOver(stKMap[13], stDMap[13], i) && stKMap[13][i] < 30, crossUnder(stKMap[13], stDMap[13], i) && stKMap[13][i] > 70);
    setSig(237, crossOver(rsiMap[13], 45, i), crossUnder(rsiMap[13], 55, i));
    setSig(238, l0 <= bbLower[i] && c0 > bbLower[i], h0 >= bbUpper[i] && c0 < bbUpper[i]);
    setSig(239, ao[i] > ao[i - 1] && ao[i - 1] < ao[i - 2] && ao[i - 2] < ao[i - 3], ao[i] < ao[i - 1] && ao[i - 1] > ao[i - 2] && ao[i - 2] > ao[i - 3]);
    setSig(240, rd2 && rd3 && gr0 && bodyPct >= 55 && c0 > h1, gr2 && gr3 && rd0 && bodyPct >= 55 && c0 < l1);
    setSig(241, mkB, mkS);
    setSig(242, srB, srS);
    setSig(243, volSpike && gr0, volSpike && rd0);
    setSig(244, ema21[i] > ema9[i] && c0 < mfL && c1 >= mfLP, ema21[i] < ema9[i] && c0 > mfU && c1 <= mfUP);

    // ===== Engine evaluation (exact MRF UNLIMITED loop) =====
    const emaOkUp = c1 > ema50[i - 1];
    const emaOkDn = c1 < ema50[i - 1];

    for (let s = 0; s < STRATEGY_COUNT; s++) {
      const dr = tDir[s];
      const sb = tSig[s];
      if (dr !== 0) {
        if (i > sb) {
          const good = c0 === o0 || (dr === 1 ? c0 > o0 : c0 < o0);
          const step = !good && i === sb + 1 && useMtg;
          if (!step) {
            const isMtg = i - sb === 2;
            const win = good;
            if (tCnt[s] < winLen) {
              tCnt[s]++;
            } else {
              const evicted = recHist[s].shift();
              if (evicted?.win) {
                tWin[s]--;
                if (evicted.mtg) tMtgWin[s]--;
                else tDirectWin[s]--;
              }
            }
            if (win) {
              tWin[s]++;
              if (isMtg) tMtgWin[s]++;
              else tDirectWin[s]++;
            }
            tPos[s] = (tPos[s] + 1) % winLen;
            recHist[s].push({
              sigIndex: sb,
              endIndex: i,
              sigEpoch: epochs[sb],
              endEpoch: epochs[i],
              direction: dr === 1 ? 'CALL' : 'PUT',
              win,
              mtg: win && isMtg,
              entryOpen: open[Math.min(sb + 1, n - 1)],
              exitClose: c0,
            });
            tDir[s] = 0;
          }
        }
      } else {
        let b = false;
        let sell = false;
        if (runMode) {
          b = Boolean(rv ? sSell[s] : sBuy[s]);
          sell = Boolean(rv ? sBuy[s] : sSell[s]);
        } else {
          const rawB = Boolean(rv ? prevS[s] : prevB[s]);
          const rawS = Boolean(rv ? prevB[s] : prevS[s]);
          b = emaOkUp && (pure || rawB) && i - sb >= gap;
          sell = emaOkDn && (pure || rawS) && i - sb >= gap;
        }
        if (b !== sell) {
          tDir[s] = b ? 1 : -1;
          tSig[s] = i;
        }
      }
    }

    prevB.set(sBuy);
    prevS.set(sSell);
  }

  // Score & rank all 245 strategies
  const autoMin = Math.min(8, winLen);
  const scores = new Float64Array(STRATEGY_COUNT);
  for (let s = 0; s < STRATEGY_COUNT; s++) {
    const cnt = tCnt[s];
    const w = tWin[s];
    scores[s] = cnt > 0 ? (cnt >= autoMin ? 1000 : 0) + (w * 100) / cnt + w * 0.001 : -1;
  }

  let sel = 0;
  if (!autoMode && opts.manualEngine) {
    sel = resolveManualStrategyIndex(opts.manualEngine);
  } else if (autoMode && typeof opts.lockedIndex === 'number' && opts.lockedIndex >= 0 && opts.lockedIndex < STRATEGY_COUNT) {
    sel = opts.lockedIndex;
  } else {
    let bestV = -1;
    for (let s = 0; s < STRATEGY_COUNT; s++) {
      if (scores[s] > bestV) {
        bestV = scores[s];
        sel = s;
      }
    }
  }

  const rankedIndices = Array.from({length: STRATEGY_COUNT}, (_, i) => i)
    .sort((a, b) => scores[b] - scores[a])
    .slice(0, 20);

  const topStrategies: RankedStrategy[] = rankedIndices.map((idx) => {
    const total = tCnt[idx];
    const wins = tWin[idx];
    const pDir = tDir[idx];
    return {
      index: idx,
      displayNumber: STRATEGY_DISPLAY_NUMBERS[idx],
      name: STRATEGY_NAMES[idx],
      total,
      wins,
      losses: total - wins,
      directWins: tDirectWin[idx],
      mtgWins: tMtgWin[idx],
      accuracy: total > 0 ? (wins * 100) / total : 0,
      score: scores[idx],
      pendingDirection: pDir === 1 ? 'CALL' : pDir === -1 ? 'PUT' : null,
      pendingIsMtg: pDir !== 0 && lastClosed - tSig[idx] >= 1,
      isSelected: idx === sel,
    };
  });

  const selTotal = tCnt[sel];
  const selWins = tWin[sel];
  const selAcc = selTotal > 0 ? (selWins * 100) / selTotal : 0;
  const rating: MrfAnalysis['rating'] =
    selTotal === 0 ? 'NO DATA' : selAcc >= 80 ? 'EXCELLENT' : selAcc >= 70 ? 'GOOD' : selAcc >= 60 ? 'AVERAGE' : 'WEAK';

  const pDir = tDir[sel];
  const pSig = tSig[sel];
  const pendingDirection: SignalDirection | null = pDir === 1 ? 'CALL' : pDir === -1 ? 'PUT' : null;
  const pendingIsNew = pDir !== 0 && pSig === lastClosed;
  const pendingIsMtg = pDir !== 0 && pSig < lastClosed;

  // Confidence blends selected strategy accuracy + candle pressure alignment + RSI sanity
  const dirAligned =
    pendingDirection === 'CALL' ? pressure.buyers : pendingDirection === 'PUT' ? pressure.sellers : Math.max(pressure.buyers, pressure.sellers);
  const rawConf = selTotal > 0 ? selAcc * 0.65 + dirAligned * 0.35 : 55;
  const confidence = Math.max(51, Math.min(97, Math.round(rawConf)));

  return {
    selectedIndex: sel,
    selectedDisplayNumber: STRATEGY_DISPLAY_NUMBERS[sel],
    selectedName: STRATEGY_NAMES[sel],
    autoMode,
    total: selTotal,
    wins: selWins,
    directWins: tDirectWin[sel],
    mtgWins: tMtgWin[sel],
    losses: selTotal - selWins,
    accuracy: Number(selAcc.toFixed(1)),
    rating,
    pendingDirection,
    pendingSigIndex: pSig,
    pendingIsNew,
    pendingIsMtg,
    confidence,
    history: recHist[sel],
    topStrategies,
    pressure,
    ema9,
    ema21,
    ema50,
    bbUpper,
    bbLower,
    bbMid,
    rsi14,
    currentEpoch: epochs[n - 1],
  };
}
