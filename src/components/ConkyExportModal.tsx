import React, { useMemo, useState } from 'react';
import type { ThemeId } from '../types';
import { CONKY_THEMES } from '../themes';
import type { ScreenLayout } from '../utils/screenLayout';

interface ConkyExportModalProps {
  open: boolean;
  onClose: () => void;
  themeId: ThemeId;
  iface: string;
  intervalMs: number;
  screenLayout: ScreenLayout;
}

export const ConkyExportModal: React.FC<ConkyExportModalProps> = ({
  open,
  onClose,
  themeId,
  iface,
  intervalMs,
  screenLayout,
}) => {
  const [tab, setTab] = useState<'conf' | 'script'>('conf');
  const [copied, setCopied] = useState(false);
  const t = CONKY_THEMES[themeId];
  const { screenW, screenH, conky } = screenLayout;

  const confText = useMemo(() => {
    const updateInterval = (intervalMs / 1000).toFixed(1).replace(/\.0$/, '');
    const ownBg =
      themeId === 'kraft'
        ? "own_window_transparent = false,\n    own_window_colour = '1C150C',"
        : 'own_window_transparent = true,';
    const ifaceName = iface || 'wlan0';

    return `-- ${t.label} ${t.version} — auto-dimensionado para ${screenW}x${screenH}
-- Interface detectada: ${ifaceName}
conky.config = {
    alignment = 'top_right',
    gap_x = ${conky.gapX},
    gap_y = ${conky.gapY},
    minimum_width = ${conky.minWidth},
    maximum_width = ${conky.maxWidth},
    own_window = true,
    own_window_class = 'Conky',
    own_window_type = 'desktop',
    ${ownBg}
    own_window_argb_visual = true,
    own_window_hints = 'undecorated,below,sticky,skip_taskbar,skip_pager',
    double_buffer = true,
    use_xft = true,
    font = 'Hack Nerd Font:size=${conky.fontSize}',
    update_interval = ${updateInterval},
    cpu_avg_samples = 2,
    net_avg_samples = 2,
    no_buffers = true,
    background = true,
    short_units = true,
    pad_percents = 2,
    default_color = '${t.defaultColor}',
    color0 = '${t.color0}',
    color1 = '${t.color1}',
    color2 = '${t.color2}',
    color3 = '${t.color3}',
    color4 = '${t.color4}',
    color5 = '${t.color5}',
    color6 = '${t.color6}',
}

conky.text = [[
\${font Hack Nerd Font:size=${Math.round(conky.fontSize * 2.2)}:bold}\${color1}\${alignr}\${time %H:%M:%S}\$font\$color
\${font Hack Nerd Font:size=${conky.fontSize}}\${color3}\${alignr}\${time %A, %d/%m/%Y}\$font\$color
\${color ${t.hrColor}}\${stippled_hr 1}\$color
\${color1}${t.sections.system}\$color \${color ${t.hrColor}}\${stippled_hr 1}\$color
\${color4}Kernel:\${color} \${kernel}\${alignr}\${color4}Up:\${color} \${uptime_short}
\${color4}Load:\${color} \${loadavg 1} \${loadavg 2} \${loadavg 3}\${alignr}\${user_names}
\${color1}${t.sections.cpu}\$color \${color ${t.hrColor}}\${stippled_hr 1}\$color
\${color4}TOTAL\${goto 90}\${color} \${cpu cpu0}%\${alignr}\${color4}\${freq_g}GHz\$color
\${color0}\${cpubar cpu0 6,${conky.barWidth}}\$color
\${color4}C0\${goto 60}\${color} \${cpu cpu1}% \${color0}\${cpubar cpu1 5,${conky.coreBarWidth}}\${alignr}\${color}\${hwmon 1 temp 2}°C\$color
\${color4}C1\${goto 60}\${color} \${cpu cpu2}% \${color0}\${cpubar cpu2 5,${conky.coreBarWidth}}\${alignr}\${color}\${hwmon 1 temp 3}°C\$color
\${color1}${t.sections.mem}\$color \${color ${t.hrColor}}\${stippled_hr 1}\$color
\${color4}RAM\${goto 90}\${color} \${memperc}% \${color4}\${mem}/\${memmax}\${alignr}\${color}\${memeasyfree} free\$color
\${color2}\${membar 6,${conky.barWidth}}\$color
\${color1}${t.sections.disk}\$color \${color ${t.hrColor}}\${stippled_hr 1}\$color
\${color4}/ root \${fs_used_perc /}%\${alignr}\${color}\${fs_used /}/\${fs_size /}\$color
\${color2}\${fs_bar 5,${conky.barWidth} /}\$color
\${color1}${t.sections.net} ${ifaceName}\$color \${color ${t.hrColor}}\${stippled_hr 1}\$color
\${if_up ${ifaceName}}\${color4}IP:\${color} \${addr ${ifaceName}}\${alignr}\${color4}▼\${color} \${downspeedf ${ifaceName}} \${color4}▲\${color} \${upspeedf ${ifaceName}}
\${color0}\${downspeedgraph ${ifaceName} 20,${conky.graphWidth}} \${color1}\${upspeedgraph ${ifaceName} 20,${conky.graphWidth}}\$color\${endif}
]]`;
  }, [themeId, iface, intervalMs, t, screenW, screenH, conky]);

  const scriptText = useMemo(() => {
    const ifaceName = iface || 'auto';
    return `#!/usr/bin/env bash
# start-conky.sh — Detecta resolução da tela e interface de rede automaticamente
set -euo pipefail

TEMPLATE="\${HOME}/.config/conky/conky.conf"
OUT="/tmp/conky.generated.conf"

# 1. Auto-detecção da resolução do monitor principal (xrandr / xdpyinfo)
RES=$(xrandr --current 2>/dev/null | awk '/ primary / {for(i=1;i<=NF;i++) if($i ~ /^[0-9]+x[0-9]+\\+/) {split($i,a,"+"); print a[1]; exit}}')
if [[ -z "\${RES:-}" ]]; then
  RES=$(xdpyinfo 2>/dev/null | awk '/dimensions:/ {print $2; exit}')
fi
SCREEN_W="\${RES%x*}"; SCREEN_W="\${SCREEN_W:-1360}"
SCREEN_H="\${RES#*x}"; SCREEN_H="\${SCREEN_H:-768}"

# 2. Cálculo proporcional para qualquer monitor (HD, Full HD, QHD, 4K)
HUD_W=$(( SCREEN_W * 235 / 1000 ))
(( HUD_W < 300 )) && HUD_W=300
(( HUD_W > 460 )) && HUD_W=460
HUD_MAX=$(( HUD_W + 15 ))
GAP_X=$(( SCREEN_W * 9 / 1000 ))
(( GAP_X < 10 )) && GAP_X=10
GAP_Y=$(( SCREEN_H * 36 / 1000 ))
(( GAP_Y < 24 )) && GAP_Y=24
BAR_W=$(( HUD_W - 20 ))
GRAPH_W=$(( (BAR_W - 16) / 2 ))
FONT_SZ=9
(( SCREEN_W >= 1800 )) && FONT_SZ=10
(( SCREEN_W >= 2400 )) && FONT_SZ=11

# 3. Auto-detecção da interface de rede ativa
IFACE="${ifaceName}"
if [[ "$IFACE" == "auto" ]]; then
  IFACE=$(ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="dev") {print $(i+1); exit}}')
  IFACE="\${IFACE:-wlan0}"
fi

# 4. Gera /tmp/conky.generated.conf adaptado à tela
sed -E \\
  -e "s/minimum_width = [0-9]+/minimum_width = \${HUD_W}/" \\
  -e "s/maximum_width = [0-9]+/maximum_width = \${HUD_MAX}/" \\
  -e "s/gap_x = [0-9]+/gap_x = \${GAP_X}/" \\
  -e "s/gap_y = [0-9]+/gap_y = \${GAP_Y}/" \\
  -e "s/Hack Nerd Font:size=[0-9]+/Hack Nerd Font:size=\${FONT_SZ}/" \\
  -e "s/(cpubar cpu0 [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
  -e "s/(membar [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
  -e "s/(fs_bar [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
  -e "s/(downspeedgraph [^ ]+ [0-9]+,)[0-9]+/\\1\${GRAPH_W}/g" \\
  -e "s/(upspeedgraph [^ ]+ [0-9]+,)[0-9]+/\\1\${GRAPH_W}/g" \\
  -e "s/__IFACE__/\${IFACE}/g" \\
  "$TEMPLATE" > "$OUT"

pkill -x conky || true
exec conky -c "$OUT"
`;
  }, [iface]);

  if (!open) return null;

  const activeText = tab === 'conf' ? confText : scriptText;
  const downloadFilename = tab === 'conf' ? `conky-${themeId}.conf` : 'start-conky.sh';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[#3A2E1F] bg-[#14110D] text-[#E8DCC3] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#3A2E1F]">
          <div>
            <h2 className="text-sm font-bold text-[#D99A2B]">
              Exportar Conky Auto-Dimensionado ({screenW}×{screenH})
            </h2>
            <p className="text-[11px] text-[#8C7B5D]">
              Largura HUD {conky.minWidth}px · Barra {conky.barWidth}px · Fonte {conky.fontSize}pt ·
              Gap {conky.gapX}×{conky.gapY}px
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded text-xs border border-[#3A2E1F] hover:bg-white/10 cursor-pointer"
          >
            Fechar
          </button>
        </div>

        <div className="flex gap-1 px-4 pt-3 bg-[#0D0A07] border-b border-[#3A2E1F]">
          <button
            type="button"
            onClick={() => setTab('conf')}
            className={`px-3 py-1.5 text-xs font-bold rounded-t-md cursor-pointer ${
              tab === 'conf'
                ? 'bg-[#1C150C] text-[#D99A2B] border border-b-0 border-[#3A2E1F]'
                : 'text-[#8C7B5D] hover:text-[#E8DCC3]'
            }`}
          >
            conky-{themeId}.conf ({screenW}×{screenH})
          </button>
          <button
            type="button"
            onClick={() => setTab('script')}
            className={`px-3 py-1.5 text-xs font-bold rounded-t-md cursor-pointer ${
              tab === 'script'
                ? 'bg-[#1C150C] text-[#D99A2B] border border-b-0 border-[#3A2E1F]'
                : 'text-[#8C7B5D] hover:text-[#E8DCC3]'
            }`}
          >
            start-conky.sh (auto xrandr)
          </button>
        </div>

        <pre className="p-4 text-[11px] leading-relaxed overflow-auto max-h-[55vh] bg-[#0D0A07] text-[#E8DCC3]">
          <code>{activeText}</code>
        </pre>

        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[#3A2E1F]">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-[#3A2E1F] hover:bg-white/10 cursor-pointer"
          >
            {copied ? 'Copiado!' : 'Copiar'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#D99A2B] text-[#1C150C] hover:opacity-90 cursor-pointer"
          >
            Baixar {downloadFilename}
          </button>
        </div>
      </div>
    </div>
  );
};
