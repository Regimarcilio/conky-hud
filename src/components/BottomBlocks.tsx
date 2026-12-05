import React from 'react';
import type { BtcData, TelemetryData, WeatherData } from '../types';
import { Sparkline } from './Sparkline';

interface BottomBlocksProps {
  telemetry: TelemetryData;
  btc: BtcData;
  weather: WeatherData;
  downHistory: number[];
  upHistory: number[];
  now: Date;
  screenW: number;
  screenH: number;
  fontScale?: number;
}

const MiniGauge: React.FC<{ percent: number; color: string }> = ({ percent, color }) => {
  const r = 16;
  const cx = 22;
  const cy = 22;
  const start = Math.PI * 0.8;
  const sweep = Math.PI * 1.4;
  const end = start + sweep * Math.min(1, Math.max(0, percent / 100));

  const arcPath = (a0: number, a1: number) => {
    const x0 = cx + Math.cos(a0) * r;
    const y0 = cy + Math.sin(a0) * r;
    const x1 = cx + Math.cos(a1) * r;
    const y1 = cy + Math.sin(a1) * r;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };

  return (
    <svg width="44" height="32" viewBox="0 0 44 32" className="shrink-0">
      <path d={arcPath(start, start + sweep)} fill="none" stroke="#3A2E1F" strokeWidth="4" />
      <path d={arcPath(start, end)} fill="none" stroke={color} strokeWidth="4" />
    </svg>
  );
};

export const BottomBlocks: React.FC<BottomBlocksProps> = ({
  telemetry,
  btc,
  weather,
  downHistory,
  upHistory,
  now,
  screenW,
  screenH,
  fontScale = 1,
}) => {
  const wallClock = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const blockClass =
    'bg-[#1C150C] border border-[#3A2E1F] rounded-lg px-3.5 py-2.5 leading-[1.5] text-[#E8DCC3] shadow-2xl';

  return (
    <div
      className="w-full rounded-xl border border-[#333] relative overflow-hidden flex flex-col justify-between p-4"
      style={{
        minHeight: `${Math.min(680, Math.max(380, Math.round(screenH * 0.56)))}px`,
        fontSize: `${(11.5 * fontScale).toFixed(2)}px`,
        background: 'linear-gradient(160deg, #23272e 0%, #191c22 45%, #2b2620 100%)',
        fontFamily: "'Courier Prime', 'Courier New', monospace",
      }}
    >
      <div className="text-center text-white/30 text-xs tracking-widest mt-2">
        — área livre para janelas e trabalho ({screenW}×{screenH} · dock inferior adaptativo) —
      </div>

      <div className="text-center my-5 select-none">
        <div className="text-white/50 text-[72px] sm:text-[92px] font-extralight leading-none tracking-[6px]">
          {wallClock}
        </div>
        <div className="text-white/65 text-lg sm:text-xl font-medium tracking-[3px] uppercase mt-2.5">
          {now.toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
          })}
        </div>
      </div>

      {/* 4 Bottom Blocks (bloco1..bloco4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Bloco 1: SISTEMA · CPU */}
        <div className={blockClass}>
          <h3 className="text-[#D99A2B] text-[10.5px] font-bold tracking-[2px] border-b border-dashed border-[#3A2E1F] pb-1 mb-1.5">
            [ SISTEMA · CPU ]
          </h3>
          <div className="flex justify-between text-[11px]">
            <span>
              <span className="text-[#8C7B5D]">kernel</span> {telemetry.kernel}
            </span>
            <span>
              <span className="text-[#8C7B5D]">up</span> {telemetry.uptimeShort}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <MiniGauge percent={telemetry.cpuTotal} color="#D99A2B" />
            <div>
              <span className="text-[14px] font-bold">{telemetry.cpuTotal}%</span>{' '}
              <span className="text-[#8C7B5D]">
                {telemetry.cpuFreqGhz}GHz · load{' '}
              </span>
              <span>{telemetry.loadAvg[0]}</span>
            </div>
          </div>
          <div className="h-[5px] bg-[#3A2E1F] my-1.5">
            <div
              className="h-full bg-[#D99A2B] transition-all duration-300"
              style={{ width: `${telemetry.cpuTotal}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
            {telemetry.cores.slice(0, 8).map((c) => (
              <span key={c.id} className="flex justify-between">
                <span className="text-[#8C7B5D]">{c.id}</span>
                <span>
                  {c.usage}% · {c.tempC}°C
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Bloco 2: MEMÓRIA · DISCOS */}
        <div className={blockClass}>
          <h3 className="text-[#D99A2B] text-[10.5px] font-bold tracking-[2px] border-b border-dashed border-[#3A2E1F] pb-1 mb-1.5">
            [ MEMÓRIA · DISCOS ]
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <MiniGauge percent={telemetry.memPercent} color="#A66A2C" />
            <div>
              <span className="text-[14px] font-bold">{telemetry.memPercent}%</span>{' '}
              <span className="text-[#8C7B5D]">
                {telemetry.memUsed}/{telemetry.memTotal} · swap{' '}
              </span>
              <span>{telemetry.swapPercent}%</span>
            </div>
          </div>
          <div className="h-[5px] bg-[#3A2E1F] my-1.5">
            <div
              className="h-full bg-[#A66A2C] transition-all duration-300"
              style={{ width: `${telemetry.memPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px]">
            <span>
              <span className="text-[#8C7B5D]">/</span> {telemetry.disks[0]?.usedStr}/
              {telemetry.disks[0]?.sizeStr} {telemetry.disks[0]?.percent}%
            </span>
            <span>
              <span className="text-[#8C7B5D]">/home</span>{' '}
              {telemetry.disks[1]?.percent ?? telemetry.disks[0]?.percent}%
            </span>
          </div>
          <div className="h-[5px] bg-[#3A2E1F] mt-1.5">
            <div
              className="h-full bg-[#D99A2B] transition-all duration-300"
              style={{ width: `${telemetry.disks[0]?.percent ?? 0}%` }}
            />
          </div>
        </div>

        {/* Bloco 3: LINHA · REDE */}
        <div className={blockClass}>
          <h3 className="text-[#D99A2B] text-[10.5px] font-bold tracking-[2px] border-b border-dashed border-[#3A2E1F] pb-1 mb-1.5">
            [ LINHA · REDE ]
          </h3>
          {telemetry.net.up ? (
            <>
              <div className="flex justify-between items-baseline">
                <span>
                  <span className="text-[#8C7B5D]">IP</span> {telemetry.net.ip}
                </span>
                <span className="text-[13px] font-bold">
                  <span className="text-[#8C7B5D]">▼</span> {telemetry.net.downKbps.toFixed(1)}{' '}
                  <span className="text-[#8C7B5D]">▲</span> {telemetry.net.upKbps.toFixed(1)}
                </span>
              </div>
              <div className="flex gap-2 my-1.5">
                <Sparkline
                  label="Download"
                  values={downHistory}
                  stroke="#D99A2B"
                  bg="#241C10"
                  borderColor="#3A2E1F"
                  dashed
                  height={26}
                />
                <Sparkline
                  label="Upload"
                  values={upHistory}
                  stroke="#A66A2C"
                  bg="#241C10"
                  borderColor="#3A2E1F"
                  dashed
                  height={26}
                />
              </div>
              <div className="flex justify-between text-[11px]">
                <span>
                  <span className="text-[#8C7B5D]">TTL ▼</span> {telemetry.net.totalDown}
                </span>
                <span>
                  <span className="text-[#8C7B5D]">▲</span> {telemetry.net.totalUp}
                </span>
              </div>
            </>
          ) : (
            <div className="text-[#C75B39] mt-4">offline — verifique a interface</div>
          )}
        </div>

        {/* Bloco 4: TEMPO · BTC */}
        <div className={blockClass}>
          <h3 className="text-[#D99A2B] text-[10.5px] font-bold tracking-[2px] border-b border-dashed border-[#3A2E1F] pb-1 mb-1.5">
            [ TEMPO · {weather.city.toUpperCase()} ]
          </h3>
          <div className="flex justify-between items-baseline">
            <span>
              <span className="text-[16px] font-bold text-[#D99A2B]">
                {weather.icon} {weather.tempC}°
              </span>{' '}
              <span className="text-[11px]">{weather.desc}</span>
            </span>
            <span className="text-[10.5px] text-[#8C7B5D]">
              máx {weather.maxC}° · mín {weather.minC}°
            </span>
          </div>
          <div className="text-[10.5px] text-[#8C7B5D] mt-0.5">
            umid {weather.humidity}% · vento {weather.windKmph} km/h ·{' '}
            {weather.forecast.map((f, i) => (
              <span key={`${f.dayLabel}-${i}`}>
                {i > 0 ? ' · ' : ''}
                {f.dayLabel} {f.icon} {f.maxC}°/{f.minC}°
              </span>
            ))}
          </div>
          <div className="mt-2 rounded-md border border-[#3A2E1F] bg-[#241C10] px-2.5 py-1.5 flex items-center justify-between">
            <div>
              <div className="text-[9.5px] font-bold tracking-[1.5px] text-[#8C7B5D]">
                BTC · USD
              </div>
              {btc.change24h !== null && (
                <div
                  className={`text-[10.5px] font-bold ${
                    btc.change24h >= 0 ? 'text-[#D99A2B]' : 'text-[#C75B39]'
                  }`}
                >
                  {btc.change24h >= 0 ? '▲' : '▼'} {Math.abs(btc.change24h).toFixed(1)}% (24h)
                </div>
              )}
            </div>
            <span
              className="text-[24px] leading-none font-extrabold text-[#D99A2B]"
              style={{ textShadow: '0 0 8px rgba(217, 154, 43, 0.35)' }}
            >
              {btc.formatted}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
