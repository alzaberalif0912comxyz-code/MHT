import {formatPrice, formatTzLabel} from '../shared/formatters.ts';
import type {Candle, MrfAnalysis, SignalHistoryItem} from '../shared/types.ts';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export interface RenderScreenshotParams {
  kind: 'signal' | 'result';
  item: SignalHistoryItem;
  candles: Candle[];
  analysis: MrfAnalysis;
  timezoneOffsetHours: number;
  countdownSec?: number;
}

export function renderSignalScreenshotPng(params: RenderScreenshotParams): string {
  const {kind, item, candles, analysis, timezoneOffsetHours, countdownSec = 25} = params;
  const W = 1280;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const isCall = item.direction === 'CALL';
  const dirColor = isCall ? '#10F095' : '#FF3B6B';
  const dirBg = isCall ? 'rgba(16, 240, 149, 0.14)' : 'rgba(255, 59, 107, 0.16)';

  // Outer background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#050912');
  bg.addColorStop(0.55, '#070E1C');
  bg.addColorStop(1, '#050811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient radial glow
  const glow = ctx.createRadialGradient(W * 0.72, H * 0.35, 20, W * 0.72, H * 0.35, 420);
  glow.addColorStop(0, isCall ? 'rgba(16, 240, 149, 0.08)' : 'rgba(255, 59, 107, 0.08)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // ===== Left Column: Signal Card + Candle Pressure =====
  const lx = 22;
  const lw = 352;

  // Top Signal Card
  roundRect(ctx, lx, 22, lw, 388, 18);
  ctx.fillStyle = '#0B1325';
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brand header bar (violet-to-cyan neon bar echoing reference screenshot)
  const hdrGrad = ctx.createLinearGradient(lx + 16, 38, lx + lw - 16, 86);
  hdrGrad.addColorStop(0, '#38BDF8');
  hdrGrad.addColorStop(0.5, '#6366F1');
  hdrGrad.addColorStop(1, '#9333EA');
  roundRect(ctx, lx + 16, 38, lw - 32, 48, 12);
  ctx.fillStyle = hdrGrad;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 20px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MHT PREMIUM BOT', lx + 34, 63);

  const infoBox = (y: number, h: number, draw: () => void) => {
    roundRect(ctx, lx + 16, y, lw - 32, h, 10);
    ctx.fillStyle = '#0F1A32';
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 140, 210, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    draw();
  };

  // Pair & Payout
  infoBox(102, 66, () => {
    ctx.fillStyle = '#7C93B8';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PAIR', lx + 32, 122);
    ctx.fillText('PAYOUT', lx + 210, 122);
    ctx.fillStyle = '#F1F5FF';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(item.pairDisplay.replace(/\s*\(OTC\)/i, ' OTC'), lx + 32, 149);
    ctx.fillStyle = '#10F095';
    ctx.fillText(`${item.payout}%`, lx + 210, 149);
  });

  // Trade Time
  infoBox(180, 64, () => {
    ctx.fillStyle = '#7C93B8';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TRADE TIME', lx + 32, 200);
    ctx.fillStyle = '#22D3EE';
    ctx.font = '700 21px "JetBrains Mono", monospace';
    ctx.fillText(`${item.entryTime} (${formatTzLabel(timezoneOffsetHours)})`, lx + 32, 226);
  });

  // Direction & Conf
  infoBox(256, 66, () => {
    ctx.fillStyle = '#7C93B8';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('DIRECTION', lx + 32, 276);
    ctx.fillText('CONF', lx + 210, 276);
    ctx.fillStyle = dirColor;
    ctx.font = '700 21px "JetBrains Mono", monospace';
    ctx.fillText(item.direction, lx + 32, 303);
    ctx.fillStyle = '#22D3EE';
    ctx.fillText(`${item.confidence}%`, lx + 210, 303);
  });

  // Strategy + Mode
  infoBox(334, 58, () => {
    ctx.fillStyle = '#7C93B8';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('STRATEGY ENGINE', lx + 32, 353);
    ctx.fillStyle = '#A78BFA';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(`#${item.strategyNumber} ${item.strategyName}`, lx + 32, 376);
  });

  // Bottom-Left: Candle Pressure Card
  roundRect(ctx, lx, 428, lw, 270, 18);
  ctx.fillStyle = '#0B1325';
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 15px "Outfit", sans-serif';
  ctx.fillText('CANDLE PRESSURE', lx + 20, 456);

  const p = analysis.pressure;
  ctx.fillStyle = '#7C93B8';
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BUY PRESSURE', lx + 78, 482);
  ctx.fillStyle = p.bullish ? '#10F095' : '#FF3B6B';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText(p.label, lx + 190, 482);

  // Pressure horizontal guidelines
  for (let g = 0; g <= 4; g++) {
    const gy = 508 + g * 32;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(lx + 48, gy);
    ctx.lineTo(lx + lw - 24, gy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#64748B';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${100 - g * 25}%`, lx + 42, gy);
  }
  ctx.textAlign = 'left';

  const barBaseY = 636;
  const maxBarH = 120;
  const buyH = Math.max(14, (p.buyers / 100) * maxBarH);
  const sellH = Math.max(14, (p.sellers / 100) * maxBarH);

  // Buyer neon bar
  const bGrad = ctx.createLinearGradient(0, barBaseY - buyH, 0, barBaseY);
  bGrad.addColorStop(0, '#34F5A8');
  bGrad.addColorStop(1, '#059669');
  roundRect(ctx, lx + 92, barBaseY - buyH, 68, buyH, 10);
  ctx.fillStyle = bGrad;
  ctx.fill();
  ctx.strokeStyle = '#6EE7B7';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Seller neon bar
  const sGrad = ctx.createLinearGradient(0, barBaseY - sellH, 0, barBaseY);
  sGrad.addColorStop(0, '#FF6B8A');
  sGrad.addColorStop(1, '#BE123C');
  roundRect(ctx, lx + 216, barBaseY - sellH, 68, sellH, 10);
  ctx.fillStyle = sGrad;
  ctx.fill();
  ctx.strokeStyle = '#FDA4AF';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#10F095';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(`${p.buyers}%`, lx + 126, 662);
  ctx.fillStyle = '#7C93B8';
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BUYERS', lx + 126, 680);

  ctx.fillStyle = '#FF3B6B';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(`${p.sellers}%`, lx + 250, 662);
  ctx.fillStyle = '#7C93B8';
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SELLERS', lx + 250, 680);

  // ===== Right Main Chart Panel =====
  const cx = 392;
  const cy = 22;
  const cw = W - cx - 22;
  const ch = H - 44;

  roundRect(ctx, cx, cy, cw, ch, 18);
  ctx.fillStyle = '#070E1C';
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top-left Direction / Result Pill on Chart
  const badgeText =
    kind === 'result'
      ? item.status === 'WIN'
        ? 'SURE SHOT WIN'
        : item.status === 'MTG'
          ? 'MTG 1 WIN'
          : 'LOSS'
      : isCall
        ? '▲ CALL'
        : '▼ PUT';
  const badgeCol =
    kind === 'result'
      ? item.status === 'LOSS'
        ? '#FF3B6B'
        : '#10F095'
      : dirColor;
  const badgeBg =
    kind === 'result'
      ? item.status === 'LOSS'
        ? 'rgba(255,59,107,0.18)'
        : 'rgba(16,240,149,0.18)'
      : dirBg;

  roundRect(ctx, cx + 18, cy + 16, kind === 'result' ? 185 : 112, 40, 10);
  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.strokeStyle = badgeCol;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = badgeCol;
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, cx + 18 + (kind === 'result' ? 92.5 : 56), cy + 37);

  // Mode tag right next to pill
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(`${item.timeframeLabel} · ${item.mode === 'MTG_1' ? 'MTG_1' : 'NON-MTG'}`, cx + cw - 24, cy + 37);

  // Chart plot area
  const visible = candles.slice(-40);
  const px0 = cx + 22;
  const py0 = cy + 74;
  const pw = cw - 114;
  const ph = ch - 110;

  if (visible.length >= 2) {
    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of visible) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    const pad = Math.max((maxP - minP) * 0.14, 1e-6);
    minP -= pad;
    maxP += pad;
    const priceToY = (pr: number) => py0 + ((maxP - pr) / (maxP - minP)) * ph;

    // Horizontal grid + price axis
    ctx.textAlign = 'left';
    for (let g = 0; g <= 5; g++) {
      const val = maxP - ((maxP - minP) * g) / 5;
      const gy = py0 + (ph * g) / 5;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.beginPath();
      ctx.moveTo(px0, gy);
      ctx.lineTo(px0 + pw, gy);
      ctx.stroke();
      ctx.fillStyle = '#64748B';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText(formatPrice(val), px0 + pw + 10, gy + 1);
    }

    const stepX = pw / visible.length;
    const bodyW = Math.max(5, Math.min(18, stepX * 0.68));
    const offsetStart = candles.length - visible.length;

    // Dashed linear regression channel
    const xs = visible.map((_, i) => i);
    const ys = visible.map((c) => c.close);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let num = 0;
    let den = 0;
    for (let i = 0; i < xs.length; i++) {
      num += (xs[i] - mx) * (ys[i] - my);
      den += (xs[i] - mx) * (xs[i] - mx);
    }
    const slope = den > 0 ? num / den : 0;
    const intercept = my - slope * mx;
    let maxDev = 0;
    for (let i = 0; i < visible.length; i++) {
      const reg = slope * i + intercept;
      maxDev = Math.max(maxDev, Math.abs(visible[i].high - reg), Math.abs(reg - visible[i].low));
    }
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.4;
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px0 + stepX * 0.5, priceToY(intercept + sign * maxDev * 0.92));
      ctx.lineTo(px0 + (visible.length - 0.5) * stepX, priceToY(slope * (visible.length - 1) + intercept + sign * maxDev * 0.92));
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Last candle win/loss zone shading on result screenshot
    if (kind === 'result') {
      const zx = px0 + (visible.length - 2) * stepX;
      ctx.fillStyle = item.status === 'LOSS' ? 'rgba(255, 59, 107, 0.16)' : 'rgba(16, 240, 149, 0.14)';
      ctx.fillRect(zx, py0, stepX * 2.2, ph);
    }

    // EMAs
    const drawCurve = (arr: number[], color: string, width: number) => {
      if (!arr || arr.length === 0) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < visible.length; i++) {
        const v = arr[offsetStart + i];
        if (!Number.isFinite(v)) continue;
        const x = px0 + i * stepX + stepX / 2;
        const y = priceToY(v);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    };
    drawCurve(analysis.ema50, 'rgba(139, 92, 246, 0.7)', 1.5);
    drawCurve(analysis.ema21, 'rgba(56, 189, 248, 0.75)', 1.5);
    drawCurve(analysis.ema9, 'rgba(34, 211, 238, 0.95)', 1.8);

    // Candlesticks
    for (let i = 0; i < visible.length; i++) {
      const c = visible[i];
      const bull = c.close >= c.open;
      const color = bull ? '#10F095' : '#FF3B6B';
      const xCenter = px0 + i * stepX + stepX / 2;
      const yH = priceToY(c.high);
      const yL = priceToY(c.low);
      const yO = priceToY(c.open);
      const yC = priceToY(c.close);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(xCenter, yH);
      ctx.lineTo(xCenter, yL);
      ctx.stroke();

      const bodyTop = Math.min(yO, yC);
      const bodyH = Math.max(2, Math.abs(yC - yO));
      ctx.fillStyle = color;
      ctx.fillRect(xCenter - bodyW / 2, bodyTop, bodyW, bodyH);
    }

    // Current price dashed line + label + countdown
    const last = visible[visible.length - 1];
    const lastX = px0 + (visible.length - 1) * stepX + stepX / 2;
    const lastY = priceToY(last.close);

    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px0, lastY);
    ctx.lineTo(px0 + pw, lastY);
    ctx.stroke();
    ctx.setLineDash([]);

    roundRect(ctx, px0 + pw + 6, lastY - 12, 82, 24, 6);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(formatPrice(last.close), px0 + pw + 47, lastY + 1);

    const mins = Math.floor(countdownSec / 60);
    const secs = String(countdownSec % 60).padStart(2, '0');
    roundRect(ctx, px0 + pw + 6, lastY + 18, 82, 26, 7);
    ctx.fillStyle = '#071426';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,211,238,0.8)';
    ctx.stroke();
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`⏱ ${mins}:${secs}`, px0 + pw + 47, lastY + 32);

    // Signal arrow box on last candle
    const tagY = isCall ? Math.min(py0 + ph - 38, priceToY(last.low) + 28) : Math.max(py0 + 26, priceToY(last.high) - 34);
    roundRect(ctx, lastX - 28, tagY - 14, 56, 26, 7);
    ctx.fillStyle = dirBg;
    ctx.fill();
    ctx.strokeStyle = dirColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = dirColor;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isCall ? 'CALL' : 'PUT', lastX, tagY);
  }

  return canvas.toDataURL('image/png');
}
