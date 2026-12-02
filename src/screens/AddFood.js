import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, FlatList, Pressable, ActivityIndicator } from 'react-native';
import { useStore } from '../store';
import { C, S } from '../theme';
import { Button, Chip } from '../components/ui';
import { searchLocal } from '../foods';
import { searchOnline } from '../openfoodfacts';

function Row({ f, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: pressed ? C.brandSoft : 'transparent' }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={[S.body, { flex: 1, marginRight: 10 }]} numberOfLines={2}>
          {f.name}
        </Text>
        <Text style={[S.body, { fontWeight: '700' }]}>{Math.round((f.kcal * f.servings[0].g) / 100)}</Text>
      </View>
      <Text style={S.label} numberOfLines={1}>
        {f.brand ? f.brand + ' · ' : ''}
        {f.servings[0].label} · {f.source === 'off' ? 'Open Food Facts' : f.source === 'custom' ? 'My food' : 'Nutramax list'}
      </Text>
    </Pressable>
  );
}

export default function AddFood({ navigation, route }) {
  const { date, meal } = route.params;
  const { state, addEntry } = useStore();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState(state.recents.length ? 'recent' : 'all');
  const [online, setOnline] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [quick, setQuick] = useState({ kcal: '', protein: '', name: '' });

  const local = useMemo(() => searchLocal(q, state.customFoods), [q, state.customFoods]);
  const list = tab === 'recent' && !q ? state.recents : tab === 'online' ? online || [] : local;

  const goOnline = async () => {
    if (!q.trim()) return;
    setTab('online');
    setLoading(true);
    setErr('');
    try {
      setOnline(await searchOnline(q.trim()));
    } catch (e) {
      setErr('Could not reach Open Food Facts. Check your connection — the built-in list still works offline.');
      setOnline([]);
    }
    setLoading(false);
  };

  const open = (food) => navigation.navigate('FoodDetail', { food, date, meal });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ padding: 16, paddingBottom: 8 }}>
        <Text style={[S.label, { marginBottom: 6 }]}>Adding to {meal}</Text>
        <TextInput
          style={S.input}
          placeholder="Search: roti, dal, paneer, Amul…"
          value={q}
          onChangeText={(v) => {
            setQ(v);
            if (tab !== 'all') setTab('all');
          }}
          onSubmitEditing={goOnline}
          returnKeyType="search"
          autoFocus
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
          <Chip label="Recent" active={tab === 'recent'} onPress={() => setTab('recent')} />
          <Chip label="All foods" active={tab === 'all'} onPress={() => setTab('all')} />
          <Chip label="Search online" active={tab === 'online'} onPress={goOnline} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="Scan barcode" kind="ghost" style={{ flex: 1 }} onPress={() => navigation.navigate('Scanner', { date, meal })} />
          <Button title="Create food" kind="ghost" style={{ flex: 1 }} onPress={() => navigation.navigate('CustomFood', { date, meal })} />
        </View>
        <Button title="Speak a meal" kind="ghost" style={{ marginTop: 8 }} onPress={() => navigation.navigate('Voice', { date })} />
      </View>

      {loading ? (
        <ActivityIndicator color={C.brand} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(f) => f.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <Row f={item} onPress={() => open(item)} />}
          ListEmptyComponent={
            <Text style={[S.label, { padding: 20, textAlign: 'center' }]}>
              {err ||
                (tab === 'recent'
                  ? 'Foods you log will show up here.'
                  : tab === 'online'
                  ? 'No packaged foods found. Try another spelling or create the food.'
                  : 'Nothing in the offline list. Tap "Search online" or create it.')}
            </Text>
          }
          ListFooterComponent={
            <View style={[S.card, { marginTop: 16 }]}>
              <Text style={S.h2}>Quick add</Text>
              <Text style={[S.label, { marginBottom: 10 }]}>When you just know the numbers.</Text>
              <TextInput style={[S.input, { marginBottom: 8 }]} placeholder="Label (optional)" value={quick.name} onChangeText={(name) => setQuick({ ...quick, name })} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={[S.input, { flex: 1 }]} keyboardType="number-pad" placeholder="kcal" value={quick.kcal} onChangeText={(kcal) => setQuick({ ...quick, kcal })} />
                <TextInput style={[S.input, { flex: 1 }]} keyboardType="decimal-pad" placeholder="protein g" value={quick.protein} onChangeText={(protein) => setQuick({ ...quick, protein })} />
                <Button
                  title="Add"
                  disabled={!Number(quick.kcal)}
                  onPress={() => {
                    addEntry(date, {
                      meal,
                      name: quick.name.trim() || 'Quick add',
                      portion: 'quick add',
                      kcal: Math.round(Number(quick.kcal)),
                      protein: Number(quick.protein) || 0,
                      carbs: 0,
                      fat: 0,
                      fiber: 0,
                    });
                    navigation.goBack();
                  }}
                />
              </View>
            </View>
          }
        />
      )}
    </View>
  );
}
