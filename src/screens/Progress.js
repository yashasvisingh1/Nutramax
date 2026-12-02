import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { C, S } from '../theme';
import { Button, Chip, TrendChart, BarChart } from '../components/ui';
import { weightTrend, estimateExpenditure, targetsFrom, today, addDays, daysBetween, totals } from '../calc';

export default function Progress() {
  const { state, update } = useStore();
  const [range, setRange] = useState(30);
  const [w1, setW1] = useState(0);
  const [w2, setW2] = useState(0);

  const trend = useMemo(() => weightTrend(state.weights), [state.weights]);
  const shown = range ? trend.filter((t) => t.date >= addDays(today(), -range)) : trend;
  const latest = trend[trend.length - 1];
  const weekAgo = [...trend].reverse().find((t) => t.date <= addDays(today(), -7));

  const est = useMemo(
    () => estimateExpenditure({ logs: state.logs, weights: state.weights, priorTdee: state.tdee }),
    [state.logs, state.weights, state.tdee]
  );

  const bars = [];
  let sum = 0;
  let cnt = 0;
  for (let i = 6; i >= 0; i--) {
    const k = addDays(today(), -i);
    const v = Math.round(totals(state.logs[k]?.entries).kcal);
    if (v) {
      sum += v;
      cnt++;
    }
    bars.push({ label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(k + 'T12:00:00').getDay()], v });
  }

  const sinceCheckin = state.lastCheckin ? daysBetween(state.lastCheckin, today()) : 99;
  const checkin = () => {
    const tdee = est.tdee;
    const profile = latest ? { ...state.profile, weightKg: latest.trend } : state.profile;
    const targets = state.manualTargets ? state.targets : targetsFrom(tdee, profile);
    update((s) => ({
      tdee,
      profile,
      targets,
      lastCheckin: today(),
      checkins: [...s.checkins, { date: today(), tdee, kcal: targets.kcal }].slice(-52),
    }));
    Alert.alert(
      'Check-in done',
      state.manualTargets
        ? `Expenditure updated to ${tdee} kcal. Your manual targets were kept.`
        : `New daily target: ${targets.kcal} kcal (P ${targets.protein} · C ${targets.carbs} · F ${targets.fat}).`
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingBottom: 40 }}>
        <Text style={[S.h1, { marginHorizontal: 20, marginBottom: 12 }]}>Progress</Text>

        <View style={S.card}>
          <Text style={S.label}>Estimated expenditure</Text>
          <Text style={[S.h1, { fontSize: 34, color: C.brand }]}>{est.tdee} kcal</Text>
          {est.ready ? (
            <Text style={[S.body, { marginTop: 4 }]}>
              Last 3 weeks you ate {est.avgIntake} kcal/day on average and your trend weight moved {est.kgPerWeek > 0 ? '+' : ''}
              {est.kgPerWeek} kg/week. That works out to about {est.observed} kcal/day burned.
            </Text>
          ) : (
            <Text style={[S.body, { marginTop: 4 }]}>
              Still learning your metabolism. Needs 7+ fully logged days and 4+ weigh-ins in the last 3 weeks (now {est.intakeDays} days,{' '}
              {est.weighIns} weigh-ins). Until then Nutramax uses the formula estimate.
            </Text>
          )}
          <Text style={[S.label, { marginTop: 10, marginBottom: 12 }]}>
            Current target {state.targets.kcal} kcal ·{' '}
            {state.lastCheckin ? `last check-in ${sinceCheckin === 0 ? 'today' : sinceCheckin + ' days ago'}` : 'no check-ins yet'}
          </Text>
          <Button
            title={sinceCheckin >= 7 ? 'Weekly check-in: update my targets' : 'Update targets now'}
            kind={sinceCheckin >= 7 ? 'primary' : 'ghost'}
            onPress={checkin}
          />
        </View>

        <View style={S.card} onLayout={(e) => setW1(e.nativeEvent.layout.width - 32)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 6 }}>
            <View>
              <Text style={S.label}>Trend weight</Text>
              <Text style={S.h1}>{latest ? `${latest.trend.toFixed(1)} kg` : '—'}</Text>
            </View>
            {latest && weekAgo && (
              <Text style={{ color: latest.trend - weekAgo.trend <= 0 ? C.fat : C.protein, fontWeight: '700' }}>
                {(latest.trend - weekAgo.trend >= 0 ? '+' : '') + (latest.trend - weekAgo.trend).toFixed(2)} kg this week
              </Text>
            )}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {[[30, '1M'], [90, '3M'], [365, '1Y'], [0, 'All']].map(([r, l]) => (
              <Chip key={l} label={l} active={range === r} onPress={() => setRange(r)} />
            ))}
          </View>
          {shown.length >= 2 ? (
            <TrendChart data={shown} width={w1} />
          ) : (
            <Text style={[S.label, { paddingVertical: 20 }]}>Log your weight on a few days to see your trend. Dots are scale readings, the line is the smoothed trend.</Text>
          )}
        </View>

        <View style={S.card} onLayout={(e) => setW2(e.nativeEvent.layout.width - 32)}>
          <Text style={S.label}>Calories, last 7 days</Text>
          <Text style={[S.h2, { marginBottom: 8 }]}>
            {cnt ? `${Math.round(sum / cnt)} kcal avg on ${cnt} logged days` : 'No logs this week yet'}
          </Text>
          <BarChart bars={bars} target={state.targets.kcal} width={w2} />
          <Text style={S.label}>Dashed line is your daily target.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
