import React, { useState } from 'react';
import { ScrollView, View, Text, Pressable, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { C, S, MEALS } from '../theme';
import { Ring, MacroBar, Button } from '../components/ui';
import { today, addDays, prettyDate, totals, MICROS, microTargets, microTotals } from '../calc';

export default function Diary({ navigation }) {
  const { state, removeEntry, addWater, logWeight, copyDay } = useStore();
  const [date, setDate] = useState(today());
  const [w, setW] = useState('');
  const t = state.targets;
  const day = state.logs[date] || { entries: [], waterMl: 0 };
  const tot = totals(day.entries);
  const left = t.kcal - Math.round(tot.kcal);
  const weightToday = state.weights[date];
  const mt = microTargets(state.profile, t.kcal);
  const mx = microTotals(day.entries);
  const highlights = ['sodium', 'sugar', 'iron', 'calcium'].map((k) => MICROS.find((m) => m.key === k));

  const confirmDelete = (e) =>
    Alert.alert('Remove entry?', e.name, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeEntry(date, e.id) },
    ]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}>
        <Pressable hitSlop={12} onPress={() => setDate(addDays(date, -1))}>
          <Text style={{ fontSize: 26, color: C.brand }}>‹</Text>
        </Pressable>
        <Pressable onPress={() => setDate(today())}>
          <Text style={S.h2}>{prettyDate(date)}</Text>
        </Pressable>
        <Pressable hitSlop={12} onPress={() => setDate(addDays(date, 1))}>
          <Text style={{ fontSize: 26, color: C.brand }}>›</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={[S.card, { flexDirection: 'row', alignItems: 'center' }]}>
          <Ring
            value={tot.kcal}
            max={t.kcal}
            center={Math.abs(left)}
            sub={left >= 0 ? 'kcal left' : 'kcal over'}
          />
          <View style={{ flex: 1, marginLeft: 16 }}>
            <MacroBar label="Protein" value={tot.protein} max={t.protein} color={C.protein} />
            <MacroBar label="Carbs" value={tot.carbs} max={t.carbs} color={C.carbs} />
            <MacroBar label="Fat" value={tot.fat} max={t.fat} color={C.fat} />
            <MacroBar label="Fibre" value={tot.fiber} max={t.fiber} color={C.fiber} />
          </View>
        </View>
        <Text style={[S.label, { marginHorizontal: 20, marginTop: -4, marginBottom: 12 }]}>
          Eaten {Math.round(tot.kcal)} of {t.kcal} kcal
        </Text>

        <Pressable
          onPress={() => navigation.navigate('Voice', { date })}
          style={({ pressed }) => [S.card, { flexDirection: 'row', alignItems: 'center', backgroundColor: pressed ? C.brandSoft : C.card }]}
        >
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
            <View style={{ width: 12, height: 18, borderRadius: 6, backgroundColor: '#fff' }} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={S.h2}>Speak a meal</Text>
            <Text style={S.label}>"2 rotis and a katori of dal for lunch"</Text>
          </View>
        </Pressable>

        {MEALS.map((meal) => {
          const items = day.entries.filter((e) => e.meal === meal);
          const mk = Math.round(totals(items).kcal);
          return (
            <View key={meal} style={S.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={S.h2}>{meal}</Text>
                  <Text style={S.label}>{mk} kcal</Text>
                </View>
                <Pressable
                  onPress={() => navigation.navigate('AddFood', { date, meal })}
                  style={{ backgroundColor: C.brandSoft, borderRadius: 20, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ color: C.brand, fontSize: 24, fontWeight: '700', marginTop: -2 }}>+</Text>
                </Pressable>
              </View>
              {items.map((e) => (
                <Pressable key={e.id} onLongPress={() => confirmDelete(e)} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, marginTop: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={[S.body, { flex: 1, marginRight: 8 }]} numberOfLines={1}>{e.name}</Text>
                    <Text style={[S.body, { fontWeight: '700' }]}>{e.kcal}</Text>
                  </View>
                  <Text style={S.label}>
                    {e.portion} · P {e.protein} · C {e.carbs} · F {e.fat}
                  </Text>
                </Pressable>
              ))}
            </View>
          );
        })}
        {day.entries.length > 0 && <Text style={[S.label, { textAlign: 'center', marginBottom: 12 }]}>Long-press an item to remove it</Text>}

        {day.entries.length === 0 && (state.logs[addDays(date, -1)]?.entries?.length || 0) > 0 && (
          <Button title="Copy previous day's meals" kind="ghost" style={{ marginHorizontal: 16, marginBottom: 12 }} onPress={() => copyDay(addDays(date, -1), date)} />
        )}

        <Pressable onPress={() => navigation.navigate('Micros', { date })} style={S.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={S.h2}>Micronutrients</Text>
            <Text style={{ color: C.brand, fontWeight: '700' }}>All 14 ›</Text>
          </View>
          {highlights.map((m) => {
            const v = mx.sum[m.key] || 0;
            const pct = mt[m.key] ? v / mt[m.key] : 0;
            const bad = m.type === 'limit' ? pct > 1 : false;
            return (
              <View key={m.key} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Text style={[S.label, { width: 92 }]}>{m.label.replace(' (total)', '')}</Text>
                <View style={{ flex: 1, height: 6, backgroundColor: C.line, borderRadius: 3, marginHorizontal: 8 }}>
                  <View style={{ width: `${Math.min(100, pct * 100)}%`, height: 6, borderRadius: 3, backgroundColor: bad ? C.danger : m.type === 'limit' ? C.carbs : C.fat }} />
                </View>
                <Text style={[S.label, { width: 44, textAlign: 'right' }]}>{Math.round(pct * 100)}%</Text>
              </View>
            );
          })}
        </Pressable>

        <View style={S.card}>
          <Text style={S.h2}>Water</Text>
          <Text style={[S.label, { marginBottom: 10 }]}>
            {(day.waterMl / 1000).toFixed(2)} L of {(t.waterMl / 1000).toFixed(1)} L
          </Text>
          <View style={{ height: 8, backgroundColor: C.line, borderRadius: 4, marginBottom: 12 }}>
            <View style={{ width: `${Math.min(100, (day.waterMl / t.waterMl) * 100)}%`, height: 8, backgroundColor: C.water, borderRadius: 4 }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="− 250 ml" kind="ghost" style={{ flex: 1 }} onPress={() => addWater(date, -250)} />
            <Button title="+ 250 ml" style={{ flex: 1, backgroundColor: C.water }} onPress={() => addWater(date, 250)} />
          </View>
        </View>

        <View style={S.card}>
          <Text style={S.h2}>Weigh-in</Text>
          <Text style={[S.label, { marginBottom: 10 }]}>
            {weightToday ? `Logged ${weightToday} kg` : 'Best done each morning after the bathroom, before eating.'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={[S.input, { flex: 1 }]}
              keyboardType="decimal-pad"
              placeholder={weightToday ? String(weightToday) : 'kg'}
              value={w}
              onChangeText={setW}
            />
            <Button
              title={weightToday ? 'Update' : 'Save'}
              onPress={() => {
                const kg = parseFloat(w.replace(',', '.'));
                if (kg > 25 && kg < 350) {
                  logWeight(date, kg);
                  setW('');
                }
              }}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
