import React, { useEffect, useMemo, useRef } from 'react';
import type { BtcData, TelemetryData, WeatherData } from '../types';

interface KraftClusterProps {
  telemetry: TelemetryData;
  btc: BtcData;
  weather: WeatherData;
  sweepTrigger: number;
  netMaxMb: number;
  clusterWidth?: number;
  clusterHeight?: number;
  gaugeRadius?: number;
  gaugeGap?: number;
  lcdStripH?: number;
}

interface GaugeDef {
  key: 'cpu' | 'temp' | 'mem' | 'down';
  label: string;
  unit: string;
  min: number;
  max: number;
  redline: number;
  major: number;
  isNet?: boolean;
}

const ANGLE_CFG = {
  easeRate: 0.22,
  startupFrames: 30,
  startAngle: Math.PI * 0.75,
  sweep: Math.PI * 1.5,
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function rgbStr(rgb: [number, number, number], alpha = 1): string {
  return `rgba(${Math.round(rgb[0] * 255)}, ${Math.round(rgb[1] * 255)}, ${Math.round(rgb[2] * 255)}, ${alpha})`;
}

const ZONE_LOW: [number, number, number] = [0.65, 0.42, 0.17];
const ZONE_MID: [number, number, number] = [0.85, 0.60, 0.17];
const ZONE_HIGH: [number, number, number] = [0.78, 0.36, 0.22];

function zoneColorFor(value: number, g: GaugeDef): [number, number, number] {
  const t = clamp((value - g.min) / (g.max - g.min), 0, 1);
  const rt = clamp((g.redline - g.min) / (g.max - g.min), 0, 1);
  if (t <= rt * 0.55) {
    const lt = t / (rt * 0.55 + 1e-6);
    return [
      lerp(ZONE_LOW[0], ZONE_MID[0], lt),
      lerp(ZONE_LOW[1], ZONE_MID[1], lt),
      lerp(ZONE_LOW[2], ZONE_MID[2], lt),
    ];
  }
  const lt = clamp((t - rt * 0.55) / (1 - rt * 0.55 + 1e-6), 0, 1);
  return [
    lerp(ZONE_MID[0], ZONE_HIGH[0], lt),
    lerp(ZONE_MID[1], ZONE_HIGH[1], lt),
    lerp(ZONE_MID[2], ZONE_HIGH[2], lt),
  ];
}

function valueToAngle(value: number, g: GaugeDef): number {
  const t = clamp((value - g.min) / (g.max - g.min), 0, 1);
  return ANGLE_CFG.startAngle + ANGLE_CFG.sweep * t;
}

export const KraftCluster: React.FC<KraftClusterProps> = ({
  telemetry,
  btc,
  weather,
  sweepTrigger,
  netMaxMb,
  clusterWidth = 320,
  clusterHeight = 560,
  gaugeRadius = 58,
  gaugeGap = 12,
  lcdStripH = 30,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ cpu: 0, temp: 35, mem: 0, down: 0 });
  const displayRef = useRef({ cpu: 0, temp: 35, mem: 0, down: 0 });
  const updatesRef = useRef(0);
  const metaRef = useRef({ tempC: weather.tempC, btc: btc.formatted });
  const dimsRef = useRef({ clusterWidth, clusterHeight, gaugeRadius, gaugeGap, lcdStripH });

  useEffect(() => {
    dimsRef.current = { clusterWidth, clusterHeight, gaugeRadius, gaugeGap, lcdStripH };
  }, [clusterWidth, clusterHeight, gaugeRadius, gaugeGap, lcdStripH]);

  const gauges: GaugeDef[] = useMemo(
    () => [
      { key: 'cpu', label: 'CPU', unit: '%', min: 0, max: 100, redline: 85, major: 20 },
      { key: 'temp', label: 'TEMP', unit: 'C', min: 20, max: 100, redline: 80, major: 20 },
      { key: 'mem', label: 'MEM', unit: '%', min: 0, max: 100, redline: 90, major: 20 },
      {
        key: 'down',
        label: netMaxMb < 1 ? 'REDE KB' : 'REDE MB',
        unit: netMaxMb < 1 ? 'KB' : 'MB',
        min: 0,
        max: netMaxMb < 1 ? Math.round(netMaxMb * 1024) : netMaxMb,
        redline: (netMaxMb < 1 ? Math.round(netMaxMb * 1024) : netMaxMb) * 0.85,
        major: (netMaxMb < 1 ? Math.round(netMaxMb * 1024) : netMaxMb) / 5,
        isNet: true,
      },
    ],
    [netMaxMb],
  );

  const gaugesRef = useRef(gauges);
  useEffect(() => {
    gaugesRef.current = gauges;
  }, [gauges]);

  useEffect(() => {
    const avgTemp =
      telemetry.cores.length > 0
        ? telemetry.cores.reduce((sum, c) => sum + c.tempC, 0) / telemetry.cores.length
        : 35;
    const netVal = netMaxMb < 1 ? telemetry.net.downKbps : telemetry.net.downKbps / 1024;
    const netCap = netMaxMb < 1 ? netMaxMb * 1024 : netMaxMb;
    targetRef.current = {
      cpu: clamp(telemetry.cpuTotal, 0, 100),
      temp: clamp(avgTemp, 20, 100),
      mem: clamp(telemetry.memPercent, 0, 100),
      down: clamp(netVal, 0, netCap),
    };
  }, [telemetry, netMaxMb]);

  useEffect(() => {
    metaRef.current = { tempC: weather.tempC, btc: btc.formatted };
  }, [weather.tempC, btc.formatted]);

  useEffect(() => {
    updatesRef.current = 0;
  }, [sweepTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = clusterWidth * dpr;
    canvas.height = clusterHeight * dpr;
    canvas.style.width = `${clusterWidth}px`;
    canvas.style.height = `${clusterHeight}px`;

    const drawGauge = (cx: number, cy: number, r: number, g: GaugeDef, value: number) => {
      const inner = r * 0.9;
      const scale = r / 58;

      const bezelGrad = ctx.createRadialGradient(
        cx - r * 0.3,
        cy - r * 0.3,
        r * 0.1,
        cx,
        cy,
        r * 1.05,
      );
      bezelGrad.addColorStop(0, '#D99A2B');
      bezelGrad.addColorStop(0.6, '#3A2E1F');
      bezelGrad.addColorStop(1, '#08080A');

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx, cy, inner, 0, Math.PI * 2, true);
      ctx.fillStyle = bezelGrad;
      ctx.fill('evenodd');
      ctx.restore();

      const faceGrad = ctx.createRadialGradient(cx, cy, inner * 0.1, cx, cy, inner);
      faceGrad.addColorStop(0, '#241A0E');
      faceGrad.addColorStop(1, '#1C150C');
      ctx.beginPath();
      ctx.arc(cx, cy, inner, 0, Math.PI * 2);
      ctx.fillStyle = faceGrad;
      ctx.fill();

      const zc = zoneColorFor(value, g);
      const ringR = r * 0.86;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, ANGLE_CFG.startAngle, valueToAngle(value, g));
      ctx.strokeStyle = rgbStr(zc, 0.85);
      ctx.lineWidth = Math.max(1.8, 2.4 * scale);
      ctx.stroke();

      const numMajor = Math.round((g.max - g.min) / g.major);
      const totalMinor = numMajor * 4;
      for (let m = 0; m <= totalMinor; m += 1) {
        if (m % 4 === 0) continue;
        const v = g.min + (m / totalMinor) * (g.max - g.min);
        const ang = valueToAngle(v, g);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r * 0.89, cy + Math.sin(ang) * r * 0.89);
        ctx.lineTo(cx + Math.cos(ang) * r * 0.82, cy + Math.sin(ang) * r * 0.82);
        ctx.strokeStyle = 'rgba(140, 123, 93, 0.65)';
        ctx.lineWidth = Math.max(0.8, 1 * scale);
        ctx.stroke();
      }

      for (let i = 0; i <= numMajor; i += 1) {
        const v = g.min + i * g.major;
        const ang = valueToAngle(v, g);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r * 0.9, cy + Math.sin(ang) * r * 0.9);
        ctx.lineTo(cx + Math.cos(ang) * r * 0.74, cy + Math.sin(ang) * r * 0.74);
        ctx.strokeStyle = 'rgba(232, 220, 195, 0.95)';
        ctx.lineWidth = Math.max(1.5, 2 * scale);
        ctx.stroke();

        const lx = cx + Math.cos(ang) * r * 0.59;
        const ly = cy + Math.sin(ang) * r * 0.59;
        ctx.font = `700 ${Math.max(7, Math.round(8.5 * scale))}px "JetBrains Mono", monospace`;
        ctx.fillStyle = 'rgba(232, 220, 195, 0.9)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tickLabel = Number.isInteger(v) ? String(v) : v.toFixed(1);
        ctx.fillText(tickLabel, lx, ly);
      }

      ctx.font = `700 ${Math.max(8, Math.round(9.5 * scale))}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#E8DCC3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.label, cx, cy - r * 0.22);

      const lw = r * 1.3;
      const lh = r * 0.3;
      const lx = cx - lw / 2;
      const ly = cy + r * 0.28;
      ctx.fillStyle = 'rgba(20, 15, 8, 0.9)';
      ctx.fillRect(lx, ly, lw, lh);
      ctx.strokeStyle = 'rgba(140, 123, 93, 0.8)';
      ctx.lineWidth = 1;
      ctx.strokeRect(lx, ly, lw, lh);

      let txt: string;
      if (g.isNet) {
        if (g.unit === 'KB') {
          txt = `${Math.round(value)}KB`;
        } else {
          txt = value < 1 ? `${Math.round(value * 1024)}KB` : `${value.toFixed(1)}MB`;
        }
      } else if (g.key === 'temp') {
        txt = `${Math.round(value)}C`;
      } else {
        txt = `${Math.round(value)}${g.unit}`;
      }
      ctx.font = `700 ${Math.max(9, Math.round(lh * 0.58))}px "JetBrains Mono", monospace`;
      ctx.fillStyle = rgbStr(
        [zc[0] * 0.6 + 0.4, zc[1] * 0.6 + 0.4, zc[2] * 0.6 + 0.4],
        0.95,
      );
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, cx, ly + lh / 2 + 1);

      const angle = valueToAngle(value, g);
      const len = r * 0.7;
      const tail = r * 0.16;
      const hw = Math.max(2.2, 3 * scale);
      const tipX = cx + Math.cos(angle) * len;
      const tipY = cy + Math.sin(angle) * len;
      const perp = angle + Math.PI / 2;
      const bx = Math.cos(perp) * hw;
      const by = Math.sin(perp) * hw;
      const tx = cx - Math.cos(angle) * tail;
      const ty = cy - Math.sin(angle) * tail;

      const needleGrad = ctx.createLinearGradient(tx, ty, tipX, tipY);
      needleGrad.addColorStop(0, '#D99A2B');
      needleGrad.addColorStop(1, '#D9A441');
      ctx.beginPath();
      ctx.moveTo(tx + bx, ty + by);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(tx - bx, ty - by);
      ctx.closePath();
      ctx.fillStyle = needleGrad;
      ctx.fill();

      const hubGrad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r * 0.11);
      hubGrad.addColorStop(0, '#D9A441');
      hubGrad.addColorStop(1, '#59401E');
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = hubGrad;
      ctx.fill();
    };

    const drawStrip = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = 'rgba(20, 15, 8, 0.72)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(140, 123, 93, 0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, w, h);

      const now = new Date();
      const nowStr = now.toLocaleTimeString('pt-BR', { hour12: false });
      const dateStr = now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const tmp = metaRef.current.tempC !== '--' ? `${metaRef.current.tempC}°C` : '--°C';
      const btcStr = metaRef.current.btc || '$---';

      ctx.font = `700 ${Math.max(13, Math.round(h * 0.30))}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#E8DCC3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${nowStr} · ${dateStr} · ${tmp}`, x + w / 2, y + h * 0.28);

      ctx.font = `800 ${Math.max(16, Math.round(h * 0.40))}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#D99A2B';
      ctx.fillText(`BTC ${btcStr}`, x + w / 2, y + h * 0.72);
    };

    const tick = () => {
      const { clusterWidth: cw, clusterHeight: ch, gaugeRadius: r, gaugeGap: gap, lcdStripH: stripH } =
        dimsRef.current;
      const currentGauges = gaugesRef.current;
      updatesRef.current += 1;
      if (updatesRef.current < ANGLE_CFG.startupFrames) {
        const half = ANGLE_CFG.startupFrames / 2;
        const t =
          updatesRef.current < half
            ? updatesRef.current / half
            : 1 - (updatesRef.current - half) / half;
        for (const g of currentGauges) {
          displayRef.current[g.key] = g.min + (g.max - g.min) * clamp(t, 0, 1);
        }
      } else {
        for (const g of currentGauges) {
          displayRef.current[g.key] = lerp(
            displayRef.current[g.key],
            targetRef.current[g.key],
            ANGLE_CFG.easeRate,
          );
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#1C150C';
      ctx.fillRect(0, 0, cw, ch);

      const cx = cw / 2;
      const topMargin = Math.max(10, Math.round(r * 0.22));
      let cy = topMargin + r;
      for (const g of currentGauges) {
        drawGauge(cx, cy, r, g, displayRef.current[g.key]);
        cy += 2 * r + gap;
      }
      drawStrip(14, cy + 2 - gap + 6, cw - 28, stripH);
      ctx.restore();
    };

    tick();
    const interval = window.setInterval(tick, 100);
    return () => window.clearInterval(interval);
  }, [clusterWidth, clusterHeight, gaugeRadius, gaugeGap, lcdStripH]);

  return (
    <div
      className="rounded-lg overflow-hidden shadow-2xl max-w-full"
      style={{
        width: `${clusterWidth}px`,
        backgroundColor: '#1C150C',
        border: '1px solid #3A2E1F',
      }}
    >
      <canvas ref={canvasRef} />
    </div>
  );
};
