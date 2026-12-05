import React from 'react';
import type { BtcData, TelemetryData, ThemeId, WeatherData } from '../types';
import { CONKY_THEMES } from '../themes';
import { Sparkline } from './Sparkline';

interface SidebarHudProps {
  themeId: ThemeId;
  telemetry: TelemetryData;
  btc: BtcData;
  weather: WeatherData;
  downHistory: number[];
  upHistory: number[];
  now: Date;
  hudWidth?: number;
  fontScale?: number;
  compact?: boolean;
  onSelect?: () => void;
  selected?: boolean;
}

export const SidebarHud: React.FC<SidebarHudProps> = ({
  themeId,
  telemetry,
  btc,
  weather,
  downHistory,
  upHistory,
  now,
  hudWidth = 330,
  fontScale = 1,
  compact = false,
  onSelect,
  selected = false,
}) => {
  const t = CONKY_THEMES[themeId];
  const isKraft = themeId === 'kraft';
  const isSage = themeId === 'sage';
  const isStealth = themeId === 'stealth';

  const timeStr = isKraft
    ? now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false })
    : now.toLocaleTimeString('pt-BR', { hour12: false });

  const dateStr = isKraft
    ? now.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })
    : now.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });

  const divider = (
    <div
      className={`${compact ? 'my-1' : 'my-2'} border-t`}
      style={{
        borderColor: t.hrColor,
        borderStyle: isKraft ? 'dashed' : 'dotted',
      }}
    />
  );

  const sectionHeader = (title: string) => (
    <div className={`flex items-center gap-2 ${compact ? 'mt-1.5 mb-0.5' : 'mt-2 mb-1'}`}>
      <span
        className="text-[11px] font-bold tracking-wider whitespace-nowrap"
        style={{ color: t.color1 }}
      >
        {title}
      </span>
      <span
        className="flex-1 border-t"
        style={{
          borderColor: t.hrColor,
          borderStyle: isKraft ? 'dashed' : 'dotted',
        }}
      />
    </div>
  );

  const progressBar = (percent: number, fillColor: string, height = t.barHeight) => (
    <div
      className="w-full overflow-hidden my-1"
      style={{
        height: `${height}px`,
        backgroundColor: t.hrColor,
        borderRadius: t.barRadius,
      }}
    >
      <div
        className="h-full transition-all duration-300"
        style={{
          width: `${Math.min(100, Math.max(0, percent))}%`,
          backgroundColor: fillColor,
          borderRadius: t.barRadius,
        }}
      />
    </div>
  );

  const btcChangeColor =
    btc.change24h === null
      ? t.color4
      : btc.change24h >= 0
        ? t.color2
        : t.color6;

  return (
    <aside
      onClick={onSelect}
      className={`max-w-full rounded-xl px-4 ${
        compact ? 'py-2.5 leading-[1.35]' : 'py-3.5 leading-[1.48]'
      } shadow-2xl select-none transition-all duration-200 ${
        onSelect ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
      style={{
        width: `${hudWidth}px`,
        fontSize: `${((compact ? 11 : 11.5) * fontScale).toFixed(2)}px`,
        backgroundColor: t.panelBg,
        color: t.defaultColor,
        border: selected
          ? `2px solid ${t.color1}`
          : isKraft
            ? `3px double ${t.panelBorder}`
            : `1px solid ${t.panelBorder}`,
        fontFamily: t.fontFamily,
      }}
    >
      {/* Clock & Date Header Card */}
      <div
        className={`rounded-lg px-3.5 ${compact ? 'py-2 mb-1' : 'py-2.5 mb-1.5'} border text-right`}
        style={{
          backgroundColor: t.graphBg,
          borderColor: t.hrColor,
        }}
      >
        <div
          className={`${compact ? 'text-[38px]' : 'text-[42px]'} font-black leading-none tracking-tight`}
          style={{
            color: t.color1,
            textShadow: isKraft ? t.clockShadow : undefined,
          }}
        >
          {isStealth ? '◷ ' : ''}
          {timeStr}
        </div>
        <div
          className={`${compact ? 'text-[15px]' : 'text-[16px]'} font-bold mt-1.5 tracking-wide`}
          style={{ color: t.color3 }}
        >
          {isSage ? '☾ ' : ''}
          {dateStr}
        </div>
      </div>

      {divider}

      {/* SYSTEM */}
      {sectionHeader(t.sections.system)}
      <div className="flex justify-between">
        <span>
          <span style={{ color: t.color4 }}>Kernel:</span> {telemetry.kernel}
        </span>
        <span>
          <span style={{ color: t.color4 }}>Up:</span> {telemetry.uptimeShort}
        </span>
      </div>
      <div className="flex justify-between">
        <span>
          <span style={{ color: t.color4 }}>Load:</span> {telemetry.loadAvg.join(' ')}
        </span>
        <span style={{ color: t.defaultColor }}>{telemetry.user}</span>
      </div>

      {/* CPU */}
      {sectionHeader(`${t.sections.cpu} (${telemetry.cores.length} cores)`)}
      <div className="flex justify-between items-baseline">
        <span style={{ color: t.color4 }}>TOTAL</span>
        <span>{telemetry.cpuTotal}%</span>
        <span style={{ color: t.color4 }}>{telemetry.cpuFreqGhz}GHz</span>
      </div>
      {progressBar(telemetry.cpuTotal, t.color0)}
      <div
        className={
          telemetry.cores.length > 2
            ? 'grid grid-cols-2 gap-x-2.5 gap-y-0.5 mt-1'
            : 'space-y-0.5 mt-1'
        }
      >
        {telemetry.cores.slice(0, 8).map((core) => (
          <div key={core.id} className="flex items-center gap-1.5">
            <span className="w-5 shrink-0" style={{ color: t.color4 }}>
              {core.id}
            </span>
            <span className="w-7 text-right shrink-0">{core.usage}%</span>
            <div className="flex-1 min-w-[26px]">
              {progressBar(core.usage, t.color0, 4)}
            </div>
            <span className="w-8 text-right shrink-0" style={{ color: t.defaultColor }}>
              {core.tempC}°
            </span>
          </div>
        ))}
      </div>

      {/* MEMORY */}
      {sectionHeader(t.sections.mem)}
      <div className="flex justify-between">
        <span>
          <span style={{ color: t.color4 }}>RAM</span> {telemetry.memPercent}%{' '}
          <span style={{ color: t.color4 }}>
            {telemetry.memUsed}/{telemetry.memTotal}
          </span>
        </span>
        <span>{telemetry.memFree} free</span>
      </div>
      {progressBar(telemetry.memPercent, t.color2)}
      <div className="flex justify-between">
        <span>
          <span style={{ color: t.color4 }}>SWAP</span> {telemetry.swapPercent}%{' '}
          <span style={{ color: t.color4 }}>
            {telemetry.swapUsed}/{telemetry.swapTotal}
          </span>
        </span>
      </div>
      {!isKraft && !isSage && progressBar(telemetry.swapPercent, t.color1, 5)}

      {/* DISKS */}
      {sectionHeader(t.sections.disk)}
      {telemetry.disks.map((d, idx) => (
        <div key={d.mount} className="mb-1">
          <div className="flex justify-between">
            <span>
              <span style={{ color: t.color4 }}>
                {d.mount === '/' ? '/ root' : d.mount} {d.percent}%
              </span>
            </span>
            <span>
              {d.usedStr}/{d.sizeStr}
            </span>
            <span style={{ color: t.color4 }}>{d.freeStr} free</span>
          </div>
          {progressBar(d.percent, idx === 0 ? t.color2 : t.color0, 5)}
        </div>
      ))}

      {/* NETWORK */}
      {sectionHeader(`${t.sections.net} ${telemetry.net.iface}`)}
      {telemetry.net.up ? (
        <>
          <div className="flex justify-between">
            <span>
              <span style={{ color: t.color4 }}>IP:</span> {telemetry.net.ip}
            </span>
            <span>
              <span style={{ color: t.color4 }}>SSID:</span> {telemetry.net.ssid}
            </span>
          </div>
          <div className="flex justify-between">
            <span>
              <span style={{ color: t.color4 }}>▼ Down:</span> {telemetry.net.downKbps.toFixed(1)}{' '}
              kB/s
            </span>
            <span>
              <span style={{ color: t.color4 }}>▲ Up:</span> {telemetry.net.upKbps.toFixed(1)} kB/s
            </span>
          </div>
          <div className={`flex gap-2 ${compact ? 'my-1' : 'my-1.5'}`}>
            <Sparkline
              label="Download"
              values={downHistory}
              stroke={t.color0}
              bg={t.graphBg}
              borderColor={isKraft ? t.hrColor : undefined}
              dashed={isKraft}
              height={compact ? 16 : 20}
            />
            <Sparkline
              label="Upload"
              values={upHistory}
              stroke={t.color1}
              bg={t.graphBg}
              borderColor={isKraft ? t.hrColor : undefined}
              dashed={isKraft}
              height={compact ? 16 : 20}
            />
          </div>
          <div className="flex justify-between">
            <span>
              <span style={{ color: t.color4 }}>Total ▼</span> {telemetry.net.totalDown}
            </span>
            <span>
              <span style={{ color: t.color4 }}>Total ▲</span> {telemetry.net.totalUp}
            </span>
          </div>
        </>
      ) : (
        <div style={{ color: t.color6 }}>Interface offline — verifique a conexão</div>
      )}

      {/* WEATHER (Kraft) OR TOP PROCESSES */}
      {isKraft ? (
        <>
          {sectionHeader(`[ TEMPO · ${weather.city.toUpperCase()} ]`)}
          <div className="flex items-baseline gap-2">
            <span className="text-[16px] font-bold" style={{ color: t.color0 }}>
              {weather.icon} {weather.tempC}°
            </span>
            <span>{weather.desc}</span>
            <span className="text-[10.5px]" style={{ color: t.color4 }}>
              (sens {weather.feelsLikeC}°)
            </span>
          </div>
          <div className="text-[11px]" style={{ color: t.color4 }}>
            HOJE máx {weather.maxC}° · mín {weather.minC}° · vento {weather.windKmph} km/h
          </div>
          <div className="flex justify-between text-[11px] mt-0.5">
            {weather.forecast.map((f, idx) => (
              <span key={`${f.dayLabel}-${idx}`}>
                <span style={{ color: t.color4 }}>{f.dayLabel}</span> {f.icon} {f.maxC}°/{f.minC}°
              </span>
            ))}
          </div>
        </>
      ) : (
        <>
          {sectionHeader(t.sections.top)}
          <div className="text-[10.5px]" style={{ color: t.color4 }}>
            CPU:
          </div>
          {telemetry.topCpu.slice(0, 3).map((p, idx) => (
            <div key={`cpu-${p.pid}-${idx}`} className="flex justify-between">
              <span className="truncate w-36">
                <span style={{ color: t.color2 }}>{idx + 1}.</span> {p.name}
              </span>
              <span style={{ color: t.color4 }}>{p.pid}</span>
              <span className="w-12 text-right">{p.cpu.toFixed(1)}%</span>
            </div>
          ))}
          {!isSage && (
            <>
              <div className="text-[10.5px] mt-1" style={{ color: t.color4 }}>
                MEM:
              </div>
              {telemetry.topMem.slice(0, 3).map((p, idx) => (
                <div key={`mem-${p.pid}-${idx}`} className="flex justify-between">
                  <span className="truncate w-36">
                    <span style={{ color: t.color0 }}>{idx + 1}.</span> {p.name}
                  </span>
                  <span style={{ color: t.color4 }}>{p.pid}</span>
                  <span className="w-12 text-right">{p.mem.toFixed(1)}%</span>
                </div>
              ))}
            </>
          )}
        </>
      )}

      {divider}

      {/* BITCOIN */}
      <div
        className={`rounded-lg px-3 ${compact ? 'py-2 my-1' : 'py-2.5 my-1.5'} text-center border`}
        style={{
          backgroundColor: t.graphBg,
          borderColor: t.hrColor,
        }}
      >
        <div className="text-[11.5px] font-bold tracking-[1.5px]" style={{ color: t.color1 }}>
          {t.sections.btc}
        </div>
        <div className="flex items-baseline justify-center gap-2.5 my-0.5">
          <span
            className={`${compact ? 'text-[27px]' : 'text-[30px]'} leading-none font-extrabold tracking-tight`}
            style={{
              color: t.color2,
              textShadow: isKraft ? '0 0 10px rgba(217, 154, 43, 0.4)' : undefined,
            }}
          >
            {btc.formatted}
          </span>
          {btc.change24h !== null && (
            <span className="text-[12px] font-bold" style={{ color: btcChangeColor }}>
              {btc.change24h >= 0 ? '▲' : '▼'} {Math.abs(btc.change24h).toFixed(1)}%
            </span>
          )}
        </div>
        <div className="text-[10.5px]" style={{ color: t.color4 }}>
          {isKraft
            ? 'USD • atualiza 60s'
            : isSage
              ? 'USD · 60s'
              : 'USD • CoinGecko • atualiza 60s'}
        </div>
      </div>

      {!isSage && divider}

      {/* FOOTER */}
      <div className="text-center mt-1">
        {isKraft ? (
          <span
            className="inline-block border px-2 py-0.5 text-[10px] tracking-[2px] font-bold -rotate-2"
            style={{ color: t.color6, borderColor: t.color6 }}
          >
            {t.footerTag}
          </span>
        ) : !isSage ? (
          <div className="text-[10.5px]" style={{ color: t.color4 }}>
            {t.footerTag.split('•').slice(0, -1).join('•')}•{' '}
            <span style={{ color: t.color0 }}>{t.footerTag.split('•').slice(-1)[0]}</span>
          </div>
        ) : null}
      </div>
    </aside>
  );
};
