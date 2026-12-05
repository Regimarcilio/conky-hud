export type ThemeId = 'kraft' | 'neon' | 'nord' | 'paper' | 'sage' | 'stealth';

export type HudMode = 'sidebar' | 'cluster' | 'blocks' | 'compare';

export type WallpaperTone = 'dark' | 'light' | 'kraft';

export interface CpuCoreSample {
  id: string;
  usage: number;
  tempC: number;
}

export interface DiskMount {
  mount: string;
  usedStr: string;
  sizeStr: string;
  freeStr: string;
  percent: number;
}

export interface ProcessEntry {
  pid: number;
  name: string;
  cpu: number;
  mem: number;
}

export interface TelemetryData {
  timestamp: number;
  hostname: string;
  kernel: string;
  uptimeShort: string;
  loadAvg: [string, string, string];
  user: string;
  cpuTotal: number;
  cpuFreqGhz: string;
  cores: CpuCoreSample[];
  memPercent: number;
  memUsed: string;
  memTotal: string;
  memFree: string;
  swapPercent: number;
  swapUsed: string;
  swapTotal: string;
  disks: DiskMount[];
  net: {
    iface: string;
    ip: string;
    ssid: string;
    up: boolean;
    downKbps: number;
    upKbps: number;
    totalDown: string;
    totalUp: string;
  };
  topCpu: ProcessEntry[];
  topMem: ProcessEntry[];
}

export interface BtcData {
  priceUsd: number | null;
  change24h: number | null;
  formatted: string;
  updatedAt: number;
  source: 'coingecko' | 'cache' | 'fallback';
}

export interface WeatherForecastDay {
  dayLabel: string;
  icon: string;
  maxC: string;
  minC: string;
}

export interface WeatherData {
  city: string;
  tempC: string;
  feelsLikeC: string;
  desc: string;
  icon: string;
  maxC: string;
  minC: string;
  humidity: string;
  windKmph: string;
  forecast: WeatherForecastDay[];
  status: 'ok' | 'offline';
  updatedAt: number;
}
