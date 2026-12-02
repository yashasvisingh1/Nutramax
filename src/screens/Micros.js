import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text } from 'react-native';
import { useStore } from '../store';
import { C, S } from '../theme';
import { Chip } from '../components/ui';
import { MICROS, MICRO_KEYS, microTargets, microTotals, addDays, prettyDate } from '../calc';

function fmt(v) {
  if (v >= 100) return String(Math.round(v));
  if (v >= 10) return v.toFixed(1);
  return v.toFixed(2).replace(/\.?0+$/, '') || '0';
}

export default function Micros({ route }) {
  const { date } = route.params;
  const { state } = useStore();
  const [mode, setMode] = useState('day');
  const targets = microTargets(state.profile, state.targets.kcal);

  const data = useMemo(() => {
    if (mode === 'day') return microTotals(state.logs[date]?.entries);
    // 7-day average over days that have any food logged
    const sum = {};
    MICRO_KEYS.forEach((k) => (sum[k] = 0));
    let days = 0;
    let withData = 0;
    let total = 0;
    for (let i = 0; i < 7; i++) {
      const entries = state.logs[addDays(date, -i)]?.entries;
      if (!entries || !entries.length) continue;
      days++;
      const t = microTotals(entries);
      withData += t.withData;
      total += t.total;
      MICRO_KEYS.forEach((k) => (sum[k] += t.sum[k]));
    }
    if (days) MICRO_KEYS.forEach((k) => (sum[k] /= days));
    return { sum, withData, total, days };
  }, [mode, date, state.logs]);

  const missing = data.total - data.withData;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingVertical: 12, paddingBottom: 50 }}>
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginBottom: 4 }}>
        <Chip label={prettyDate(date)} active={mode === 'day'} onPress={() => setMode('day')} />
        <Chip label="7-day average" active={mode === 'week'} onPress={() => setMode('week')} />
      </View>
      {data.total === 0 ? (
        <Text style={[S.body, { margin: 20, color: C.sub }]}>Log some food to see your vitamins and minerals.</Text>
      ) : (
        <>
          {missing > 0 && (
            <Text style={[S.label, { marginHorizontal: 20, marginBottom: 8 }]}>
              {missing} of {data.total} logged items have no micronutrient data (quick adds, or labels that don't list them), so real totals
              may be higher.
            </Text>
          )}
          {['limit', 'goal'].map((type) => (
            <View key={type} style={S.card}>
              <Text style={[S.h2, { marginBottom: 2 }]}>{type === 'limit' ? 'Keep under' : 'Aim for'}</Text>
              <Text style={[S.label, { marginBottom: 12 }]}>
                {type === 'limit' ? 'Daily limits from WHO / ICMR guidance' : 'Daily needs (ICMR-NIN 2020, adults)'}
              </Text>
              {MICROS.filter((m) => m.type === type).map((m) => {
                const v = data.sum[m.key] || 0;
                const t = targets[m.key];
                const pct = t ? v / t : 0;
                const color = type === 'limit' ? (pct > 1 ? C.danger : pct > 0.8 ? C.carbs : C.fat) : pct >= 1 ? C.fat : C.brand;
                return (
                  <View key={m.key} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ fontWeight: '600', color: C.ink }}>{m.label}</Text>
                      <Text style={{ color: C.sub }}>
                        {fmt(v)} / {fmt(t)} {m.unit} · {Math.round(pct * 100)}%
                      </Text>
                    </View>
                    <View style={{ height: 8, backgroundColor: C.line, borderRadius: 4, overflow: 'hidden' }}>
                      <View style={{ width: `${Math.min(100, pct * 100)}%`, height: 8, backgroundColor: color, borderRadius: 4 }} />
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
          <Text style={[S.label, { marginHorizontal: 20 }]}>
            Built-in food values are typical estimates. Vitamin D mostly comes from sunlight, so a low number here is common. Not medical
            advice.
          </Text>
        </>
      )}
    </ScrollView>
  );
}
