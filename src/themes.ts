import type { ThemeId } from './types';

export interface ConkyThemeSpec {
  id: ThemeId;
  label: string;
  version: string;
  subtitle: string;
  isLight: boolean;
  panelBg: string;
  panelBorder: string;
  defaultColor: string; // main text
  color0: string;       // primary bar / download graph
  color1: string;       // titles / clock / upload graph
  color2: string;       // secondary bar / BTC / top cpu
  color3: string;       // date / warm highlight
  color4: string;       // muted labels
  color5: string;       // accent alt
  color6: string;       // alert / stamp
  hrColor: string;
  graphBg: string;
  barRadius: string;
  barHeight: number;
  fontFamily: string;
  clockShadow?: string;
  sections: {
    system: string;
    cpu: string;
    mem: string;
    disk: string;
    net: string;
    top: string;
    btc: string;
    weather?: string;
  };
  footerTag: string;
}

export const CONKY_THEMES: Record<ThemeId, ConkyThemeSpec> = {
  kraft: {
    id: 'kraft',
    label: 'Kraft 1974',
    version: 'v3.3.1',
    subtitle: 'papel de arquivo · âmbar de válvula · zero neon',
    isLight: false,
    panelBg: '#1C150C',
    panelBorder: '#3A2E1F',
    defaultColor: '#E8DCC3',
    color0: '#D99A2B',
    color1: '#D99A2B',
    color2: '#A66A2C',
    color3: '#D9A441',
    color4: '#8C7B5D',
    color5: '#A66A2C',
    color6: '#C75B39',
    hrColor: '#3A2E1F',
    graphBg: '#241C10',
    barRadius: '0px',
    barHeight: 7,
    fontFamily: "'Courier Prime', 'Courier New', monospace",
    clockShadow: '0 0 8px rgba(217, 154, 43, 0.35)',
    sections: {
      system: '[ SISTEMA ]',
      cpu: '[ CPU · NÚCLEOS ]',
      mem: '[ MEMÓRIA ]',
      disk: '[ DISCOS ]',
      net: '[ LINHA · REDE ]',
      top: '[ OCORRÊNCIAS ]',
      weather: '[ TEMPO',
      btc: '[ CÂMBIO · BTC ]',
    },
    footerTag: '[ CONFIDENCIAL ]',
  },
  neon: {
    id: 'neon',
    label: 'Neon',
    version: 'v3.0',
    subtitle: 'cyberpunk · cyan #00E5FF + magenta #FF4DF2',
    isLight: false,
    panelBg: 'rgba(13, 17, 23, 0.90)',
    panelBorder: '#1C2333',
    defaultColor: '#E6EDF3',
    color0: '#00E5FF',
    color1: '#FF4DF2',
    color2: '#3DF083',
    color3: '#FFD60A',
    color4: '#8B949E',
    color5: '#FF9E3D',
    color6: '#FF4760',
    hrColor: '#1C2333',
    graphBg: '#0B1018',
    barRadius: '99px',
    barHeight: 6,
    fontFamily: "'JetBrains Mono', monospace",
    sections: {
      system: '◈ SYSTEM',
      cpu: '◈ CPU',
      mem: '◈ MEM',
      disk: '◈ DISK',
      net: '◈ REDE',
      top: '◈ TOP PROCESSOS',
      btc: '◢◤ BITCOIN ◢◤',
    },
    footerTag: 'Linux • HUD • CYBERPUNK HUD v3.0',
  },
  nord: {
    id: 'nord',
    label: 'Nórdica',
    version: 'v3.2',
    subtitle: 'papel linho claro · ardósia & cobre',
    isLight: true,
    panelBg: '#EDE9E3',
    panelBorder: '#D3D0C8',
    defaultColor: '#2B2F33',
    color0: '#4A6572',
    color1: '#4A6572',
    color2: '#B07D4F',
    color3: '#C08A2D',
    color4: '#8A9199',
    color5: '#B07D4F',
    color6: '#A64833',
    hrColor: '#D3D0C8',
    graphBg: '#E2DED6',
    barRadius: '99px',
    barHeight: 4,
    fontFamily: "'JetBrains Mono', monospace",
    sections: {
      system: '◈ SYSTEM',
      cpu: '◈ CPU',
      mem: '◈ MEM',
      disk: '◈ DISK',
      net: '◈ REDE',
      top: '◈ TOP PROCESSOS',
      btc: '◢◤ BITCOIN ◢◤',
    },
    footerTag: 'Linux • HUD • NÉVOA NÓRDICA v3.2',
  },
  paper: {
    id: 'paper',
    label: 'Paper',
    version: 'v3.1-claro',
    subtitle: 'alto contraste claro · azul & roxo',
    isLight: true,
    panelBg: '#F6F8FA',
    panelBorder: '#D0D7DE',
    defaultColor: '#1C2532',
    color0: '#005EC4',
    color1: '#7C2191',
    color2: '#0B7A3E',
    color3: '#8A6100',
    color4: '#5D6774',
    color5: '#C2510C',
    color6: '#CF2233',
    hrColor: '#D0D7DE',
    graphBg: '#EAEFF4',
    barRadius: '4px',
    barHeight: 6,
    fontFamily: "'JetBrains Mono', monospace",
    sections: {
      system: '◈ SYSTEM',
      cpu: '◈ CPU',
      mem: '◈ MEM',
      disk: '◈ DISK',
      net: '◈ REDE',
      top: '◈ TOP PROCESSOS',
      btc: '◢◤ BITCOIN ◢◤',
    },
    footerTag: 'Linux • HUD • PAPER HUD v3.1-claro',
  },
  sage: {
    id: 'sage',
    label: 'Sálvia',
    version: 'v3.4',
    subtitle: 'clareira escura · compacto · zero neon',
    isLight: false,
    panelBg: 'rgba(18, 26, 22, 0.94)',
    panelBorder: '#2A352F',
    defaultColor: '#E3E8DF',
    color0: '#9CAF88',
    color1: '#9CAF88',
    color2: '#D4C5A9',
    color3: '#C9A86A',
    color4: '#7A8B7F',
    color5: '#D4C5A9',
    color6: '#C26D5C',
    hrColor: '#2A352F',
    graphBg: '#0E1411',
    barRadius: '0 8px 8px 0',
    barHeight: 6,
    fontFamily: "'JetBrains Mono', monospace",
    sections: {
      system: '❧ SYSTEM',
      cpu: '❧ CPU · DOIS ANÉIS',
      mem: '❧ SEIVA · MEM',
      disk: '❧ SOLO · DISK',
      net: '❧ VENTO · REDE',
      top: '❧ FAUNA · TOP',
      btc: '❧ BTC ❧',
    },
    footerTag: 'USD · 60s',
  },
  stealth: {
    id: 'stealth',
    label: 'Stealth',
    version: 'v3.1',
    subtitle: 'tático dark · mono gelo + âmbar #FFB000',
    isLight: false,
    panelBg: 'rgba(10, 14, 20, 0.92)',
    panelBorder: '#1A2230',
    defaultColor: '#C2CAD4',
    color0: '#8B98AC',
    color1: '#FFB000',
    color2: '#DDE3EC',
    color3: '#FFB000',
    color4: '#5E6A7A',
    color5: '#8A6D1B',
    color6: '#A63D40',
    hrColor: '#1A2230',
    graphBg: '#0D1219',
    barRadius: '2px',
    barHeight: 6,
    fontFamily: "'JetBrains Mono', monospace",
    sections: {
      system: '▣ GHOST SYSTEM',
      cpu: '▣ CHIP // CPU',
      mem: '▣ MEM ARSENAL',
      disk: '▣ VAULT // DISK',
      net: '▣ UPLINK // REDE',
      top: '▣ HOSTILES // TOP',
      btc: '◢◤ BTC VAULT ◢◤',
    },
    footerTag: 'Linux • HUD • STEALTH DARK v3.1',
  },
};

export const THEME_ORDER: ThemeId[] = ['kraft', 'neon', 'nord', 'paper', 'sage', 'stealth'];
