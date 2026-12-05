import React, { useMemo, useState } from 'react';
import type { HudMode, ThemeId } from '../types';
import { CONKY_THEMES } from '../themes';
import type { ScreenLayout } from '../utils/screenLayout';
import {
  generateInstallScript,
  generateStartScript,
  generateThemeConf,
} from '../utils/conkyGenerator';

interface ConkyExportModalProps {
  open: boolean;
  onClose: () => void;
  mode: HudMode;
  themeId: ThemeId;
  iface: string;
  intervalMs: number;
  city: string;
  screenLayout: ScreenLayout;
}

export const ConkyExportModal: React.FC<ConkyExportModalProps> = ({
  open,
  onClose,
  mode,
  themeId,
  intervalMs,
  city,
  screenLayout,
}) => {
  const [tab, setTab] = useState<'install' | 'conf' | 'script' | 'local'>('install');
  const [copied, setCopied] = useState(false);
  const t = CONKY_THEMES[themeId];
  const { screenW, screenH } = screenLayout;

  const confText = useMemo(
    () => generateThemeConf(themeId, screenLayout, intervalMs, city),
    [themeId, screenLayout, intervalMs, city],
  );

  const scriptText = useMemo(() => generateStartScript(), []);

  const installScriptText = useMemo(
    () => generateInstallScript(mode, themeId, screenLayout, intervalMs, city),
    [mode, themeId, screenLayout, intervalMs, city],
  );

  const localWebText = useMemo(
    () => `# Rodar exatamente este Painel Web (React + Node.js) em modo App no seu PC:
# 1. Baixe o código do projeto (ou faça git clone) e entre na pasta
npm install
npm run build
NODE_ENV=production node server.ts &

# 2. Abra como janela limpa de desktop (sem barra de navegador):
google-chrome --app=http://localhost:3000 || chromium --app=http://localhost:3000`,
    [],
  );

  if (!open) return null;

  const activeText =
    tab === 'install'
      ? installScriptText
      : tab === 'conf'
        ? confText
        : tab === 'script'
          ? scriptText
          : localWebText;

  const downloadFilename =
    tab === 'install'
      ? 'install-conky-hud.sh'
      : tab === 'conf'
        ? `conky-${themeId}.conf`
        : tab === 'script'
          ? 'start-conky.sh'
          : 'run-web-hud.sh';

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
        className="w-full max-w-3xl rounded-xl border border-[#3A2E1F] bg-[#14110D] text-[#E8DCC3] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#3A2E1F]">
          <div>
            <h2 className="text-sm font-bold text-[#D99A2B]">
              Instalar no PC — {t.label} · {screenW}×{screenH}
            </h2>
            <p className="text-[11px] text-[#8C7B5D]">
              Inclui os 6 temas, Cluster analógico, 4 Blocos, clima ({city}), BTC e detecção automática de tela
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

        <div className="flex flex-wrap gap-1 px-4 pt-3 bg-[#0D0A07] border-b border-[#3A2E1F]">
          {(
            [
              ['install', 'install-conky-hud.sh (Conky completo)'],
              ['conf', `conky-${themeId}.conf`],
              ['script', 'start-conky.sh (auto xrandr)'],
              ['local', 'Rodar HUD Web no PC'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 text-xs font-bold rounded-t-md cursor-pointer ${
                tab === key
                  ? 'bg-[#1C150C] text-[#D99A2B] border border-b-0 border-[#3A2E1F]'
                  : 'text-[#8C7B5D] hover:text-[#E8DCC3]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <pre className="p-4 text-[11px] leading-relaxed overflow-auto max-h-[55vh] bg-[#0D0A07] text-[#E8DCC3]">
          <code>{activeText}</code>
        </pre>

        <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-[#3A2E1F]">
          <span className="text-[11px] text-[#8C7B5D]">
            {tab === 'install'
              ? 'Execute no terminal: bash ~/Downloads/install-conky-hud.sh'
              : tab === 'local'
                ? 'Executa esta interface Web localmente na porta 3000'
                : 'Troca de tema/modo: ~/.config/conky/scripts/theme-switch.sh'}
          </span>
          <div className="flex items-center gap-2">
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
    </div>
  );
};
