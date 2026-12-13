import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { C } from '@/lib/theme';

export function Ring({
  value,
  max,
  size = 120,
  stroke = 12,
  color = C.rose,
  track = C.roseSoft,
  center,
  sub,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  center: string;
  sub?: string;
}) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ * pct} ${circ}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontSize: size > 100 ? 22 : 16, fontWeight: '700', color: C.text }}>{center}</Text>
      {sub ? <Text style={{ fontSize: 11, color: C.textSoft }}>{sub}</Text> : null}
    </View>
  );
}

type LinePoint = { label: string; value: number; trend?: number; highlight?: boolean };

/** Weight chart: daily dots plus a smoothed trend line. Width adapts to its container. */
export function WeightChart({ points, goal, height = 170 }: { points: LinePoint[]; goal?: number; height?: number }) {
  const [width, setWidth] = useState(0);
  const pad = { l: 34, r: 10, t: 12, b: 22 };
  const vals = points.flatMap((p) => [p.value, p.trend ?? p.value]).concat(goal ? [goal] : []);
  const min = Math.floor(Math.min(...vals) - 0.5);
  const max = Math.ceil(Math.max(...vals) + 0.5);
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length <= 1 ? w / 2 : (i / (points.length - 1)) * w);
  const y = (v: number) => pad.t + h - ((v - min) / (max - min || 1)) * h;
  const trendPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.trend ?? p.value).toFixed(1)}`)
    .join(' ');
  const ticks = [min, (min + max) / 2, max];
  const labelEvery = Math.max(1, Math.ceil(points.length / 5));

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && points.length > 0 ? (
        <Svg width={width} height={height}>
          {ticks.map((t) => (
            <SvgText key={t} x={pad.l - 6} y={y(t) + 4} fontSize={10} fill={C.textMuted} textAnchor="end">
              {Math.round(t * 10) / 10}
            </SvgText>
          ))}
          {ticks.map((t) => (
            <Line key={`g${t}`} x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={C.border} strokeWidth={1} />
          ))}
          {goal ? (
            <Line x1={pad.l} x2={width - pad.r} y1={y(goal)} y2={y(goal)} stroke={C.mint} strokeWidth={1.5} strokeDasharray="5 4" />
          ) : null}
          {points.length > 1 ? <Path d={trendPath} stroke={C.rose} strokeWidth={2.5} fill="none" strokeLinejoin="round" /> : null}
          {points.map((p, i) => (
            <Circle
              key={i}
              cx={x(i)}
              cy={y(p.value)}
              r={3.5}
              fill={p.highlight ? C.lavender : C.card}
              stroke={p.highlight ? C.lavender : C.rose}
              strokeWidth={1.5}
            />
          ))}
          {points.map((p, i) =>
            i % labelEvery === 0 || i === points.length - 1 ? (
              <SvgText key={`l${i}`} x={x(i)} y={height - 6} fontSize={10} fill={C.textMuted} textAnchor="middle">
                {p.label}
              </SvgText>
            ) : null,
          )}
        </Svg>
      ) : null}
    </View>
  );
}

/** Simple bar chart with an optional target line. */
export function Bars({
  data,
  target,
  height = 150,
  color = C.rose,
  overColor = C.peach,
}: {
  data: { label: string; value: number }[];
  target?: number;
  height?: number;
  color?: string;
  overColor?: string;
}) {
  const [width, setWidth] = useState(0);
  const pad = { l: 8, r: 8, t: 10, b: 22 };
  const max = Math.max(1, ...data.map((d) => d.value), (target ?? 0) * 1.15);
  const h = height - pad.t - pad.b;
  const slot = data.length ? (width - pad.l - pad.r) / data.length : 0;
  const bw = Math.min(28, slot * 0.6);
  const y = (v: number) => pad.t + h - (v / max) * h;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {data.map((d, i) => {
            const cx = pad.l + slot * i + slot / 2;
            const over = target !== undefined && d.value > target * 1.05;
            return (
              <Rect
                key={i}
                x={cx - bw / 2}
                y={y(d.value)}
                width={bw}
                height={Math.max(0, pad.t + h - y(d.value))}
                rx={6}
                fill={d.value === 0 ? C.border : over ? overColor : color}
              />
            );
          })}
          {target ? (
            <Line x1={pad.l} x2={width - pad.r} y1={y(target)} y2={y(target)} stroke={C.text} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="4 4" />
          ) : null}
          {data.map((d, i) => (
            <SvgText key={`t${i}`} x={pad.l + slot * i + slot / 2} y={height - 6} fontSize={10} fill={C.textMuted} textAnchor="middle">
              {d.label}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}
