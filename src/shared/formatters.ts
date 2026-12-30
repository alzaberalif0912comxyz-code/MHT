import type {HistoryStats, SignalDirection, SignalHistoryItem, SignalMode, SignalOutcome} from './types.ts';

export function formatPairSlash(symbol: string): string {
  const clean = symbol.replace(/_otc$/i, '');
  if (clean.length === 6 && /^[A-Z]{6}$/i.test(clean)) {
    return `${clean.slice(0, 3).toUpperCase()}/${clean.slice(3).toUpperCase()}`;
  }
  return symbol;
}

export function formatPairCompact(symbol: string): string {
  return symbol.replace('/', '').replace(/_otc$/i, (m) => m.toLowerCase());
}

export function formatTimeframeLabel(seconds: number): string {
  if (seconds < 60) return `${seconds}S`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}M`;
  return `${Math.round(seconds / 3600)}H`;
}

export function formatEpochInTz(epochSec: number, tzOffsetHours = 6): string {
  const d = new Date((epochSec + tzOffsetHours * 3600) * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDateInTz(dateIsoOrMs: string | number, tzOffsetHours = 6): string {
  const ms = typeof dateIsoOrMs === 'number' ? dateIsoOrMs : Date.parse(dateIsoOrMs);
  const d = new Date(ms + tzOffsetHours * 3600 * 1000);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

export function formatTzLabel(tzOffsetHours = 6): string {
  return `UTC${tzOffsetHours >= 0 ? '+' : ''}${tzOffsetHours}`;
}

export interface TelegramTemplateConfig {
  botHeader: string;
  telegramHandle: string;
  timezoneOffsetHours: number;
}

export function formatTelegramSignalMessage(
  item: Pick<SignalHistoryItem, 'pair' | 'pairDisplay' | 'timeframeLabel' | 'entryTime' | 'direction' | 'mode'>,
  cfg: TelegramTemplateConfig,
): string {
  const header = cfg.botHeader.trim() || '👑 TXL_KING_BOT 👑';
  const modeTag = item.mode === 'MTG_1' ? 'MTG_1' : 'NON-MTG';
  const assetDisplay = item.pair.includes('_otc')
    ? item.pairDisplay.replace(/\s*\(OTC\)/i, '_OTC')
    : formatPairSlash(item.pair);
  const dirText = item.direction === 'CALL' ? '🟢CALL (BUY)' : '🔴PUT (SELL)';
  const tz = formatTzLabel(cfg.timezoneOffsetHours);

  return [
    header,
    '╭━━━━━━━━━━━━━━━━━━━╮',
    `🌐 ASSET: ${assetDisplay}`,
    `📊 TIME: ${item.timeframeLabel} (${modeTag})`,
    `⏰ ENTRY TIME: ${item.entryTime} (${tz})`,
    `🎯 Direction: ${dirText}`,
    '╰━━━━━━━━━━━━━━━━━━━╯',
    '‼️Money & Risk Management ‼️',
  ].join('\n');
}

export function formatTelegramResultMessage(
  item: Pick<SignalHistoryItem, 'pair' | 'entryTime' | 'direction' | 'status'>,
  cfg: TelegramTemplateConfig,
): string {
  const baseHeader = (cfg.botHeader.trim() || '👑 TXL_KING_BOT 👑')
    .replace(/\s*👑$/, '')
    .trim();
  const resultHeader = baseHeader.toUpperCase().includes('RESULT')
    ? `${baseHeader} 👑`
    : `${baseHeader} RESULT 👑`;
  const handle = cfg.telegramHandle.trim() || '@T_X_L_Trading';
  const pairCompact = item.pair.replace('/', '');
  const dirText = item.direction === 'CALL' ? 'UP (CALL)' : 'DOWN (PUT)';

  let outcomeLine = '✅✅✅ SURE SHOT ✅✅✅';
  if (item.status === 'MTG') outcomeLine = '✅✅✅ MTG SURE SHOT ✅✅✅';
  else if (item.status === 'LOSS') outcomeLine = '✖️✖️✖️ LOSS ✖️✖️✖️';
  else if (item.status === 'WAIT') outcomeLine = '⏳ PENDING RESULT ⏳';

  return [
    resultHeader,
    '━━━━━━━━━━━━━━━━',
    `🌐 Pair: ${pairCompact} || ⏰ ${item.entryTime}`,
    `🎯 Direction: ${dirText}`,
    outcomeLine,
    '━━━━━━━━━━━━━━━━',
    `📞 Telegram: ${handle}`,
  ].join('\n');
}

export function computeHistoryStats(items: SignalHistoryItem[]): HistoryStats {
  let directWins = 0;
  let mtgWins = 0;
  let totalLosses = 0;
  let pending = 0;

  for (const it of items) {
    if (it.status === 'WIN') directWins++;
    else if (it.status === 'MTG') mtgWins++;
    else if (it.status === 'LOSS') totalLosses++;
    else pending++;
  }

  const totalWins = directWins + mtgWins;
  const completed = totalWins + totalLosses;
  const directAccuracy = completed > 0 ? Number(((directWins / completed) * 100).toFixed(1)) : 0;
  const totalAccuracy = completed > 0 ? Number(((totalWins / completed) * 100).toFixed(1)) : 0;

  return {
    total: items.length,
    completed,
    totalWins,
    directWins,
    mtgWins,
    totalLosses,
    pending,
    directAccuracy,
    totalAccuracy,
  };
}

export function formatTelegramParticularMessage(
  items: SignalHistoryItem[],
  cfg: TelegramTemplateConfig,
): string {
  const completed = items
    .filter((it) => it.status !== 'WAIT')
    .slice()
    .sort((a, b) => a.entryEpoch - b.entryEpoch);

  const stats = computeHistoryStats(completed);
  const dateStr = formatDateInTz(Date.now(), cfg.timezoneOffsetHours);
  const handle = cfg.telegramHandle.trim() || '@T_X_L_Trading';
  const cleanTitle = (cfg.botHeader.trim() || '👑 MHT PREMIUM BOT 👑')
    .replace(/👑/g, '')
    .replace(/💸/g, '')
    .trim();

  const maxPairLen = Math.max(10, ...completed.map((it) => it.pair.length));
  const lines = completed.map((it) => {
    const pairPad = it.pair.padEnd(maxPairLen, ' ');
    const dirTxt = it.direction === 'CALL' ? 'BUY' : 'PUT';
    let mark = '✅';
    if (it.status === 'MTG') mark = '✅¹';
    else if (it.status === 'LOSS') mark = it.gapFlag ? `✖️ ${it.gapFlag} 🚫` : '✖️';
    return `${pairPad} ${it.entryTime} ${dirTxt}  ${mark}`;
  });

  if (lines.length === 0) {
    lines.push('No completed signals yet.');
  }

  return [
    `👑 ${cleanTitle} RESULT 👑`,
    `🗓 - ${dateStr}`,
    '━━━━━━━━━━━━━━━━━━━━',
    ...lines,
    '━━━━━━━━━━━━━━━━━━━━',
    `✅ Total Win: ${stats.totalWins} (Direct: ${stats.directWins} | MTG 1: ${stats.mtgWins})`,
    `✖️ Total Loss: ${stats.totalLosses}`,
    `🎯 Accuracy: ${stats.totalAccuracy.toFixed(1)}%`,
    `📞 Telegram: ${handle}`,
  ].join('\n');
}

export function formatDirectionLabel(dir: SignalDirection): string {
  return dir === 'CALL' ? 'CALL' : 'PUT';
}

export function formatOutcomeLabel(status: SignalOutcome): string {
  if (status === 'WIN') return 'WIN';
  if (status === 'MTG') return 'MTG 1';
  if (status === 'LOSS') return 'LOSS';
  return 'WAIT';
}

export function formatPrice(price: number): string {
  if (!Number.isFinite(price)) return '—';
  if (price >= 1000) return price.toFixed(2);
  if (price >= 10) return price.toFixed(3);
  if (price >= 1) return price.toFixed(5);
  return price.toFixed(6);
}
