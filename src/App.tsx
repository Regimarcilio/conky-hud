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
  const [mode, setMode] = useState<HudMode>('sidebar');
  const [themeId, setThemeId] = useState<ThemeId>('kraft');
  const [wallpaper, setWallpaper] = useState<WallpaperTone>('dark');
  const [telemetry, setTelemetry] = useState<TelemetryData>(INITIAL_TELEMETRY);
  const [btc, setBtc] = useState<BtcData>(INITIAL_BTC);
  const [weather, setWeather] = useState<WeatherData>(INITIAL_WEATHER);
  const [cityInput, setCityInput] = useState('Joinville');
  const [activeCity, setActiveCity] = useState('Joinville');
  const [downHistory, setDownHistory] = useState<number[]>(Array(20).fill(0));
  const [upHistory, setUpHistory] = useState<number[]>(Array(20).fill(0));
  const [now, setNow] = useState<Date>(() => new Date());
  const [sweepTrigger, setSweepTrigger] = useState(0);

  // Clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Telemetry poll (1s, matching update_interval = 1)
  useEffect(() => {
    let active = true;
    const loadTelemetry = async () => {
      try {
        const res = await fetch('/api/telemetry');
        if (!res.ok) return;
        const data = (await res.json()) as TelemetryData;
        if (!active) return;
        setTelemetry(data);
        setDownHistory((prev) => [...prev.slice(1), data.net.downKbps]);
        setUpHistory((prev) => [...prev.slice(1), data.net.upKbps]);
      } catch {
        // ignore transient poll error
      }
    };
    loadTelemetry();
    const id = window.setInterval(loadTelemetry, 1000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  // BTC poll (60s, matching execi 60 btc.sh)
  useEffect(() => {
    let active = true;
    const loadBtc = async () => {
      try {
        const res = await fetch('/api/btc');
        if (!res.ok) return;
        const data = (await res.json()) as BtcData;
        if (active) setBtc(data);
      } catch {
        // ignore
      }
    };
    loadBtc();
    const id = window.setInterval(loadBtc, 60_000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  // Weather poll (30 min, matching execi 1800 weather.sh)
  const fetchWeatherForCity = useCallback(async (city: string) => {
    try {
      const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
      if (!res.ok) return;
      const data = (await res.json()) as WeatherData;
      setWeather(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchWeatherForCity(activeCity);
    const id = window.setInterval(() => fetchWeatherForCity(activeCity), 1_800_000);
    return () => window.clearInterval(id);
  }, [activeCity, fetchWeatherForCity]);

  const handleSelectTheme = (id: ThemeId) => {
    setThemeId(id);
    if (CONKY_THEMES[id].isLight) {
      setWallpaper('light');
    } else if (id === 'kraft') {
      setWallpaper('kraft');
    } else {
      setWallpaper('dark');
    }
  };

  const bgStyle: Record<WallpaperTone, string> = {
    dark: 'linear-gradient(145deg, #0b0e14 0%, #141923 55%, #0c1017 100%)',
    light: 'linear-gradient(145deg, #d7dde4 0%, #c6ced8 55%, #dde2e8 100%)',
    kraft: 'linear-gradient(145deg, #17130f 0%, #231c15 55%, #120f0b 100%)',
  };

  const isLightWallpaper = wallpaper === 'light';
  const currentTheme = CONKY_THEMES[themeId];

  return (
    <div
      className="min-h-screen w-full transition-colors duration-300 flex flex-col justify-between p-4 sm:p-6"
      style={{ background: bgStyle[wallpaper] }}
    >
      {/* Top Bar: Mode + City + Wallpaper */}
      <header className="max-w-[1360px] w-full mx-auto flex flex-wrap items-center justify-between gap-3 mb-4">
        <div
          className={`flex items-center gap-3 px-3.5 py-2 rounded-lg border text-xs ${
            isLightWallpaper
              ? 'bg-white/75 border-slate-300 text-slate-800'
              : 'bg-black/45 border-white/10 text-slate-200'
          }`}
        >
          <span className="font-bold tracking-wider">CONKY HUD</span>
          <span className="opacity-50">|</span>
          <span className="opacity-75">
            {mode === 'sidebar'
              ? `${currentTheme.label} ${currentTheme.version}`
              : mode === 'cluster'
                ? 'Kraft Cluster Lua/Canvas v1.0'
                : 'Bottom Blocks 4×Dock'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div
            className={`inline-flex rounded-lg p-1 border text-xs ${
              isLightWallpaper
                ? 'bg-white/75 border-slate-300 text-slate-700'
                : 'bg-black/50 border-white/10 text-slate-300'
            }`}
          >
            {(
              [
                ['sidebar', 'HUD Lateral (6 Temas)'],
                ['cluster', 'Cluster Analógico'],
                ['blocks', 'Blocos Inferiores'],
              ] as Array<[HudMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                  mode === m
                    ? 'bg-[#D99A2B] text-[#1C150C]'
                    : 'hover:opacity-100 opacity-75'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* City Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (cityInput.trim()) setActiveCity(cityInput.trim());
            }}
            className={`inline-flex items-center rounded-lg border px-2 py-1 text-xs ${
              isLightWallpaper
                ? 'bg-white/75 border-slate-300 text-slate-800'
                : 'bg-black/50 border-white/10 text-slate-200'
            }`}
          >
            <input
              type="text"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Cidade..."
              aria-label="Cidade para previsão do tempo"
              className="bg-transparent outline-none w-24 sm:w-28 px-1"
            />
            <button
              type="submit"
              className="px-2 py-0.5 rounded bg-[#D99A2B]/20 text-[#D99A2B] font-bold hover:bg-[#D99A2B]/30 cursor-pointer"
            >
              Clima
            </button>
          </form>

          {/* Wallpaper Toggle */}
          <div
            className={`inline-flex rounded-lg p-1 border text-xs ${
              isLightWallpaper
                ? 'bg-white/75 border-slate-300 text-slate-700'
                : 'bg-black/50 border-white/10 text-slate-300'
            }`}
          >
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
        </div>
      </header>

      {/* Main Stage */}
      <main className="max-w-[1360px] w-full mx-auto flex-1 flex flex-col items-center justify-center gap-4">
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
                  Desktop Preview · {telemetry.hostname}
                </div>
                <h1 className="text-2xl font-bold mt-2">
                  {currentTheme.label}{' '}
                  <span className="text-sm font-normal opacity-70">{currentTheme.version}</span>
                </h1>
                <p className="text-xs opacity-75 mt-1">{currentTheme.subtitle}</p>
              </div>

              <div className="text-center my-12 select-none">
                <div className="text-[78px] font-extralight tracking-[8px] opacity-30">
                  {now.toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })}
                </div>
                <div className="text-xs tracking-[3px] opacity-40 uppercase">
                  {now.toLocaleDateString('pt-BR', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                  })}
                </div>
              </div>

              {/* Theme-bar.py style quick switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs opacity-80">
                <span>
                  Interface ativa: <strong>{telemetry.net.iface}</strong> ({telemetry.net.ip})
                </span>
                <span>
                  Clima: <strong>{weather.city}</strong> {weather.icon} {weather.tempC}°C · BTC{' '}
                  <strong>{btc.formatted}</strong>
                </span>
              </div>
            </div>

            {/* Right-aligned Conky HUD + theme-bar.py */}
            <div className="flex flex-col items-center gap-3">
              <SidebarHud
                themeId={themeId}
                telemetry={telemetry}
                btc={btc}
                weather={weather}
                downHistory={downHistory}
                upHistory={upHistory}
                now={now}
              />

              {/* Mini-bar inspired by scripts/theme-bar.py */}
              <nav
                aria-label="Theme switcher"
                className="w-[330px] rounded-[10px] p-1 grid grid-cols-3 gap-1 shadow-xl"
                style={{ backgroundColor: 'rgba(10, 12, 16, 0.84)' }}
              >
                {THEME_ORDER.map((id) => {
                  const active = id === themeId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectTheme(id)}
                      className="py-1.5 px-2 rounded-[7px] text-[11px] font-bold transition cursor-pointer"
                      style={{
                        backgroundColor: active ? CONKY_THEMES[id].color1 : 'transparent',
                        color: active ? '#06121a' : '#8b949e',
                      }}
                    >
                      {CONKY_THEMES[id].label.split(' ')[0]}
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
            />
            <button
              type="button"
              onClick={() => setSweepTrigger((n) => n + 1)}
              className="px-4 py-1.5 rounded-lg text-xs font-bold border border-[#3A2E1F] bg-[#1C150C] text-[#D99A2B] hover:bg-[#2a2013] transition cursor-pointer"
            >
              Repetir Varredura Self-Test (Startup Sweep)
            </button>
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
          />
        )}
      </main>
    </div>
  );
};

export default App;
