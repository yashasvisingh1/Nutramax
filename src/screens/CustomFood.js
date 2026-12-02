import React, { useState } from 'react';
import { ScrollView, View, Text, TextInput, Pressable } from 'react-native';
import { useStore } from '../store';
import { C, S } from '../theme';
import { Button, Chip } from '../components/ui';
import { MICROS } from '../calc';

const NUTS = [
  ['kcal', 'Calories (kcal)'],
  ['protein', 'Protein (g)'],
  ['carbs', 'Carbs (g)'],
  ['fat', 'Fat (g)'],
  ['fiber', 'Fibre (g)'],
];

export default function CustomFood({ navigation, route }) {
  const { date, meal, barcode } = route.params || {};
  const { addCustomFood } = useStore();
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [svLabel, setSvLabel] = useState('1 serving');
  const [svG, setSvG] = useState('100');
  const [basis, setBasis] = useState('100g');
  const [v, setV] = useState({ kcal: '', protein: '', carbs: '', fat: '', fiber: '' });
  const [mv, setMv] = useState({});
  const [showMicro, setShowMicro] = useState(false);

  const g = parseFloat(svG) || 0;
  const valid = name.trim() && Number(v.kcal) > 0 && g > 0;

  const save = () => {
    const k = basis === '100g' ? 1 : 100 / g; // convert to per-100 g
    const num = (x) => +((parseFloat(String(x).replace(',', '.')) || 0) * k).toFixed(1);
    const food = addCustomFood({
      name: name.trim(),
      brand: brand.trim(),
      barcode: barcode || undefined,
      kcal: Math.round(num(v.kcal)),
      protein: num(v.protein),
      carbs: num(v.carbs),
      fat: num(v.fat),
      fiber: num(v.fiber),
      micro: (() => {
        const m = {};
        for (const { key } of MICROS) if (String(mv[key] ?? '').trim() !== '') m[key] = +((parseFloat(String(mv[key]).replace(',', '.')) || 0) * k).toFixed(3);
        return Object.keys(m).length ? m : undefined;
      })(),
      servings: [{ label: svLabel.trim() || '1 serving', g }, ...(g !== 100 ? [{ label: '100 g', g: 100 }] : [])],
    });
    if (date) navigation.replace('FoodDetail', { food, date, meal });
    else navigation.goBack();
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      {!!barcode && <Text style={[S.label, { marginBottom: 10 }]}>Barcode {barcode} will be linked, so scanning it next time finds this food.</Text>}
      <TextInput style={[S.input, { marginBottom: 8 }]} placeholder="Food name, e.g. Mom's rajma" value={name} onChangeText={setName} />
      <TextInput style={[S.input, { marginBottom: 16 }]} placeholder="Brand (optional)" value={brand} onChangeText={setBrand} />

      <Text style={[S.label, { marginBottom: 6 }]}>Serving</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        <TextInput style={[S.input, { flex: 2 }]} placeholder="1 katori" value={svLabel} onChangeText={setSvLabel} />
        <TextInput style={[S.input, { flex: 1 }]} keyboardType="decimal-pad" placeholder="grams" value={svG} onChangeText={setSvG} />
      </View>

      <Text style={[S.label, { marginBottom: 6 }]}>Nutrition values below are</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label="Per 100 g" active={basis === '100g'} onPress={() => setBasis('100g')} />
        <Chip label="Per serving" active={basis === 'serving'} onPress={() => setBasis('serving')} />
      </View>

      {NUTS.map(([k, l]) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text style={[S.body, { flex: 1 }]}>{l}</Text>
          <TextInput style={[S.input, { width: 110, textAlign: 'right' }]} keyboardType="decimal-pad" value={v[k]} onChangeText={(x) => setV({ ...v, [k]: x })} placeholder="0" />
        </View>
      ))}

      <Pressable onPress={() => setShowMicro(!showMicro)} style={{ paddingVertical: 12 }}>
        <Text style={{ color: C.brand, fontWeight: '700' }}>{showMicro ? '− Hide micronutrients' : '+ Add micronutrients (optional)'}</Text>
      </Pressable>
      {showMicro &&
        MICROS.map((m) => (
          <View key={m.key} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={[S.body, { flex: 1 }]}>
              {m.label} ({m.unit})
            </Text>
            <TextInput style={[S.input, { width: 110, textAlign: 'right' }]} keyboardType="decimal-pad" value={mv[m.key] || ''} onChangeText={(x) => setMv({ ...mv, [m.key]: x })} placeholder="—" />
          </View>
        ))}

      <Button title={date ? 'Save and log' : 'Save food'} disabled={!valid} onPress={save} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}
