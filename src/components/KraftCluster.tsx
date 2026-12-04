import React, { useEffect, useRef } from 'react';
import type { BtcData, TelemetryData, WeatherData } from '../types';

interface KraftClusterProps {
  telemetry: TelemetryData;
  btc: BtcData;
  weather: WeatherData;
  sweepTrigger: number;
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

const NET_MAX_DOWN = 10; // MB/s (from kraft-cluster.lua)
const GAUGES: GaugeDef[] = [
  { key: 'cpu', label: 'CPU', unit: '%', min: 0, max: 100, redline: 85, major: 20 },
  { key: 'temp', label: 'TEMP', unit: 'C', min: 20, max: 100, redline: 80, major: 20 },
  { key: 'mem', label: 'MEM', unit: '%', min: 0, max: 100, redline: 90, major: 20 },
  {
    key: 'down',
    label: 'REDE',
    unit: 'MB/s',
    min: 0,
    max: NET_MAX_DOWN,
    redline: NET_MAX_DOWN * 0.85,
    major: NET_MAX_DOWN / 5,
    isNet: true,
  },
];

const CFG = {
  gaugeRadius: 58,
  gaugeGap: 12,
  topMargin: 14,
  lcdStripH: 30,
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
  return CFG.startAngle + CFG.sweep * t;
}

export const KraftCluster: React.FC<KraftClusterProps> = ({
  telemetry,
  btc,
  weather,
  sweepTrigger,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ cpu: 0, temp: 35, mem: 0, down: 0 });
  const displayRef = useRef({ cpu: 0, temp: 35, mem: 0, down: 0 });
  const updatesRef = useRef(0);
  const metaRef = useRef({ tempC: weather.tempC, btc: btc.formatted });

  useEffect(() => {
    const avgTemp =
      telemetry.cores.length > 0
        ? telemetry.cores.reduce((sum, c) => sum + c.tempC, 0) / telemetry.cores.length
        : 35;
    targetRef.current = {
      cpu: clamp(telemetry.cpuTotal, 0, 100),
      temp: clamp(avgTemp, 20, 100),
      mem: clamp(telemetry.memPercent, 0, 100),
      down: clamp(telemetry.net.downKbps / 1024, 0, NET_MAX_DOWN),
    };
  }, [telemetry]);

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

    const width = 320;
    const height = 560;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const drawGauge = (cx: number, cy: number, r: number, g: GaugeDef, value: number) => {
      const inner = r * 0.9;

      // Bezel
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

      // Face
      const faceGrad = ctx.createRadialGradient(cx, cy, inner * 0.1, cx, cy, inner);
      faceGrad.addColorStop(0, '#241A0E');
      faceGrad.addColorStop(1, '#1C150C');
      ctx.beginPath();
      ctx.arc(cx, cy, inner, 0, Math.PI * 2);
      ctx.fillStyle = faceGrad;
      ctx.fill();

      // Backlight arc
      const zc = zoneColorFor(value, g);
      const ringR = r * 0.86;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, CFG.startAngle, valueToAngle(value, g));
      ctx.strokeStyle = rgbStr(zc, 0.85);
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Ticks + numbers
      const numMajor = Math.round((g.max - g.min) / g.major);
      for (let i = 0; i <= numMajor; i += 1) {
        const v = g.min + i * g.major;
        const ang = valueToAngle(v, g);
        const x1 = cx + Math.cos(ang) * r * 0.9;
        const y1 = cy + Math.sin(ang) * r * 0.9;
        const x2 = cx + Math.cos(ang) * r * 0.74;
        const y2 = cy + Math.sin(ang) * r * 0.74;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = 'rgba(232, 220, 195, 0.95)';
        ctx.lineWidth = 2;
        ctx.stroke();

        const lx = cx + Math.cos(ang) * r * 0.59;
        const ly = cy + Math.sin(ang) * r * 0.59;
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(232, 220, 195, 0.9)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.round(v)), lx, ly);
      }

      // Label
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#E8DCC3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.label, cx, cy - r * 0.22);

      // Inner LCD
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
        txt = value < 1 ? `${Math.round(value * 1024)}KB` : `${value.toFixed(1)}MB`;
      } else if (g.key === 'temp') {
        txt = `${Math.round(value)}C`;
      } else {
        txt = `${Math.round(value)}${g.unit}`;
      }
      ctx.font = `700 ${Math.round(lh * 0.58)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = rgbStr(
        [zc[0] * 0.6 + 0.4, zc[1] * 0.6 + 0.4, zc[2] * 0.6 + 0.4],
        0.95,
      );
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, cx, ly + lh / 2 + 1);

      // Needle
      const angle = valueToAngle(value, g);
      const len = r * 0.7;
      const tail = r * 0.16;
      const hw = 3;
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

      // Hub
      const hubGrad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r * 0.11);
      hubGrad.addColorStop(0, '#D9A441');
      hubGrad.addColorStop(1, '#59401E');
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = hubGrad;
      ctx.fill();
    };

    const drawStrip = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = 'rgba(20, 15, 8, 0.55)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(140, 123, 93, 0.8)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, w, h);

      const nowStr = new Date().toLocaleTimeString('pt-BR', { hour12: false });
      const tmp = metaRef.current.tempC !== '--' ? `${metaRef.current.tempC}C` : '--C';
      const btcStr = metaRef.current.btc || '$---';
      const txt = `${nowStr}  ${tmp}  ${btcStr}`;
      ctx.font = `700 ${Math.round(h * 0.42)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(217, 154, 43, 0.92)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, x + w / 2, y + h / 2 + 1);
    };

    const tick = () => {
      updatesRef.current += 1;
      if (updatesRef.current < CFG.startupFrames) {
        const half = CFG.startupFrames / 2;
        const t =
          updatesRef.current < half
            ? updatesRef.current / half
            : 1 - (updatesRef.current - half) / half;
        for (const g of GAUGES) {
          displayRef.current[g.key] = g.min + (g.max - g.min) * clamp(t, 0, 1);
        }
      } else {
        for (const g of GAUGES) {
          displayRef.current[g.key] = lerp(
            displayRef.current[g.key],
            targetRef.current[g.key],
            CFG.easeRate,
          );
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#1C150C';
      ctx.fillRect(0, 0, width, height);

      const r = CFG.gaugeRadius;
      const cx = 160;
      let cy = CFG.topMargin + r;
      for (const g of GAUGES) {
        drawGauge(cx, cy, r, g, displayRef.current[g.key]);
        cy += 2 * r + CFG.gaugeGap;
      }
      drawStrip(14, cy + 2, 292, CFG.lcdStripH);
      ctx.restore();
    };

    tick();
    const interval = window.setInterval(tick, 100);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div
      className="rounded-lg overflow-hidden shadow-2xl"
      style={{
        width: '320px',
        backgroundColor: '#1C150C',
        border: '1px solid #3A2E1F',
      }}
    >
      <canvas ref={canvasRef} />
    </div>
  );
};
