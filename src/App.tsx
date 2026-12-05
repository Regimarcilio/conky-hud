import React, { useCallback, useEffect, useState } from 'react';
import type {
  BtcData,
  HudMode,
  TelemetryData,
  ThemeId,
  WallpaperTone,
  WeatherData,
} from './types';
import { CONKY_THEMES, THEME_ORDER } from './themes';
import { SidebarHud } from './components/SidebarHud';
import { KraftCluster } from './components/KraftCluster';
import { BottomBlocks } from './components/BottomBlocks';
import { ConkyExportModal } from './components/ConkyExportModal';
import { useScreenLayout } from './utils/screenLayout';

const STORAGE_KEY = 'conky-hud-prefs-v1';

interface SavedPrefs {
  mode?: HudMode;
  themeId?: ThemeId;
  wallpaper?: WallpaperTone;
  city?: string;
  intervalMs?: number;
  netMaxMb?: number;
}

function loadPrefs(): SavedPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedPrefs;
  } catch {
    return {};
  }
}

const INITIAL_TELEMETRY: TelemetryData = {
  timestamp: Date.now(),
  hostname: 'conky-host',
  kernel: '6.8.0',
  uptimeShort: '1m',
  loadAvg: ['0.42', '0.38', '0.31'],
  user: 'project',
  cpuTotal: 14,
  cpuFreqGhz: '2.40',
  cores: [
    { id: 'C0', usage: 12, tempC: 35 },
    { id: 'C1', usage: 16, tempC: 37 },
  ],
  memPercent: 42,
  memUsed: '3.2G',
  memTotal: '7.6G',
  memFree: '4.4G',
  swapPercent: 0,
  swapUsed: '0B',
  swapTotal: '0B',
  disks: [
    { mount: '/', usedStr: '12G', sizeStr: '64G', freeStr: '52G', percent: 19 },
    { mount: '/home', usedStr: '4G', sizeStr: '64G', freeStr: '60G', percent: 6 },
  ],
  net: {
    iface: 'eth0',
    ip: '127.0.0.1',
    ssid: 'Container-NIC',
    up: true,
    downKbps: 12.4,
    upKbps: 3.1,
    totalDown: '142M',
    totalUp: '28M',
  },
  topCpu: [{ pid: 1, name: 'node', cpu: 2.1, mem: 1.5 }],
  topMem: [{ pid: 1, name: 'node', cpu: 2.1, mem: 1.5 }],
};

const INITIAL_BTC: BtcData = {
  priceUsd: null,
  change24h: null,
  formatted: '$---',
  updatedAt: 0,
  source: 'fallback',
};

const INITIAL_WEATHER: WeatherData = {
  city: 'Joinville',
  tempC: '--',
  feelsLikeC: '--',
  desc: 'Carregando...',
  icon: '☁',
  maxC: '--',
  minC: '--',
  humidity: '--',
  windKmph: '--',
  forecast: [
    { dayLabel: 'amanhã', icon: '☁', maxC: '--', minC: '--' },
    { dayLabel: '+2d', icon: '☁', maxC: '--', minC: '--' },
  ],
  status: 'offline',
  updatedAt: 0,
};

export const App: React.FC = () => {
  const [prefs] = useState<SavedPrefs>(() => loadPrefs());
  const [mode, setMode] = useState<HudMode>(prefs.mode ?? 'sidebar');
  const [themeId, setThemeId] = useState<ThemeId>(prefs.themeId ?? 'kraft');
  const [wallpaper, setWallpaper] = useState<WallpaperTone>(prefs.wallpaper ?? 'kraft');
  const [telemetry, setTelemetry] = useState<TelemetryData>(INITIAL_TELEMETRY);
  const [btc, setBtc] = useState<BtcData>(INITIAL_BTC);
  const [weather, setWeather] = useState<WeatherData>(INITIAL_WEATHER);
  const [cityInput, setCityInput] = useState(prefs.city ?? 'Joinville');
  const [activeCity, setActiveCity] = useState(prefs.city ?? 'Joinville');
  const [intervalMs, setIntervalMs] = useState<number>(prefs.intervalMs ?? 1000);
  const [paused, setPaused] = useState(false);
  const [netMaxMb, setNetMaxMb] = useState<number>(prefs.netMaxMb ?? 1);
  const [downHistory, setDownHistory] = useState<number[]>(Array(20).fill(0));
  const [upHistory, setUpHistory] = useState<number[]>(Array(20).fill(0));
  const [now, setNow] = useState<Date>(() => new Date());
  const [sweepTrigger, setSweepTrigger] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const [refreshingFeeds, setRefreshingFeeds] = useState(false);
  const screenLayout = useScreenLayout();

  // Persist user preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mode,
          themeId,
          wallpaper,
          city: activeCity,
          intervalMs,
          netMaxMb,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [mode, themeId, wallpaper, activeCity, intervalMs, netMaxMb]);

  // Clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const applyTelemetry = useCallback((data: TelemetryData) => {
    setTelemetry(data);
    setDownHistory((prev) => [...prev.slice(1), data.net.downKbps]);
    setUpHistory((prev) => [...prev.slice(1), data.net.upKbps]);
  }, []);

  // Real-time SSE stream with polling fallback
  useEffect(() => {
    if (paused) return;

    let closed = false;
    let pollTimer: number | undefined;
    let es: EventSource | null = null;

    const startPolling = () => {
      if (pollTimer !== undefined) return;
      const poll = async () => {
        try {
          const res = await fetch('/api/telemetry');
          if (!res.ok) return;
          const data = (await res.json()) as TelemetryData;
          if (!closed) applyTelemetry(data);
        } catch {
          // ignore transient error
        }
      };
      void poll();
      pollTimer = window.setInterval(() => void poll(), intervalMs);
    };

    if (typeof EventSource !== 'undefined') {
      es = new EventSource(`/api/stream?interval=${intervalMs}`);
      es.onmessage = (evt) => {
        if (closed) return;
        try {
          const data = JSON.parse(evt.data) as TelemetryData;
          applyTelemetry(data);
        } catch {
          // ignore malformed event
        }
      };
      es.onerror = () => {
        es?.close();
        es = null;
        if (!closed) startPolling();
      };
    } else {
      startPolling();
    }

    return () => {
      closed = true;
      es?.close();
      if (pollTimer !== undefined) window.clearInterval(pollTimer);
    };
  }, [intervalMs, paused, applyTelemetry]);

  const loadBtc = useCallback(async (force = false) => {
    try {
      const res = await fetch(`/api/btc${force ? '?force=1' : ''}`);
      if (!res.ok) return;
      const data = (await res.json()) as BtcData;
      setBtc(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadBtc(false);
    const id = window.setInterval(() => void loadBtc(false), 60_000);
    return () => window.clearInterval(id);
  }, [loadBtc]);

  const fetchWeatherForCity = useCallback(async (city: string, force = false) => {
    try {
      const res = await fetch(
        `/api/weather?city=${encodeURIComponent(city)}${force ? '&force=1' : ''}`,
      );
      if (!res.ok) return;
      const data = (await res.json()) as WeatherData;
      setWeather(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void fetchWeatherForCity(activeCity, false);
    const id = window.setInterval(() => void fetchWeatherForCity(activeCity, false), 1_800_000);
    return () => window.clearInterval(id);
  }, [activeCity, fetchWeatherForCity]);

  const handleForceRefreshFeeds = useCallback(async () => {
    setRefreshingFeeds(true);
    await Promise.all([loadBtc(true), fetchWeatherForCity(activeCity, true)]);
    setRefreshingFeeds(false);
  }, [loadBtc, fetchWeatherForCity, activeCity]);

  const handleDetectCity = async () => {
    try {
      const res = await fetch('/api/geo');
      if (!res.ok) return;
      const data = (await res.json()) as { city?: string };
      if (data.city) {
        setCityInput(data.city);
        setActiveCity(data.city);
      }
    } catch {
      // ignore
    }
  };

  const handleSelectTheme = useCallback((id: ThemeId) => {
    setThemeId(id);
    if (CONKY_THEMES[id].isLight) {
      setWallpaper('light');
    } else if (id === 'kraft') {
      setWallpaper('kraft');
    } else {
      setWallpaper('dark');
    }
  }, []);

  // Keyboard shortcuts: 1-6 themes, Space pause/resume, R refresh feeds
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || exportOpen) return;

      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < THEME_ORDER.length) {
        handleSelectTheme(THEME_ORDER[idx]);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === 'r') {
        void handleForceRefreshFeeds();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportOpen, handleSelectTheme, handleForceRefreshFeeds]);

  const bgStyle: Record<WallpaperTone, string> = {
    dark: 'linear-gradient(145deg, #0b0e14 0%, #141923 55%, #0c1017 100%)',
    light: 'linear-gradient(145deg, #d7dde4 0%, #c6ced8 55%, #dde2e8 100%)',
    kraft: 'linear-gradient(145deg, #17130f 0%, #231c15 55%, #120f0b 100%)',
  };

  const isLightWallpaper = wallpaper === 'light';
  const currentTheme = CONKY_THEMES[themeId];

  const pillSurface = isLightWallpaper
    ? 'bg-white/75 border-slate-300 text-slate-800'
    : 'bg-black/50 border-white/10 text-slate-200';

  return (
    <div
      className="min-h-screen w-full transition-colors duration-300 flex flex-col justify-between p-3 sm:p-4"
      style={{ background: bgStyle[wallpaper] }}
    >
      {/* Top Bar */}
      <header className="max-w-[1800px] w-full mx-auto flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div className={`flex items-center gap-2.5 px-3.5 py-2 rounded-lg border text-xs ${pillSurface}`}>
          <span className="font-bold tracking-wider">CONKY HUD</span>
          <span className="opacity-40">|</span>
          <span className="opacity-80">
            {mode === 'sidebar'
              ? `${currentTheme.label} ${currentTheme.version}`
              : mode === 'cluster'
                ? 'Kraft Cluster Lua/Canvas v1.0'
                : mode === 'blocks'
                  ? 'Bottom Blocks 4×Dock'
                  : 'Comparativo 6 Temas'}
          </span>
          <span className="opacity-40 hidden sm:inline">|</span>
          <span
            className="opacity-75 font-mono hidden sm:inline"
            title={`Monitor: ${screenLayout.screenW}×${screenLayout.screenH} · Janela: ${screenLayout.viewportW}×${screenLayout.viewportH} · DPR ${screenLayout.dpr}x`}
          >
            Tela {screenLayout.screenW}×{screenLayout.screenH} ({screenLayout.hudWidth}px)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div className={`inline-flex flex-wrap rounded-lg p-1 border text-xs ${pillSurface}`}>
            {(
              [
                ['sidebar', 'HUD Lateral'],
                ['cluster', 'Cluster'],
                ['blocks', 'Blocos'],
                ['compare', 'Comparar (6×)'],
              ] as Array<[HudMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                  mode === m ? 'bg-[#D99A2B] text-[#1C150C]' : 'opacity-75 hover:opacity-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Interval & Pause */}
          <div className={`inline-flex items-center rounded-lg p-1 border text-xs gap-1 ${pillSurface}`}>
            {[500, 1000, 2000].map((ms) => (
              <button
                key={ms}
                type="button"
                onClick={() => setIntervalMs(ms)}
                className={`px-2 py-1 rounded-md font-mono transition cursor-pointer ${
                  intervalMs === ms
                    ? 'bg-[#D99A2B]/25 text-[#D99A2B] font-bold'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {(ms / 1000).toFixed(1).replace(/\.0$/, '')}s
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              title="Espaço para pausar/retomar"
              className={`px-2 py-1 rounded-md font-semibold transition cursor-pointer ${
                paused ? 'bg-[#C75B39] text-white' : 'opacity-80 hover:opacity-100'
              }`}
            >
              {paused ? 'Retomar' : 'Pausar'}
            </button>
          </div>

          {/* City + Geo + Refresh */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (cityInput.trim()) setActiveCity(cityInput.trim());
            }}
            className={`inline-flex items-center rounded-lg border px-2 py-1 text-xs gap-1 ${pillSurface}`}
          >
            <input
              type="text"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Cidade..."
              aria-label="Cidade para previsão do tempo"
              className="bg-transparent outline-none w-24 px-1"
            />
            <button
              type="submit"
              className="px-2 py-0.5 rounded bg-[#D99A2B]/20 text-[#D99A2B] font-bold hover:bg-[#D99A2B]/30 cursor-pointer"
            >
              Clima
            </button>
            <button
              type="button"
              onClick={handleDetectCity}
              title="Detectar cidade via IP"
              className="px-1.5 py-0.5 rounded opacity-75 hover:opacity-100 cursor-pointer"
            >
              Geo
            </button>
            <button
              type="button"
              onClick={() => void handleForceRefreshFeeds()}
              disabled={refreshingFeeds}
              title="Atualizar BTC & Clima agora (R)"
              className="px-1.5 py-0.5 rounded opacity-75 hover:opacity-100 cursor-pointer disabled:opacity-40"
            >
              {refreshingFeeds ? '...' : '↻'}
            </button>
          </form>

          {/* Wallpaper Toggle */}
          <div className={`inline-flex rounded-lg p-1 border text-xs ${pillSurface}`}>
            {(
              [
                ['kraft', 'Kraft'],
                ['dark', 'Escuro'],
                ['light', 'Claro'],
              ] as Array<[WallpaperTone, string]>
            ).map(([tone, label]) => (
              <button
                key={tone}
                type="button"
                onClick={() => setWallpaper(tone)}
                className={`px-2 py-1 rounded-md transition cursor-pointer ${
                  wallpaper === tone
                    ? isLightWallpaper
                      ? 'bg-slate-800 text-white'
                      : 'bg-white/20 text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Export .conf */}
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${pillSurface} hover:border-[#D99A2B]`}
          >
            Exportar .conf
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="max-w-[1800px] w-full mx-auto flex-1 flex flex-col items-center justify-center gap-4">
        {mode === 'sidebar' && (
          <div className="w-full flex flex-col lg:flex-row items-center lg:items-start justify-center lg:justify-end gap-6">
            {/* Desktop context preview */}
            <div
              className={`hidden lg:flex flex-1 flex-col justify-between self-stretch rounded-xl border p-6 ${
                isLightWallpaper
                  ? 'border-slate-400/40 bg-white/25 text-slate-800'
                  : 'border-white/10 bg-black/20 text-slate-200'
              }`}
            >
              <div>
                <div className="text-xs uppercase tracking-[3px] opacity-60">
                  Desktop Preview · {telemetry.hostname} · {screenLayout.viewportW}×
                  {screenLayout.viewportH}
                </div>
                <h1 className="text-2xl font-bold mt-2">
                  {currentTheme.label}{' '}
                  <span className="text-sm font-normal opacity-70">{currentTheme.version}</span>
                </h1>
                <p className="text-xs opacity-75 mt-1">{currentTheme.subtitle}</p>
              </div>

              <div className="text-center my-10 select-none">
                <div className="text-[88px] xl:text-[98px] font-extralight leading-none tracking-[8px] opacity-45">
                  {now.toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })}
                </div>
                <div className="text-lg sm:text-xl font-medium tracking-[3px] opacity-65 uppercase mt-2">
                  {now.toLocaleDateString('pt-BR', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs opacity-80">
                <span>
                  Interface: <strong>{telemetry.net.iface}</strong> ({telemetry.net.ip}) · Atalhos:{' '}
                  <kbd className="px-1 py-0.5 rounded bg-black/20">1-6</kbd> temas ·{' '}
                  <kbd className="px-1 py-0.5 rounded bg-black/20">Espaço</kbd> pausar
                </span>
                <span>
                  Clima: <strong>{weather.city}</strong> {weather.icon} {weather.tempC}°C · BTC{' '}
                  <strong>{btc.formatted}</strong>
                </span>
              </div>
            </div>

            {/* Right-aligned Conky HUD + theme-bar.py */}
            <div className="flex flex-col items-center gap-2.5">
              <SidebarHud
                themeId={themeId}
                telemetry={telemetry}
                btc={btc}
                weather={weather}
                downHistory={downHistory}
                upHistory={upHistory}
                now={now}
                hudWidth={screenLayout.hudWidth}
                fontScale={screenLayout.fontScale}
                compact={screenLayout.compact}
              />

              {/* Mini-bar inspired by scripts/theme-bar.py */}
              <nav
                aria-label="Theme switcher"
                className="sticky bottom-2 z-20 max-w-full rounded-[10px] p-1.5 grid grid-cols-3 gap-1 shadow-2xl border backdrop-blur-md"
                style={{
                  width: `${screenLayout.hudWidth}px`,
                  backgroundColor: isLightWallpaper
                    ? 'rgba(24, 28, 36, 0.92)'
                    : 'rgba(10, 12, 16, 0.94)',
                  borderColor: currentTheme.panelBorder,
                }}
              >
                {THEME_ORDER.map((id, idx) => {
                  const active = id === themeId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectTheme(id)}
                      className="py-1.5 px-2 rounded-[7px] text-[11px] font-bold transition cursor-pointer"
                      style={{
                        backgroundColor: active ? CONKY_THEMES[id].color1 : 'rgba(255,255,255,0.04)',
                        color: active ? '#06121a' : '#c9d1d9',
                      }}
                    >
                      {idx + 1}. {CONKY_THEMES[id].label.split(' ')[0]}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {mode === 'cluster' && (
          <div className="flex flex-col items-center gap-3">
            <KraftCluster
              telemetry={telemetry}
              btc={btc}
              weather={weather}
              sweepTrigger={sweepTrigger}
              netMaxMb={netMaxMb}
              clusterWidth={screenLayout.clusterWidth}
              clusterHeight={screenLayout.clusterHeight}
              gaugeRadius={screenLayout.gaugeRadius}
              gaugeGap={screenLayout.gaugeGap}
              lcdStripH={screenLayout.lcdStripH}
            />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setSweepTrigger((n) => n + 1)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold border border-[#3A2E1F] bg-[#1C150C] text-[#D99A2B] hover:bg-[#2a2013] transition cursor-pointer"
              >
                Repetir Self-Test (Sweep)
              </button>
              <div className="inline-flex items-center rounded-lg border border-[#3A2E1F] bg-[#1C150C] p-1 text-xs text-[#E8DCC3]">
                <span className="px-2 text-[#8C7B5D]">Escala Rede:</span>
                {[
                  [0.1, '100 KB/s'],
                  [1, '1 MB/s'],
                  [10, '10 MB/s'],
                ].map(([val, label]) => (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => setNetMaxMb(Number(val))}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      netMaxMb === Number(val)
                        ? 'bg-[#D99A2B] text-[#1C150C]'
                        : 'text-[#8C7B5D] hover:text-[#E8DCC3]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {mode === 'blocks' && (
          <BottomBlocks
            telemetry={telemetry}
            btc={btc}
            weather={weather}
            downHistory={downHistory}
            upHistory={upHistory}
            now={now}
            screenW={screenLayout.screenW}
            screenH={screenLayout.screenH}
            fontScale={screenLayout.fontScale}
          />
        )}

        {mode === 'compare' && (
          <div className="w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 place-items-center py-2">
            {THEME_ORDER.map((id) => {
              const spec = CONKY_THEMES[id];
              return (
                <div key={id} className="flex flex-col items-center gap-2">
                  <div
                    className={`text-xs font-bold tracking-wide ${
                      isLightWallpaper ? 'text-slate-800' : 'text-slate-200'
                    }`}
                  >
                    {spec.label} <span className="opacity-60 font-normal">{spec.version}</span>
                  </div>
                  <SidebarHud
                    themeId={id}
                    telemetry={telemetry}
                    btc={btc}
                    weather={weather}
                    downHistory={downHistory}
                    upHistory={upHistory}
                    now={now}
                    hudWidth={Math.min(350, screenLayout.hudWidth)}
                    fontScale={screenLayout.fontScale}
                    selected={id === themeId}
                    onSelect={() => {
                      handleSelectTheme(id);
                      setMode('sidebar');
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </main>

      <ConkyExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        mode={mode}
        themeId={themeId}
        iface={telemetry.net.iface}
        intervalMs={intervalMs}
        city={activeCity}
        screenLayout={screenLayout}
      />
    </div>
  );
};

export default App;
