import React, { useState } from 'react';
import { ScrollView, View, Text, TextInput } from 'react-native';
import { useStore } from '../store';
import { C, S, MEALS } from '../theme';
import { Button, Chip } from '../components/ui';
import { scale, MICROS } from '../calc';

export function backToDiary(navigation) {
  if (typeof navigation.popTo === 'function') navigation.popTo('Tabs');
  else navigation.navigate('Tabs');
}

export default function FoodDetail({ navigation, route }) {
  const { food, date } = route.params;
  const { addEntry } = useStore();
  const options = [...food.servings, { label: 'grams', g: 1 }];
  const [sv, setSv] = useState(0);
  const [qty, setQty] = useState('1');
  const [meal, setMeal] = useState(route.params.meal);

  const serving = options[sv];
  const isGrams = serving.label === 'grams';
  const q = parseFloat(String(qty).replace(',', '.')) || 0;
  const grams = q * serving.g;
  const n = scale(food, grams);

  const pickServing = (i) => {
    setSv(i);
    setQty(options[i].label === 'grams' ? String(Math.round(food.servings[0].g)) : '1');
  };

  const add = () => {
    addEntry(
      date,
      {
        meal,
        name: food.brand ? `${food.name} (${food.brand})` : food.name,
        portion: isGrams ? `${Math.round(grams)} g` : `${q} × ${serving.label}`,
        grams: Math.round(grams),
        foodId: food.id,
        ...n,
      },
      food
    );
    backToDiary(navigation);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <Text style={S.h1}>{food.name}</Text>
      {!!food.brand && <Text style={[S.label, { marginTop: 2 }]}>{food.brand}</Text>}
      <Text style={[S.label, { marginTop: 4, marginBottom: 16 }]}>
        Per 100 g: {food.kcal} kcal · P {food.protein} · C {food.carbs} · F {food.fat}
      </Text>

      <Text style={[S.label, { marginBottom: 6 }]}>Serving</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {options.map((o, i) => (
          <Chip key={o.label + i} label={o.label === 'grams' ? 'Grams' : `${o.label} (${o.g} g)`} active={sv === i} onPress={() => pickServing(i)} />
        ))}
      </View>

      <Text style={[S.label, { marginTop: 8, marginBottom: 6 }]}>{isGrams ? 'Amount (g)' : 'How many?'}</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        {!isGrams && <Button title="−" kind="ghost" style={{ width: 52 }} onPress={() => setQty(String(Math.max(0.5, q - 0.5)))} />}
        <TextInput style={[S.input, { flex: 1, textAlign: 'center', fontSize: 20 }]} keyboardType="decimal-pad" value={qty} onChangeText={setQty} />
        {!isGrams && <Button title="+" kind="ghost" style={{ width: 52 }} onPress={() => setQty(String(q + 0.5))} />}
      </View>

      <View style={[S.card, { marginHorizontal: 0, marginTop: 16 }]}>
        <Text style={[S.h1, { color: C.brand }]}>{n.kcal} kcal</Text>
        <Text style={[S.label, { marginBottom: 10 }]}>{Math.round(grams)} g</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {[
            ['Protein', n.protein, C.protein],
            ['Carbs', n.carbs, C.carbs],
            ['Fat', n.fat, C.fat],
            ['Fibre', n.fiber, C.fiber],
          ].map(([l, v, col]) => (
            <View key={l} style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: col }}>{v}g</Text>
              <Text style={S.label}>{l}</Text>
            </View>
          ))}
        </View>
      </View>

      {n.micro ? (
        <View style={[S.card, { marginHorizontal: 0 }]}>
          <Text style={[S.h2, { marginBottom: 6 }]}>Micronutrients</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {MICROS.filter((m) => n.micro[m.key] != null).map((m) => (
              <View key={m.key} style={{ width: '50%', paddingVertical: 3 }}>
                <Text style={S.label}>{m.label}</Text>
                <Text style={[S.body, { fontWeight: '600' }]}>
                  {n.micro[m.key]} {m.unit}
                </Text>
              </View>
            ))}
          </View>
          {food.source === 'off' && <Text style={[S.label, { marginTop: 6 }]}>Only the nutrients on this product's label are shown.</Text>}
        </View>
      ) : (
        <Text style={[S.label, { marginBottom: 12 }]}>No micronutrient data for this food.</Text>
      )}

      <Text style={[S.label, { marginBottom: 6 }]}>Meal</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
        {MEALS.map((m) => (
          <Chip key={m} label={m} active={meal === m} onPress={() => setMeal(m)} />
        ))}
      </View>

      <Button title={`Add to ${meal}`} disabled={!grams} onPress={add} />
      {food.source === 'builtin' && (
        <Text style={[S.label, { marginTop: 12 }]}>
          Home recipes vary, especially in oil and ghee. If you cook richer or lighter, create your own version of this food.
        </Text>
      )}
    </ScrollView>
  );
}
