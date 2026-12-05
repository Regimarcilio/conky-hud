import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs/promises';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import type {
  BtcData,
  CpuCoreSample,
  DiskMount,
  ProcessEntry,
  TelemetryData,
  WeatherData,
} from './src/types.ts';

const execFileAsync = promisify(execFile);

const PORT = 3000;
const HOST = '0.0.0.0';

interface CpuRaw {
  idle: number;
  total: number;
}

let prevCpuMap: Record<string, CpuRaw> = {};
let prevNetSample: {
  iface: string;
  rxBytes: number;
  txBytes: number;
  at: number;
} | null = null;

function formatShortBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0B';
  const units = ['B', 'K', 'M', 'G', 'T'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return val >= 10 || idx === 0
    ? `${Math.round(val)}${units[idx]}`
    : `${val.toFixed(1)}${units[idx]}`;
}

function formatShortUptime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (days > 0) return `${days}d ${hrs % 24}h`;
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  return `${Math.max(1, mins)}m`;
}

async function readCpuStats(): Promise<{
  totalUsage: number;
  cores: CpuCoreSample[];
}> {
  try {
    const raw = await fs.readFile('/proc/stat', 'utf8');
    const lines = raw.split('\n').filter((l) => /^cpu\d*\s/.test(l));
    const nextMap: Record<string, CpuRaw> = {};
    const usages: Record<string, number> = {};

    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      const key = parts[0];
      const nums = parts.slice(1).map((n) => Number(n) || 0);
      const idle = (nums[3] || 0) + (nums[4] || 0);
      const total = nums.reduce((acc, v) => acc + v, 0);
      nextMap[key] = { idle, total };

      const prev = prevCpuMap[key];
      if (prev && total > prev.total) {
        const diffTotal = total - prev.total;
        const diffIdle = idle - prev.idle;
        const pct = Math.max(0, Math.min(100, Math.round(((diffTotal - diffIdle) / diffTotal) * 100)));
        usages[key] = pct;
      } else {
        const pct = total > 0 ? Math.round(((total - idle) / total) * 100) : 12;
        usages[key] = Math.max(0, Math.min(100, pct));
      }
    }

    prevCpuMap = nextMap;

    const totalUsage = usages['cpu'] ?? 15;
    const coreKeys = Object.keys(usages)
      .filter((k) => /^cpu\d+$/.test(k))
      .slice(0, 4);

    const hwmonTemps = await readThermalTemps();
    const cores: CpuCoreSample[] = (coreKeys.length > 0 ? coreKeys : ['cpu0', 'cpu1']).map((k, idx) => {
      const u = usages[k] ?? totalUsage;
      const baseTemp = hwmonTemps[idx] ?? Math.round(33 + u * 0.34);
      return {
        id: `C${idx}`,
        usage: u,
        tempC: baseTemp,
      };
    });

    return { totalUsage, cores };
  } catch {
    const load = os.loadavg()[0] || 0.3;
    const cpus = os.cpus();
    const est = Math.min(98, Math.max(4, Math.round((load / Math.max(1, cpus.length)) * 100)));
    return {
      totalUsage: est,
      cores: cpus.slice(0, 2).map((_, idx) => ({
        id: `C${idx}`,
        usage: Math.min(100, Math.max(2, est + (idx === 0 ? -3 : 4))),
        tempC: Math.round(34 + est * 0.3),
      })),
    };
  }
}

async function readThermalTemps(): Promise<number[]> {
  const temps: number[] = [];
  try {
    const entries = await fs.readdir('/sys/class/thermal');
    for (const entry of entries) {
      if (!entry.startsWith('thermal_zone')) continue;
      try {
        const raw = await fs.readFile(`/sys/class/thermal/${entry}/temp`, 'utf8');
        const milli = Number(raw.trim());
        if (milli > 1000 && milli < 120000) {
          temps.push(Math.round(milli / 1000));
        }
      } catch {
        // ignore unreadable zone
      }
    }
  } catch {
    // thermal_zone not exposed in container
  }
  return temps;
}

async function readMemoryInfo() {
  try {
    const raw = await fs.readFile('/proc/meminfo', 'utf8');
    const map: Record<string, number> = {};
    for (const line of raw.split('\n')) {
      const match = /^([^:]+):\s+(\d+)/.exec(line);
      if (match) {
        map[match[1]] = Number(match[2]) * 1024;
      }
    }
    const total = map['MemTotal'] || os.totalmem();
    const avail = map['MemAvailable'] ?? map['MemFree'] ?? os.freemem();
    const used = Math.max(0, total - avail);
    const swapTotal = map['SwapTotal'] || 0;
    const swapFree = map['SwapFree'] || 0;
    const swapUsed = Math.max(0, swapTotal - swapFree);

    return {
      memPercent: total > 0 ? Math.round((used / total) * 100) : 0,
      memUsed: formatShortBytes(used),
      memTotal: formatShortBytes(total),
      memFree: formatShortBytes(avail),
      swapPercent: swapTotal > 0 ? Math.round((swapUsed / swapTotal) * 100) : 0,
      swapUsed: formatShortBytes(swapUsed),
      swapTotal: formatShortBytes(swapTotal),
    };
  } catch {
    const total = os.totalmem();
    const free = os.freemem();
    const used = Math.max(0, total - free);
    return {
      memPercent: total > 0 ? Math.round((used / total) * 100) : 0,
      memUsed: formatShortBytes(used),
      memTotal: formatShortBytes(total),
      memFree: formatShortBytes(free),
      swapPercent: 0,
      swapUsed: '0B',
      swapTotal: '0B',
    };
  }
}

async function readDiskMounts(): Promise<DiskMount[]> {
  try {
    const { stdout } = await execFileAsync('df', ['-kP', '/', '/home'], { timeout: 1500 });
    const lines = stdout.trim().split('\n').slice(1);
    const seen = new Set<string>();
    const mounts: DiskMount[] = [];

    for (const line of lines) {
      const cols = line.trim().split(/\s+/);
      if (cols.length < 6) continue;
      const totalKb = Number(cols[1]) || 0;
      const usedKb = Number(cols[2]) || 0;
      const availKb = Number(cols[3]) || 0;
      const pctStr = cols[4].replace('%', '');
      const mount = cols[5];
      if (seen.has(mount)) continue;
      seen.add(mount);
      mounts.push({
        mount,
        usedStr: formatShortBytes(usedKb * 1024),
        sizeStr: formatShortBytes(totalKb * 1024),
        freeStr: formatShortBytes(availKb * 1024),
        percent: Number(pctStr) || 0,
      });
    }

    if (mounts.length === 1 && mounts[0].mount === '/') {
      mounts.push({ ...mounts[0], mount: '/home' });
    }
    return mounts;
  } catch {
    return [
      { mount: '/', usedStr: '12G', sizeStr: '64G', freeStr: '52G', percent: 19 },
      { mount: '/home', usedStr: '4G', sizeStr: '64G', freeStr: '60G', percent: 6 },
    ];
  }
}

async function readNetworkStats() {
  const ifaces = os.networkInterfaces();
  let activeIface = 'eth0';
  let ip = '127.0.0.1';

  for (const [name, addrs] of Object.entries(ifaces)) {
    if (!addrs || name === 'lo') continue;
    const v4 = addrs.find((a) => a.family === 'IPv4' && !a.internal);
    if (v4) {
      activeIface = name;
      ip = v4.address;
      break;
    }
  }

  try {
    const raw = await fs.readFile('/proc/net/dev', 'utf8');
    const lines = raw.split('\n').slice(2);
    let rxBytes = 0;
    let txBytes = 0;
    let found = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const [ifacePart, statsPart] = trimmed.split(':');
      if (!statsPart) continue;
      const name = ifacePart.trim();
      if (name === 'lo') continue;
      if (name === activeIface || !found) {
        const nums = statsPart.trim().split(/\s+/).map((n) => Number(n) || 0);
        rxBytes = nums[0] || 0;
        txBytes = nums[8] || 0;
        if (name === activeIface) {
          found = true;
          break;
        }
      }
    }

    const now = Date.now();
    let downKbps = 0;
    let upKbps = 0;
    if (prevNetSample && prevNetSample.iface === activeIface && now > prevNetSample.at) {
      const dtSec = (now - prevNetSample.at) / 1000;
      downKbps = Math.max(0, Number((((rxBytes - prevNetSample.rxBytes) / 1024) / dtSec).toFixed(1)));
      upKbps = Math.max(0, Number((((txBytes - prevNetSample.txBytes) / 1024) / dtSec).toFixed(1)));
    }
    prevNetSample = { iface: activeIface, rxBytes, txBytes, at: now };

    return {
      iface: activeIface,
      ip,
      ssid: activeIface.startsWith('wl') ? 'WiFi-Uplink' : 'Container-NIC',
      up: ip !== '127.0.0.1',
      downKbps,
      upKbps,
      totalDown: formatShortBytes(rxBytes),
      totalUp: formatShortBytes(txBytes),
    };
  } catch {
    return {
      iface: activeIface,
      ip,
      ssid: 'Container-NIC',
      up: ip !== '127.0.0.1',
      downKbps: 0,
      upKbps: 0,
      totalDown: '0B',
      totalUp: '0B',
    };
  }
}

async function readTopProcesses(): Promise<{
  topCpu: ProcessEntry[];
  topMem: ProcessEntry[];
}> {
  const parsePs = (stdout: string): ProcessEntry[] =>
    stdout
      .trim()
      .split('\n')
      .slice(1, 4)
      .map((line) => {
        const parts = line.trim().split(/\s+/);
        return {
          pid: Number(parts[0]) || 0,
          name: parts[1] || 'node',
          cpu: Number(parts[2]) || 0,
          mem: Number(parts[3]) || 0,
        };
      })
      .filter((p) => p.pid > 0);

  try {
    const [cpuRes, memRes] = await Promise.all([
      execFileAsync('ps', ['-eo', 'pid,comm,%cpu,%mem', '--sort=-%cpu'], { timeout: 1500 }),
      execFileAsync('ps', ['-eo', 'pid,comm,%cpu,%mem', '--sort=-%mem'], { timeout: 1500 }),
    ]);
    return {
      topCpu: parsePs(cpuRes.stdout),
      topMem: parsePs(memRes.stdout),
    };
  } catch {
    return {
      topCpu: [{ pid: process.pid, name: 'node', cpu: 1.4, mem: 1.8 }],
      topMem: [{ pid: process.pid, name: 'node', cpu: 1.4, mem: 1.8 }],
    };
  }
}

async function collectTelemetry(): Promise<TelemetryData> {
  const [cpuStats, memInfo, disks, net, procs] = await Promise.all([
    readCpuStats(),
    readMemoryInfo(),
    readDiskMounts(),
    readNetworkStats(),
    readTopProcesses(),
  ]);

  const loads = os.loadavg();
  const cpus = os.cpus();
  const speedMhz = cpus[0]?.speed || 2400;

  let user = 'project';
  try {
    user = os.userInfo().username || 'project';
  } catch {
    user = process.env.USER || 'project';
  }

  return {
    timestamp: Date.now(),
    hostname: os.hostname(),
    kernel: os.release().split('-').slice(0, 2).join('-'),
    uptimeShort: formatShortUptime(os.uptime()),
    loadAvg: [loads[0].toFixed(2), loads[1].toFixed(2), loads[2].toFixed(2)],
    user,
    cpuTotal: cpuStats.totalUsage,
    cpuFreqGhz: (speedMhz / 1000).toFixed(2),
    cores: cpuStats.cores,
    memPercent: memInfo.memPercent,
    memUsed: memInfo.memUsed,
    memTotal: memInfo.memTotal,
    memFree: memInfo.memFree,
    swapPercent: memInfo.swapPercent,
    swapUsed: memInfo.swapUsed,
    swapTotal: memInfo.swapTotal,
    disks,
    net,
    topCpu: procs.topCpu,
    topMem: procs.topMem,
  };
}

// ===== BTC Cache (mirrors scripts/btc.sh) =====
let btcCache: BtcData = {
  priceUsd: null,
  change24h: null,
  formatted: '$---',
  updatedAt: 0,
  source: 'fallback',
};
const BTC_CACHE_MS = 60_000;

async function fetchBtcPrice(force = false): Promise<BtcData> {
  const now = Date.now();
  if (!force && btcCache.priceUsd !== null && now - btcCache.updatedAt < BTC_CACHE_MS) {
    return { ...btcCache, source: 'cache' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true',
      { signal: controller.signal, headers: { Accept: 'application/json' } },
    );
    clearTimeout(timer);
    if (resp.ok) {
      const data = (await resp.json()) as {
        bitcoin?: { usd?: number; usd_24h_change?: number };
      };
      const usd = data?.bitcoin?.usd;
      const change = data?.bitcoin?.usd_24h_change;
      if (typeof usd === 'number' && Number.isFinite(usd)) {
        const rounded = Math.round(usd);
        btcCache = {
          priceUsd: rounded,
          change24h: typeof change === 'number' && Number.isFinite(change) ? Number(change.toFixed(2)) : null,
          formatted: `$${rounded.toLocaleString('en-US')}`,
          updatedAt: now,
          source: 'coingecko',
        };
        return btcCache;
      }
    }
  } catch {
    // fallback to stale cache if present
  }
  if (btcCache.priceUsd !== null) {
    return { ...btcCache, source: 'cache' };
  }
  return btcCache;
}

// ===== Weather Cache (mirrors scripts/weather.sh + weather-icon.sh + weather-desc.sh) =====
const WEATHER_DESC_PT: Record<string, string> = {
  '113': 'Céu limpo',
  '116': 'Parcialmente nublado',
  '119': 'Nublado',
  '122': 'Encoberto',
  '143': 'Névoa',
  '248': 'Nevoeiro',
  '260': 'Nevoeiro',
  '176': 'Pancadas leves',
  '263': 'Pancadas leves',
  '266': 'Chuva leve',
  '293': 'Chuva leve',
  '296': 'Chuva leve',
  '299': 'Chuva leve',
  '353': 'Pancadas',
  '356': 'Pancadas',
  '302': 'Chuva forte',
  '308': 'Chuva forte',
  '359': 'Chuva forte',
  '200': 'Trovoada',
  '386': 'Trovoada',
  '227': 'Neve',
  '230': 'Neve',
  '281': 'Granizo',
  '282': 'Granizo',
  '311': 'Granizo',
  '314': 'Granizo',
  '377': 'Granizo',
  '362': 'Chuva congelante',
  '365': 'Chuva congelante',
  '374': 'Chuva congelante',
};

function weatherIconForCode(code: string): string {
  const hour = new Date().getHours();
  const isDay = hour >= 6 && hour < 18;
  if (code === '113') return isDay ? '☀' : '☾';
  if (code === '116') return isDay ? '⛅' : '☁';
  if (code === '119' || code === '122') return '☁';
  if (code === '143' || code === '248' || code === '260') return '≈';
  if (['176', '263', '266', '293', '296', '299', '353', '356', '302', '308', '359'].includes(code)) return '☂';
  if (code === '200' || code === '386') return '⚡';
  if (['227', '230', '281', '282', '311', '314', '317', '320', '323', '326', '329', '332', '335', '338', '350', '362', '365', '368', '371', '374', '377'].includes(code)) return '❄';
  return '☁';
}

function weatherDescForCode(code: string, fallbackDesc?: string): string {
  if (WEATHER_DESC_PT[code]) return WEATHER_DESC_PT[code];
  if (['317', '320', '323', '326', '329', '332', '335', '338', '350', '368', '371'].includes(code)) {
    return 'Neve/Granizo';
  }
  return fallbackDesc || '—';
}

const weatherCache = new Map<string, WeatherData>();
const WEATHER_CACHE_MS = 30 * 60_000;
let geoCache: { city: string; updatedAt: number } | null = null;
const GEO_CACHE_MS = 7 * 24 * 60 * 60_000;

async function detectCityFromIp(): Promise<string> {
  if (geoCache && Date.now() - geoCache.updatedAt < GEO_CACHE_MS) {
    return geoCache.city;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const resp = await fetch('http://ip-api.com/json/?fields=status,city', {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (resp.ok) {
      const json = (await resp.json()) as { status?: string; city?: string };
      if (json.status === 'success' && json.city) {
        geoCache = { city: json.city, updatedAt: Date.now() };
        return json.city;
      }
    }
  } catch {
    // ignore geo failure
  }
  return 'Joinville';
}

function formatPtDayShort(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
}

async function fetchWeather(cityInput?: string, force = false): Promise<WeatherData> {
  const city = (cityInput || 'Joinville').trim() || 'Joinville';
  const cacheKey = city.toLowerCase();
  const cached = weatherCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.updatedAt < WEATHER_CACHE_MS && cached.status === 'ok') {
    return cached;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(
      `https://wttr.in/${encodeURIComponent(city)}?format=j1`,
      { signal: controller.signal, headers: { Accept: 'application/json' } },
    );
    clearTimeout(timer);
    if (resp.ok) {
      const json = (await resp.json()) as {
        current_condition?: Array<{
          temp_C?: string;
          FeelsLikeC?: string;
          humidity?: string;
          windspeedKmph?: string;
          weatherCode?: string;
          weatherDesc?: Array<{ value?: string }>;
        }>;
        weather?: Array<{
          maxtempC?: string;
          mintempC?: string;
          hourly?: Array<{ weatherCode?: string }>;
        }>;
      };
      const cur = json.current_condition?.[0];
      const days = json.weather || [];
      if (cur && days.length > 0) {
        const curCode = cur.weatherCode || '';
        const parsed: WeatherData = {
          city,
          tempC: cur.temp_C || '--',
          feelsLikeC: cur.FeelsLikeC || '--',
          desc: weatherDescForCode(curCode, cur.weatherDesc?.[0]?.value),
          icon: weatherIconForCode(curCode),
          maxC: days[0]?.maxtempC || '--',
          minC: days[0]?.mintempC || '--',
          humidity: cur.humidity || '--',
          windKmph: cur.windspeedKmph || '--',
          forecast: [1, 2].map((idx) => {
            const d = days[idx];
            const code = d?.hourly?.[4]?.weatherCode || '';
            return {
              dayLabel: formatPtDayShort(idx),
              icon: weatherIconForCode(code),
              maxC: d?.maxtempC || '--',
              minC: d?.mintempC || '--',
            };
          }),
          status: 'ok',
          updatedAt: Date.now(),
        };
        weatherCache.set(cacheKey, parsed);
        return parsed;
      }
    }
  } catch {
    // offline fallback
  }

  if (cached) return cached;
  return {
    city,
    tempC: '--',
    feelsLikeC: '--',
    desc: 'Offline',
    icon: '☁',
    maxC: '--',
    minC: '--',
    humidity: '--',
    windKmph: '--',
    forecast: [
      { dayLabel: formatPtDayShort(1), icon: '☁', maxC: '--', minC: '--' },
      { dayLabel: formatPtDayShort(2), icon: '☁', maxC: '--', minC: '--' },
    ],
    status: 'offline',
    updatedAt: Date.now(),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  app.get('/api/telemetry', async (_req: Request, res: Response) => {
    const data = await collectTelemetry();
    res.json(data);
  });

  app.get('/api/stream', (req: Request, res: Response) => {
    const rawInterval = Number(req.query.interval);
    const intervalMs = Number.isFinite(rawInterval)
      ? Math.min(5000, Math.max(400, rawInterval))
      : 1000;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let closed = false;
    const sendTick = async () => {
      if (closed) return;
      try {
        const data = await collectTelemetry();
        if (!closed) {
          res.write(`data: ${JSON.stringify(data)}\n\n`);
        }
      } catch {
        // ignore transient error
      }
    };

    void sendTick();
    const timer = setInterval(() => {
      void sendTick();
    }, intervalMs);

    req.on('close', () => {
      closed = true;
      clearInterval(timer);
    });
  });

  app.get('/api/btc', async (req: Request, res: Response) => {
    const force = req.query.force === '1';
    const data = await fetchBtcPrice(force);
    res.json(data);
  });

  app.get('/api/geo', async (_req: Request, res: Response) => {
    const city = await detectCityFromIp();
    res.json({ city });
  });

  app.get('/api/weather', async (req: Request, res: Response) => {
    const city = typeof req.query.city === 'string' ? req.query.city : undefined;
    const force = req.query.force === '1';
    const data = await fetchWeather(city, force);
    res.json(data);
  });

  if (process.env.NODE_ENV !== 'production') {
    const viteReady = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: { middlewareMode: true, hmr: false },
        appType: 'spa',
      }),
    );

    app.use(async (req, res, next) => {
      try {
        const vite = await viteReady;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[conky-hud] listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[conky-hud] failed to start server:', err);
  process.exit(1);
});
