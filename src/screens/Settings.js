import React, { useState } from 'react';
import { ScrollView, View, Text, TextInput, Alert, Share, Pressable, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { C, S } from '../theme';
import { Button, Chip } from '../components/ui';
import { ACTIVITY, targetsFrom, initialTdee } from '../calc';

const RATES = [-0.75, -0.5, -0.25, 0, 0.1, 0.25, 0.5];

export default function Settings({ navigation }) {
  const { state, update, removeCustomFood, importAll, resetAll } = useStore();
  const p = state.profile;
  const t = state.targets;
  const [manual, setManual] = useState({ kcal: String(t.kcal), protein: String(t.protein), carbs: String(t.carbs), fat: String(t.fat) });
  const [importText, setImportText] = useState('');

  const changeProfile = (patch) => {
    const profile = { ...p, ...patch };
    const tdee = patch.activity ? initialTdee(profile) : state.tdee;
    update(() => ({ profile, tdee, targets: state.manualTargets ? state.targets : targetsFrom(tdee, profile) }));
  };

  const saveManual = () => {
    const kcal = Number(manual.kcal);
    const protein = Number(manual.protein);
    const carbs = Number(manual.carbs);
    const fat = Number(manual.fat);
    if (!(kcal > 800)) return Alert.alert('Check calories', 'Enter a daily calorie target above 800.');
    update((s) => ({ manualTargets: true, targets: { ...s.targets, kcal, protein, carbs, fat } }));
    Alert.alert('Saved', 'Manual targets on. Check-ins will update your expenditure estimate but keep these targets.');
  };

  const exportData = async () => {
    try {
      await Share.share({ title: 'Nutramax backup', message: JSON.stringify({ app: 'nutramax', v: 1, exported: new Date().toISOString(), ...state }) });
    } catch (e) {
      Alert.alert('Export failed', String(e.message || e));
    }
  };

  const doImport = () => {
    try {
      const obj = JSON.parse(importText.trim());
      if (!['nutramax', 'thali'].includes(obj.app) || !obj.profile) throw new Error('Not a Nutramax backup');
      Alert.alert('Replace all data?', 'This overwrites everything on this phone with the backup.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Replace', style: 'destructive', onPress: () => { const { app, v, exported, ...rest } = obj; importAll(rest); setImportText(''); } },
      ]);
    } catch (e) {
      Alert.alert('Import failed', 'Paste the full text of a Nutramax backup.');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Text style={[S.h1, { marginHorizontal: 20, marginBottom: 12 }]}>{p.name ? `Hi, ${p.name}` : 'Settings'}</Text>

        <View style={S.card}>
          <Text style={S.h2}>Goal</Text>
          <Text style={[S.label, { marginBottom: 8 }]}>Weekly rate (kg). Negative loses, positive gains.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {RATES.map((r) => (
              <Chip key={r} label={r === 0 ? 'Maintain' : `${r > 0 ? '+' : ''}${r}`} active={p.rateKgWeek === r} onPress={() => changeProfile({ rateKgWeek: r, goal: r < 0 ? 'lose' : r > 0 ? 'gain' : 'maintain' })} />
            ))}
          </View>
          <Text style={[S.label, { marginTop: 8, marginBottom: 8 }]}>Activity (only resets the estimate before Nutramax has learned it)</Text>
          {ACTIVITY.map((a) => (
            <Chip key={a.key} label={a.label} active={p.activity === a.key} onPress={() => changeProfile({ activity: a.key })} />
          ))}
        </View>

        <View style={S.card}>
          <Text style={S.h2}>Daily targets</Text>
          <Text style={[S.label, { marginBottom: 10 }]}>
            {state.manualTargets ? 'Manual targets are on.' : 'Set by the coach from your expenditure and goal.'} Expenditure: {state.tdee} kcal
          </Text>
          {[['kcal', 'Calories'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)']].map(([k, l]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[S.body, { flex: 1 }]}>{l}</Text>
              <TextInput style={[S.input, { width: 110, textAlign: 'right' }]} keyboardType="number-pad" value={manual[k]} onChangeText={(x) => setManual({ ...manual, [k]: x })} />
            </View>
          ))}
          <Text style={[S.label, { marginBottom: 10 }]}>
            Macros add up to {Math.round(Number(manual.protein) * 4 + Number(manual.carbs) * 4 + Number(manual.fat) * 9)} kcal
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Use these" style={{ flex: 1 }} onPress={saveManual} />
            {state.manualTargets && (
              <Button
                title="Back to coach"
                kind="ghost"
                style={{ flex: 1 }}
                onPress={() => {
                  const targets = targetsFrom(state.tdee, p);
                  update(() => ({ manualTargets: false, targets }));
                  setManual({ kcal: String(targets.kcal), protein: String(targets.protein), carbs: String(targets.carbs), fat: String(targets.fat) });
                }}
              />
            )}
          </View>
        </View>

        <View style={S.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={S.h2}>My foods</Text>
            <Pressable onPress={() => navigation.navigate('CustomFood', {})}>
              <Text style={{ color: C.brand, fontWeight: '700' }}>+ New</Text>
            </Pressable>
          </View>
          {state.customFoods.length === 0 && <Text style={[S.label, { marginTop: 6 }]}>Foods you create show up here and in search.</Text>}
          {state.customFoods.map((f) => (
            <Pressable
              key={f.id}
              onLongPress={() => Alert.alert('Delete food?', f.name, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => removeCustomFood(f.id) }])}
              style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, marginTop: 8 }}
            >
              <Text style={S.body}>{f.name}</Text>
              <Text style={S.label}>{f.kcal} kcal / 100 g · long-press to delete</Text>
            </Pressable>
          ))}
        </View>

        <View style={S.card}>
          <Text style={S.h2}>Backup</Text>
          <Text style={[S.label, { marginBottom: 10 }]}>
            Your data lives only on this phone. Export sends a backup you can save to Drive, Notes or WhatsApp; paste it here on a new phone to restore. The backup includes your group keys, so keep it private.
          </Text>
          <Button title="Export backup" onPress={exportData} style={{ marginBottom: 10 }} />
          <TextInput style={[S.input, { minHeight: 80, textAlignVertical: 'top', marginBottom: 8 }]} multiline placeholder="Paste backup text to restore" value={importText} onChangeText={setImportText} />
          <Button title="Restore from pasted backup" kind="ghost" disabled={!importText.trim()} onPress={doImport} />
        </View>

        <View style={S.card}>
          <Text style={S.h2}>About</Text>
          <Text style={[S.label, { marginTop: 6 }]}>
            Packaged food and barcode data from Open Food Facts, available under the Open Database License. Built-in food values are typical
            averages. Nutramax is not medical advice.
          </Text>
          <Pressable onPress={() => Linking.openURL('https://world.openfoodfacts.org')}>
            <Text style={{ color: C.brand, marginTop: 6 }}>openfoodfacts.org</Text>
          </Pressable>
          <Button
            title="Erase all data"
            kind="danger"
            style={{ marginTop: 14 }}
            onPress={() => Alert.alert('Erase everything?', 'This cannot be undone. Export a backup first if you want to keep it.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Erase', style: 'destructive', onPress: resetAll }])}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
