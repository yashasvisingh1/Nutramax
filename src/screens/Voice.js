import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View, Text, TextInput, Pressable, Alert } from 'react-native';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useStore } from '../store';
import { C, S, MEALS } from '../theme';
import { Button, Chip } from '../components/ui';
import { FOODS } from '../foods';
import { parseUtterance, pickServing } from '../voice';
import { scale } from '../calc';
import { backToDiary } from './FoodDetail';

function itemNutrition(it) {
  if (!it.food || !it.serving) return null;
  return scale(it.food, it.qty * it.serving.g);
}

export default function Voice({ navigation, route }) {
  const { date } = route.params;
  const { state, addEntry, addWater } = useStore();
  const foods = useMemo(() => [...state.customFoods, ...state.recents.filter((r) => r.source === 'off'), ...FOODS], [state.customFoods, state.recents]);
  const [listening, setListening] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [parsed, setParsed] = useState(null);
  const finalRef = useRef('');

  const reparse = (t) => setParsed(t.trim() ? parseUtterance(t, foods) : null);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    if (finalRef.current) reparse(finalRef.current);
  });
  useSpeechRecognitionEvent('result', (ev) => {
    const t = ev.results?.[0]?.transcript || '';
    setText(t);
    if (ev.isFinal) finalRef.current = t;
  });
  useSpeechRecognitionEvent('error', (ev) => {
    setListening(false);
    if (ev.error === 'no-speech' || ev.error === 'speech-timeout') setError("Didn't catch that. Tap the mic and try again.");
    else if (ev.error !== 'aborted') setError(`Voice input problem (${ev.error}). You can type the meal below instead.`);
  });

  const start = async () => {
    setError('');
    finalRef.current = '';
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setError('Microphone permission is off. Allow it in system settings, or type the meal below.');
        return;
      }
      setText('');
      setParsed(null);
      ExpoSpeechRecognitionModule.start({
        lang: 'en-IN',
        interimResults: true,
        continuous: false,
        contextualStrings: ['roti', 'chapati', 'dal', 'katori', 'paneer', 'idli', 'dosa', 'sambar', 'poha', 'upma', 'paratha', 'rajma', 'chole', 'biryani', 'chai', 'dahi'],
      });
    } catch (e) {
      setError('Voice recognition is not available on this phone. Type the meal below instead.');
    }
  };
  const stop = () => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch (e) {}
  };

  useEffect(() => () => stop(), []);

  const setItem = (i, patch) => setParsed((p) => ({ ...p, items: p.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  const removeItem = (i) => setParsed((p) => ({ ...p, items: p.items.filter((_, j) => j !== i) }));

  const ready = parsed ? parsed.items.filter((it) => it.food && it.qty > 0) : [];
  const totalKcal = ready.reduce((a, it) => a + (itemNutrition(it)?.kcal || 0), 0);

  const logAll = () => {
    for (const it of ready) {
      const n = itemNutrition(it);
      const grams = it.qty * it.serving.g;
      const isGrams = it.serving.label === 'grams';
      addEntry(
        date,
        {
          meal: parsed.meal,
          name: it.food.brand ? `${it.food.name} (${it.food.brand})` : it.food.name,
          portion: isGrams ? `${Math.round(grams)} g` : `${it.qty} × ${it.serving.label}`,
          grams: Math.round(grams),
          foodId: it.food.id,
          ...n,
        },
        it.food
      );
    }
    if (parsed.water) addWater(date, parsed.water);
    const unmatched = parsed.items.filter((it) => !it.food).length;
    if (unmatched) Alert.alert('Some items skipped', `${unmatched} item(s) didn't match a food. Add them from search or create them.`);
    backToDiary(navigation);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: 'center', marginVertical: 12 }}>
        <Pressable
          onPress={listening ? stop : start}
          style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: listening ? C.danger : C.brand, alignItems: 'center', justifyContent: 'center' }}
        >
          <View style={{ width: listening ? 28 : 22, height: listening ? 28 : 36, borderRadius: listening ? 6 : 11, backgroundColor: '#fff' }} />
        </Pressable>
        <Text style={[S.label, { marginTop: 10 }]}>{listening ? 'Listening… tap to stop' : 'Tap and say what you ate'}</Text>
      </View>

      <Text style={[S.label, { marginBottom: 6 }]}>What I heard (you can edit it)</Text>
      <TextInput
        style={[S.input, { minHeight: 64, textAlignVertical: 'top' }]}
        multiline
        value={text}
        onChangeText={setText}
        placeholder='e.g. "2 rotis, a katori of dal and a glass of buttermilk for lunch"'
      />
      <Button title="Match foods" kind="ghost" style={{ marginTop: 8 }} disabled={!text.trim() || listening} onPress={() => reparse(text)} />
      {!!error && <Text style={[S.body, { color: C.danger, marginTop: 10 }]}>{error}</Text>}

      {parsed && (
        <>
          <Text style={[S.label, { marginTop: 18, marginBottom: 6 }]}>Meal</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {MEALS.map((m) => (
              <Chip key={m} label={m} active={parsed.meal === m} onPress={() => setParsed({ ...parsed, meal: m })} />
            ))}
          </View>

          {parsed.items.length === 0 && !parsed.water && <Text style={[S.body, { marginTop: 8 }]}>No foods recognised. Try naming the food and amount.</Text>}

          {parsed.items.map((it, i) => {
            const n = itemNutrition(it);
            return (
              <View key={i} style={[S.card, { marginHorizontal: 0, marginTop: 10 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={[S.label, { flex: 1 }]}>Heard: "{it.text}"</Text>
                  <Pressable hitSlop={10} onPress={() => removeItem(i)}>
                    <Text style={{ color: C.danger, fontWeight: '700' }}>Remove</Text>
                  </Pressable>
                </View>
                {it.food ? (
                  <>
                    <Text style={[S.h2, { marginTop: 4 }]}>{it.food.name}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                      <Button title="−" kind="ghost" style={{ width: 44, minHeight: 40 }} onPress={() => setItem(i, { qty: Math.max(0.5, it.qty - (it.serving.label === 'grams' ? 10 : 0.5)) })} />
                      <Text style={[S.body, { marginHorizontal: 12, fontWeight: '700' }]}>
                        {it.serving.label === 'grams' ? `${it.qty} g` : `${it.qty} × ${it.serving.label}`}
                      </Text>
                      <Button title="+" kind="ghost" style={{ width: 44, minHeight: 40 }} onPress={() => setItem(i, { qty: it.qty + (it.serving.label === 'grams' ? 10 : 0.5) })} />
                      <Text style={[S.h2, { marginLeft: 'auto', color: C.brand }]}>{n?.kcal} kcal</Text>
                    </View>
                    {it.candidates.length > 1 && (
                      <>
                        <Text style={[S.label, { marginTop: 10, marginBottom: 4 }]}>Not right? Pick another:</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                          {it.candidates
                            .filter((f) => f.id !== it.food.id)
                            .map((f) => (
                              <Chip
                                key={f.id}
                                label={f.name}
                                onPress={() => {
                                  const serving = pickServing(f, it.unitHint);
                                  setItem(i, { food: f, serving, qty: serving.label === 'grams' && it.unitHint !== 'g' ? f.servings[0].g : it.qty });
                                }}
                              />
                            ))}
                        </View>
                      </>
                    )}
                  </>
                ) : (
                  <Text style={[S.body, { marginTop: 6 }]}>No match. Add it from search after saving.</Text>
                )}
              </View>
            );
          })}

          {parsed.water > 0 && <Text style={[S.body, { marginTop: 10 }]}>+ {parsed.water} ml water</Text>}

          <Button
            title={ready.length ? `Log ${ready.length} item${ready.length > 1 ? 's' : ''} · ${totalKcal} kcal` : parsed.water ? 'Log water' : 'Nothing to log'}
            disabled={!ready.length && !parsed.water}
            onPress={logAll}
            style={{ marginTop: 16 }}
          />
        </>
      )}
      <Text style={[S.label, { marginTop: 16 }]}>
        Speech is turned into text by your phone's speech service (Google on Android, Apple on iPhone). Matching foods happens on the phone.
      </Text>
    </ScrollView>
  );
}
