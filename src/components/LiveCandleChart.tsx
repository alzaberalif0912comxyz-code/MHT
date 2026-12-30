import React, {useEffect, useRef, useState} from 'react';
import {formatEpochInTz, formatPrice} from '../shared/formatters.ts';
import type {Candle, MrfAnalysis} from '../shared/types.ts';

interface LiveCandleChartProps {
  candles: Candle[];
  analysis: MrfAnalysis | null;
  pairDisplay: string;
  timeframeSec: number;
  timezoneOffsetHours: number;
  showEma: boolean;
  showBands: boolean;
  showZones: boolean;
  showChannel: boolean;
}

export const LiveCandleChart: React.FC<LiveCandleChartProps> = ({
  candles,
  analysis,
  pairDisplay,
  timeframeSec,
  timezoneOffsetHours,
  showEma,
  showBands,
  showZones,
  showChannel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number>(0);

  useEffect(() => {
    const tick = () => {
      const nowSec = Math.floor(Date.now() / 1000);
      const rem = timeframeSec - (nowSec % timeframeSec);
      setCountdown(rem === timeframeSec ? timeframeSec : rem);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timeframeSec]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(380, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep chart backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#070E1D');
      bg.addColorStop(1, '#050912');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      if (candles.length < 2) {
        ctx.fillStyle = '#64748B';
        ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Loading live candles...', width / 2, height / 2);
        return;
      }

      const visibleCount = Math.min(candles.length, width < 640 ? 36 : 62);
      const startIdx = candles.length - visibleCount;
      const visible = candles.slice(startIdx);

      const padLeft = 16;
      const padRight = 92;
      const padTop = 52;
      const padBottom = 38;
      const plotW = width - padLeft - padRight;
      const plotH = height - padTop - padBottom;

      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of visible) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      if (showBands && analysis) {
        for (let i = 0; i < visible.length; i++) {
          const u = analysis.bbUpper[startIdx + i];
          const l = analysis.bbLower[startIdx + i];
          if (Number.isFinite(u) && u > maxP) maxP = u;
          if (Number.isFinite(l) && l < minP) minP = l;
        }
      }
      const rangePad = Math.max((maxP - minP) * 0.14, 1e-6);
      minP -= rangePad;
      maxP += rangePad;

      const priceToY = (p: number) => padTop + ((maxP - p) / (maxP - minP)) * plotH;
      const stepX = plotW / visible.length;
      const bodyW = Math.max(4, Math.min(16, stepX * 0.66));

      // Horizontal grid + price axis
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let g = 0; g <= 6; g++) {
        const val = maxP - ((maxP - minP) * g) / 6;
        const gy = padTop + (plotH * g) / 6;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, gy);
        ctx.lineTo(padLeft + plotW, gy);
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.fillText(formatPrice(val), padLeft + plotW + 10, gy);
      }

      // Vertical time grid
      const timeStep = Math.max(5, Math.floor(visible.length / 8));
      ctx.textAlign = 'center';
      for (let i = 0; i < visible.length; i += timeStep) {
        const x = padLeft + i * stepX + stepX / 2;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();
        ctx.fillStyle = '#64748B';
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillText(formatEpochInTz(visible[i].epoch, timezoneOffsetHours), x, padTop + plotH + 18);
      }

      // MRF Win/Loss translucent zones
      if (showZones && analysis) {
        for (const rec of analysis.history) {
          const endVis = rec.endIndex - startIdx;
          if (endVis < -1 || endVis >= visible.length) continue;
          const x = padLeft + Math.max(0, endVis - 0.5) * stepX;
          ctx.fillStyle = rec.win ? 'rgba(16, 240, 149, 0.09)' : 'rgba(255, 59, 107, 0.11)';
          ctx.fillRect(x, padTop, stepX * 1.4, plotH);
        }
      }

      // Linear Regression dashed channel
      if (showChannel && visible.length >= 10) {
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
        ctx.setLineDash([7, 7]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1.25;
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(padLeft + stepX * 0.5, priceToY(intercept + sign * maxDev * 0.9));
          ctx.lineTo(
            padLeft + (visible.length - 0.5) * stepX,
            priceToY(slope * (visible.length - 1) + intercept + sign * maxDev * 0.9),
          );
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // Indicator line helper
      const drawLine = (arr: number[], color: string, lw: number, dashed = false) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.setLineDash(dashed ? [4, 4] : []);
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < visible.length; i++) {
          const v = arr[startIdx + i];
          if (!Number.isFinite(v)) continue;
          const x = padLeft + i * stepX + stepX / 2;
          const y = priceToY(v);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };

      if (showBands && analysis) {
        drawLine(analysis.bbUpper, 'rgba(139, 92, 246, 0.45)', 1, true);
        drawLine(analysis.bbLower, 'rgba(139, 92, 246, 0.45)', 1, true);
      }

      if (showEma && analysis) {
        drawLine(analysis.ema50, 'rgba(139, 92, 246, 0.72)', 1.5);
        drawLine(analysis.ema21, 'rgba(56, 189, 248, 0.8)', 1.5);
        drawLine(analysis.ema9, '#22D3EE', 1.8);
      }

      // Candlesticks
      for (let i = 0; i < visible.length; i++) {
        const c = visible[i];
        const bull = c.close >= c.open;
        const color = bull ? '#10F095' : '#FF3B6B';
        const x = padLeft + i * stepX + stepX / 2;
        const yH = priceToY(c.high);
        const yL = priceToY(c.low);
        const yO = priceToY(c.open);
        const yC = priceToY(c.close);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, yH);
        ctx.lineTo(x, yL);
        ctx.stroke();

        const bTop = Math.min(yO, yC);
        const bH = Math.max(2, Math.abs(yC - yO));
        ctx.fillStyle = color;
        ctx.fillRect(x - bodyW / 2, bTop, bodyW, bH);
      }

      // Historical MRF signal markers (BUY / SELL + ✔ / ✖)
      if (analysis) {
        ctx.textAlign = 'center';
        for (const rec of analysis.history) {
          const sVis = rec.sigIndex - startIdx;
          const eVis = rec.endIndex - startIdx;
          if (sVis >= 0 && sVis < visible.length) {
            const c = visible[sVis];
            const x = padLeft + sVis * stepX + stepX / 2;
            const isCall = rec.direction === 'CALL';
            const y = isCall ? priceToY(c.low) + 14 : priceToY(c.high) - 14;
            ctx.fillStyle = isCall ? '#10F095' : '#FF3B6B';
            ctx.font = '700 9px "JetBrains Mono", monospace';
            ctx.fillText(isCall ? '▲B' : '▼S', x, y);
          }
          if (eVis >= 0 && eVis < visible.length) {
            const c = visible[eVis];
            const x = padLeft + eVis * stepX + stepX / 2;
            const isCall = rec.direction === 'CALL';
            const y = isCall ? priceToY(c.high) - 13 : priceToY(c.low) + 13;
            ctx.fillStyle = rec.win ? '#10F095' : '#FF3B6B';
            ctx.font = '700 12px sans-serif';
            ctx.fillText(rec.win ? (rec.mtg ? '✔¹' : '✔') : '✖', x, y);
          }
        }

        // Pending live signal marker on the latest candle
        if (analysis.pendingDirection) {
          const lastI = visible.length - 1;
          const c = visible[lastI];
          const x = padLeft + lastI * stepX + stepX / 2;
          const isCall = analysis.pendingDirection === 'CALL';
          const col = isCall ? '#10F095' : '#FF3B6B';
          const tagY = isCall ? Math.min(padTop + plotH - 22, priceToY(c.low) + 28) : Math.max(padTop + 18, priceToY(c.high) - 28);

          ctx.fillStyle = isCall ? 'rgba(16, 240, 149, 0.2)' : 'rgba(255, 59, 107, 0.22)';
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(x - 24, tagY - 11, 48, 22, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillText(isCall ? 'CALL' : 'PUT', x, tagY + 0.5);
        }
      }

      // Live price line + right axis badge + countdown
      const last = visible[visible.length - 1];
      const lastY = priceToY(last.close);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padLeft, lastY);
      ctx.lineTo(padLeft + plotW, lastY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#0C172C';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(padLeft + plotW + 6, lastY - 11, 78, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22D3EE';
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(formatPrice(last.close), padLeft + plotW + 45, lastY + 0.5);

      const mins = Math.floor(countdown / 60);
      const secs = String(countdown % 60).padStart(2, '0');
      ctx.fillStyle = '#071426';
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.7)';
      ctx.beginPath();
      ctx.roundRect(padLeft + plotW + 6, lastY + 15, 78, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(`${mins}:${secs}`, padLeft + plotW + 45, lastY + 26.5);

      // Hover crosshair + OHLC strip
      if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < visible.length) {
        const hc = visible[hoverIdx];
        const hx = padLeft + hoverIdx * stepX + stepX / 2;
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hx, padTop);
        ctx.lineTo(hx, padTop + plotH);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '500 11px "JetBrains Mono", monospace';
        const info = `${formatEpochInTz(hc.epoch, timezoneOffsetHours)}  O ${formatPrice(hc.open)}  H ${formatPrice(hc.high)}  L ${formatPrice(hc.low)}  C ${formatPrice(hc.close)}  V ${hc.volume}`;
        ctx.fillText(info, padLeft + 4, 24);
      } else {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#94A3B8';
        ctx.font = '600 12px "Outfit", sans-serif';
        ctx.fillText(`${pairDisplay}`, padLeft + 4, 24);
      }
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [candles, analysis, pairDisplay, countdown, hoverIdx, timezoneOffsetHours, showEma, showBands, showZones, showChannel]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const padLeft = 16;
    const padRight = 92;
    const plotW = rect.width - padLeft - padRight;
    const visibleCount = Math.min(candles.length, rect.width < 640 ? 36 : 62);
    if (x < padLeft || x > padLeft + plotW || visibleCount < 1) {
      setHoverIdx(null);
      return;
    }
    const idx = Math.floor(((x - padLeft) / plotW) * visibleCount);
    setHoverIdx(Math.max(0, Math.min(visibleCount - 1, idx)));
  };

  return (
    <div ref={containerRef} className="relative h-full min-h-[420px] w-full overflow-hidden rounded-xl border border-[#1B2847] bg-[#070E1D]">
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        className="block h-full w-full cursor-crosshair"
      />
    </div>
  );
};
