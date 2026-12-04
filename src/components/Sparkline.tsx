import React from 'react';

interface SparklineProps {
  values: number[];
  stroke: string;
  bg: string;
  borderColor?: string;
  dashed?: boolean;
  height?: number;
}

export const Sparkline: React.FC<SparklineProps> = ({
  values,
  stroke,
  bg,
  borderColor,
  dashed = false,
  height = 24,
}) => {
  const w = 140;
  const h = height;
  const samples = values.length > 1 ? values : [0, 0];
  const maxVal = Math.max(10, ...samples);

  const pts = samples.map((v, idx) => {
    const x = (idx / Math.max(1, samples.length - 1)) * w;
    const norm = Math.min(1, Math.max(0, v / maxVal));
    const y = h - 3 - norm * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPts = `0,${h} ${pts.join(' ')} ${w},${h}`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="w-full flex-1"
      style={{
        height: `${h}px`,
        backgroundColor: bg,
        border: borderColor
          ? `1px ${dashed ? 'dashed' : 'solid'} ${borderColor}`
          : undefined,
        borderRadius: dashed ? '2px' : '4px',
      }}
    >
      <polygon points={areaPts} fill={stroke} fillOpacity="0.16" />
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeDasharray={dashed ? '4 2' : undefined}
      />
    </svg>
  );
};
