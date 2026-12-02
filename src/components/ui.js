import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Line, Text as SvgText } from 'react-native-svg';
import { C } from '../theme';

export function Button({ title, onPress, kind = 'primary', style, disabled }) {
  const bg = kind === 'primary' ? C.brand : kind === 'danger' ? C.danger : C.brandSoft;
  const fg = kind === 'ghost' ? C.brand : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        st.btn,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Text style={[st.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, active && { backgroundColor: C.brand, borderColor: C.brand }]}>
      <Text style={{ color: active ? '#fff' : C.ink, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Ring({ size = 150, stroke = 14, value, max, center, sub }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = max ? Math.min(1, value / max) : 0;
  const over = max && value > max;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.line} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? C.danger : C.brand}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={circ * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontSize: 28, fontWeight: '800', color: over ? C.danger : C.ink }}>{center}</Text>
      <Text style={{ fontSize: 12, color: C.sub }}>{sub}</Text>
    </View>
  );
}

export function MacroBar({ label, value, max, color, unit = 'g' }) {
  const pct = max ? Math.min(1, value / max) : 0;
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={{ fontWeight: '600', color: C.ink }}>{label}</Text>
        <Text style={{ color: C.sub }}>
          {Math.round(value)} / {max}
          {unit}
        </Text>
      </View>
      <View style={{ height: 8, backgroundColor: C.line, borderRadius: 4, overflow: 'hidden' }}>
        <View style={{ width: `${pct * 100}%`, height: 8, backgroundColor: color, borderRadius: 4 }} />
      </View>
    </View>
  );
}

// Weight scale dots + trend line
export function TrendChart({ data, width, height = 200 }) {
  if (!data.length || !width) return null;
  const pad = { l: 36, r: 10, t: 10, b: 22 };
  const vals = data.flatMap((d) => [d.weight, d.trend]);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (hi - lo < 1) {
    lo -= 0.5;
    hi += 0.5;
  }
  const W = width - pad.l - pad.r;
  const H = height - pad.t - pad.b;
  const x = (i) => pad.l + (data.length === 1 ? W / 2 : (i / (data.length - 1)) * W);
  const y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * H;
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.trend).toFixed(1)}`).join(' ');
  const ticks = [lo, (lo + hi) / 2, hi];
  return (
    <Svg width={width} height={height}>
      {ticks.map((t, i) => (
        <React.Fragment key={i}>
          <Line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={C.line} strokeWidth={1} />
          <SvgText x={pad.l - 6} y={y(t) + 4} fontSize={10} fill={C.sub} textAnchor="end">
            {t.toFixed(1)}
          </SvgText>
        </React.Fragment>
      ))}
      {data.map((d, i) => (
        <Circle key={d.date} cx={x(i)} cy={y(d.weight)} r={3} fill={C.sub} opacity={0.45} />
      ))}
      <Path d={path} stroke={C.brand} strokeWidth={3} fill="none" strokeLinejoin="round" />
      <SvgText x={pad.l} y={height - 4} fontSize={10} fill={C.sub}>
        {data[0].date.slice(5)}
      </SvgText>
      <SvgText x={width - pad.r} y={height - 4} fontSize={10} fill={C.sub} textAnchor="end">
        {data[data.length - 1].date.slice(5)}
      </SvgText>
    </Svg>
  );
}

// simple bar chart for daily calories vs target
export function BarChart({ bars, target, width, height = 160 }) {
  if (!width) return null;
  const pad = { l: 8, r: 8, t: 10, b: 20 };
  const max = Math.max(target * 1.3, ...bars.map((b) => b.v), 1);
  const W = width - pad.l - pad.r;
  const H = height - pad.t - pad.b;
  const bw = W / bars.length;
  const ty = pad.t + (1 - target / max) * H;
  return (
    <Svg width={width} height={height}>
      {bars.map((b, i) => {
        const h = (b.v / max) * H;
        const over = b.v > target * 1.05;
        return (
          <React.Fragment key={i}>
            <Path
              d={`M${pad.l + i * bw + bw * 0.18},${pad.t + H} v${-h} h${bw * 0.64} v${h} z`}
              fill={b.v ? (over ? C.danger : C.brand) : C.line}
              opacity={b.v ? 0.9 : 1}
            />
            <SvgText x={pad.l + i * bw + bw / 2} y={height - 5} fontSize={10} fill={C.sub} textAnchor="middle">
              {b.label}
            </SvgText>
          </React.Fragment>
        );
      })}
      <Line x1={pad.l} x2={width - pad.r} y1={ty} y2={ty} stroke={C.ink} strokeDasharray="4 4" strokeWidth={1} />
    </Svg>
  );
}

const st = StyleSheet.create({
  btn: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  btnText: { fontSize: 16, fontWeight: '700' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: '#fff',
    marginRight: 8,
    marginBottom: 8,
  },
});
