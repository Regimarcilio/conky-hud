import { useEffect, useState } from 'react';

export type ScreenProfile = 'mobile' | 'hd' | 'fhd' | 'qhd';

export interface ScreenLayout {
  screenW: number;
  screenH: number;
  viewportW: number;
  viewportH: number;
  dpr: number;
  profile: ScreenProfile;
  hudWidth: number;
  fontScale: number;
  compact: boolean;
  clusterWidth: number;
  clusterHeight: number;
  gaugeRadius: number;
  gaugeGap: number;
  lcdStripH: number;
  conky: {
    minWidth: number;
    maxWidth: number;
    gapX: number;
    gapY: number;
    barWidth: number;
    coreBarWidth: number;
    graphWidth: number;
    fontSize: number;
    blockWidth: number;
    blockGapsX: [number, number, number, number];
  };
}

export function computeScreenLayout(
  screenW: number,
  screenH: number,
  viewportW: number,
  viewportH: number,
  dpr: number,
): ScreenLayout {
  const refW = Math.max(360, viewportW);
  const effectiveDesktopW = Math.max(800, screenW);
  const effectiveDesktopH = Math.max(600, screenH);

  let profile: ScreenProfile = 'hd';
  if (refW < 640) {
    profile = 'mobile';
  } else if (effectiveDesktopW >= 2400) {
    profile = 'qhd';
  } else if (effectiveDesktopW >= 1800) {
    profile = 'fhd';
  }

  // Adaptive sidebar HUD width
  let hudWidth = 330;
  let fontScale = 1;
  if (refW < 640) {
    hudWidth = Math.max(280, refW - 24);
    fontScale = 0.96;
  } else if (refW >= 1800 || (effectiveDesktopW >= 2200 && refW >= 1400)) {
    hudWidth = 390;
    fontScale = 1.1;
  } else if (refW >= 1440 || (effectiveDesktopW >= 1800 && refW >= 1200)) {
    hudWidth = 360;
    fontScale = 1.05;
  } else if (refW < 1024) {
    hudWidth = 315;
    fontScale = 0.98;
  }

  // Adaptive Kraft Cluster gauge radius so all 4 gauges + taller time/date/BTC LCD strip fit comfortably in viewportH
  const availableH = Math.max(400, viewportH - 160);
  const rawRadius = Math.floor((availableH - 100) / 9.05);
  const gaugeRadius = Math.min(72, Math.max(38, rawRadius));
  const gaugeGap = Math.max(8, Math.round(gaugeRadius * 0.2));
  const topMargin = Math.max(10, Math.round(gaugeRadius * 0.22));
  const lcdStripH = Math.max(54, Math.round(gaugeRadius * 1.02));
  const clusterWidth = Math.max(248, Math.round(gaugeRadius * 5.52));
  const clusterHeight = topMargin + 4 * (2 * gaugeRadius) + 3 * gaugeGap + lcdStripH + 16;

  // Desktop Conky geometry scaled to detected monitor resolution (screenW x screenH)
  const minWidth = Math.round(Math.min(460, Math.max(300, effectiveDesktopW * 0.235)));
  const maxWidth = minWidth + 15;
  const gapX = Math.max(10, Math.round(effectiveDesktopW * 0.009));
  const gapY = Math.max(24, Math.round(effectiveDesktopH * 0.036));
  const barWidth = minWidth - 20;
  const coreBarWidth = Math.round((barWidth - 18) * 0.36);
  const graphWidth = Math.round((barWidth - 16) / 2);
  const fontSize = effectiveDesktopW >= 2400 ? 11 : effectiveDesktopW >= 1800 ? 10 : 9;

  // 4 bottom blocks across monitor width
  const margin = gapX;
  const blockGap = Math.max(10, Math.round(effectiveDesktopW * 0.009));
  const blockWidth = Math.floor((effectiveDesktopW - margin * 2 - blockGap * 3) / 4);
  const blockGapsX: [number, number, number, number] = [
    margin,
    margin + blockWidth + blockGap,
    margin + (blockWidth + blockGap) * 2,
    margin + (blockWidth + blockGap) * 3,
  ];

  const compact = viewportH < 920;

  return {
    screenW,
    screenH,
    viewportW,
    viewportH,
    dpr,
    profile,
    hudWidth,
    fontScale,
    compact,
    clusterWidth,
    clusterHeight,
    gaugeRadius,
    gaugeGap,
    lcdStripH,
    conky: {
      minWidth,
      maxWidth,
      gapX,
      gapY,
      barWidth,
      coreBarWidth,
      graphWidth,
      fontSize,
      blockWidth,
      blockGapsX,
    },
  };
}

export function useScreenLayout(): ScreenLayout {
  const readNow = () => {
    if (typeof window === 'undefined') {
      return computeScreenLayout(1360, 768, 1360, 768, 1);
    }
    return computeScreenLayout(
      window.screen?.width || window.innerWidth,
      window.screen?.height || window.innerHeight,
      window.innerWidth,
      window.innerHeight,
      window.devicePixelRatio || 1,
    );
  };

  const [layout, setLayout] = useState<ScreenLayout>(readNow);

  useEffect(() => {
    const update = () => setLayout(readNow());
    window.addEventListener('resize', update);
    window.screen?.orientation?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.screen?.orientation?.removeEventListener?.('change', update);
    };
  }, []);

  return layout;
}
