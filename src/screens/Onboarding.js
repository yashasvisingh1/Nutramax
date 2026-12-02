import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { C, S } from '../theme';
import { Button, Chip } from '../components/ui';
import { ACTIVITY, initialTdee, targetsFrom } from '../calc';

const RATES = {
  lose: [-0.25, -0.5, -0.75],
  maintain: [0],
  gain: [0.1, 0.25, 0.5],
};

function Field({ label, children }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={[S.label, { marginBottom: 6 }]}>{label}</Text>
      {children}
    </View>
  );
}

export default function Onboarding() {
  const { setProfile } = useStore();
  const [name, setName] = useState('');
  const [sex, setSex] = useState('male');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [activity, setActivity] = useState('light');
  const [goal, setGoal] = useState('lose');
  const [rate, setRate] = useState(-0.5);

  const p = {
    name: name.trim(),
    sex,
    age: Number(age),
    heightCm: Number(height),
    weightKg: Number(weight),
    activity,
    goal,
    rateKgWeek: rate,
  };
  const valid = p.age >= 13 && p.age <= 100 && p.heightCm >= 120 && p.heightCm <= 230 && p.weightKg >= 30 && p.weightKg <= 300;

  const plan = useMemo(() => {
    if (!valid) return null;
    const tdee = initialTdee(p);
    return { tdee, targets: targetsFrom(tdee, p) };
  }, [valid, sex, age, height, weight, activity, rate]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <Text style={[S.h1, { fontSize: 34 }]}>Nutramax</Text>
          <Text style={[S.body, { color: C.sub, marginBottom: 24 }]}>
            A free calorie and macro coach. Everything stays on your phone.
          </Text>

          <Field label="Your name (optional)">
            <TextInput style={S.input} value={name} onChangeText={setName} placeholder="Name" />
          </Field>
          <Field label="Sex (for the metabolism formula)">
            <View style={{ flexDirection: 'row' }}>
              <Chip label="Male" active={sex === 'male'} onPress={() => setSex('male')} />
              <Chip label="Female" active={sex === 'female'} onPress={() => setSex('female')} />
            </View>
          </Field>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Age">
                <TextInput style={S.input} keyboardType="number-pad" value={age} onChangeText={setAge} placeholder="28" />
              </Field>
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Height (cm)">
                <TextInput style={S.input} keyboardType="decimal-pad" value={height} onChangeText={setHeight} placeholder="170" />
              </Field>
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Weight (kg)">
                <TextInput style={S.input} keyboardType="decimal-pad" value={weight} onChangeText={setWeight} placeholder="72" />
              </Field>
            </View>
          </View>

          <Field label="Activity level">
            {ACTIVITY.map((a) => (
              <Chip key={a.key} label={a.label} active={activity === a.key} onPress={() => setActivity(a.key)} />
            ))}
          </Field>

          <Field label="Goal">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {['lose', 'maintain', 'gain'].map((g) => (
                <Chip
                  key={g}
                  label={g === 'lose' ? 'Lose fat' : g === 'gain' ? 'Build muscle' : 'Maintain'}
                  active={goal === g}
                  onPress={() => {
                    setGoal(g);
                    setRate(RATES[g][Math.min(1, RATES[g].length - 1)]);
                  }}
                />
              ))}
            </View>
          </Field>
          {goal !== 'maintain' && (
            <Field label="Rate per week">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {RATES[goal].map((r) => (
                  <Chip key={r} label={`${r > 0 ? '+' : ''}${r} kg`} active={rate === r} onPress={() => setRate(r)} />
                ))}
              </View>
            </Field>
          )}

          {plan && (
            <View style={[S.card, { marginHorizontal: 0, backgroundColor: C.brandSoft, borderColor: C.brandSoft }]}>
              <Text style={S.label}>Your starting plan</Text>
              <Text style={[S.h1, { marginVertical: 4 }]}>{plan.targets.kcal} kcal / day</Text>
              <Text style={S.body}>
                Protein {plan.targets.protein} g · Carbs {plan.targets.carbs} g · Fat {plan.targets.fat} g
              </Text>
              <Text style={[S.label, { marginTop: 8 }]}>
                Estimated maintenance: {plan.tdee} kcal. Nutramax refines this from your logs and weigh-ins, so keep logging and
                weigh in most mornings.
              </Text>
            </View>
          )}

          <Button
            title="Start tracking"
            disabled={!valid}
            onPress={() => setProfile(p, plan.tdee, plan.targets)}
            style={{ marginTop: 8 }}
          />
          {!valid && <Text style={[S.label, { marginTop: 8 }]}>Enter age, height and weight to continue.</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
