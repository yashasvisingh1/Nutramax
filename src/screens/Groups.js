import React, { useState } from 'react';
import { ScrollView, View, Text, TextInput, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useGroups } from '../groups/sync';
import { C, S } from '../theme';
import { Button, Chip } from '../components/ui';
import { today } from '../calc';

export default function Groups({ navigation }) {
  const { state, update } = useStore();
  const groups = useGroups();
  const [name, setName] = useState(state.profile.name || '');
  const [newGroup, setNewGroup] = useState('');
  const [code, setCode] = useState('');
  const needsName = !state.profile.name;

  const saveName = () => {
    const n = name.trim();
    if (!n) return;
    update((s) => ({ profile: { ...s.profile, name: n.slice(0, 30) } }));
  };

  const join = (c) => {
    const r = groups.joinGroup(c);
    if (r.error) {
      if (r.tag) navigation.navigate('GroupDetail', { tag: r.tag });
      else Alert.alert('Could not join', r.error);
      return;
    }
    setCode('');
    navigation.navigate('GroupDetail', { tag: r.group.tag });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Text style={[S.h1, { marginHorizontal: 20 }]}>Groups</Text>
        <Text style={[S.label, { marginHorizontal: 20, marginBottom: 12 }]}>
          {state.groups.length ? `${groups.connected} of ${groups.relayCount} relays connected` : 'Keep each other on track. No sign-up, no Nutramax server.'}
        </Text>

        {needsName && (
          <View style={S.card}>
            <Text style={S.h2}>Your name in groups</Text>
            <Text style={[S.label, { marginBottom: 8 }]}>Members see this next to your progress.</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput style={[S.input, { flex: 1 }]} value={name} onChangeText={setName} placeholder="Name" />
              <Button title="Save" disabled={!name.trim()} onPress={saveName} />
            </View>
          </View>
        )}

        {state.groups.map((g) => {
          const gd = state.groupData[g.tag] || { members: {}, messages: [] };
          const others = Object.keys(gd.members).filter((pk) => pk !== groups.myPk);
          const onTarget = Object.values(gd.members).filter((m) => {
            const d = m.status?.days?.[today()];
            return d && Math.abs(d.k - d.t) <= d.t * 0.1;
          }).length;
          const last = gd.messages[gd.messages.length - 1];
          return (
            <Pressable key={g.tag} onPress={() => navigation.navigate('GroupDetail', { tag: g.tag })} style={S.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={S.h2}>{g.name}</Text>
                <Text style={{ color: C.brand, fontWeight: '700' }}>Open ›</Text>
              </View>
              <Text style={S.label}>
                {others.length ? `${others.length + 1} members · ${onTarget} on target today` : 'Waiting for members. Share the invite.'}
              </Text>
              {last && (
                <Text style={[S.body, { marginTop: 6 }]} numberOfLines={1}>
                  {last.pk === groups.myPk ? 'You' : last.name}: {last.text}
                </Text>
              )}
            </Pressable>
          );
        })}

        <View style={S.card}>
          <Text style={S.h2}>Create a group</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <TextInput style={[S.input, { flex: 1 }]} value={newGroup} onChangeText={setNewGroup} placeholder="e.g. Office fat-loss squad" />
            <Button
              title="Create"
              disabled={!newGroup.trim() || needsName}
              onPress={() => {
                const g = groups.createGroup(newGroup);
                setNewGroup('');
                navigation.navigate('GroupDetail', { tag: g.tag, showInvite: true });
              }}
            />
          </View>
        </View>

        <View style={S.card}>
          <Text style={S.h2}>Join a group</Text>
          <Text style={[S.label, { marginBottom: 8 }]}>Scan a friend's invite QR, or paste the invite they sent you.</Text>
          <Button title="Scan invite QR" kind="ghost" disabled={needsName} onPress={() => navigation.navigate('QRScan')} style={{ marginBottom: 8 }} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput style={[S.input, { flex: 1 }]} value={code} onChangeText={setCode} placeholder="nutramax1.…" autoCapitalize="none" autoCorrect={false} />
            <Button title="Join" disabled={!code.trim() || needsName} onPress={() => join(code)} />
          </View>
        </View>

        <View style={S.card}>
          <Text style={S.h2}>What you share</Text>
          <Text style={[S.label, { marginBottom: 8 }]}>Goes to every group you're in: daily calories vs target, logging streak, and the options below.</Text>
          <Text style={[S.body, { marginBottom: 6 }]}>Meals (food names, today and yesterday)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <Chip label="Share" active={state.share.meals} onPress={() => update((s) => ({ share: { ...s.share, meals: true } }))} />
            <Chip label="Hide" active={!state.share.meals} onPress={() => update((s) => ({ share: { ...s.share, meals: false } }))} />
          </View>
          <Text style={[S.body, { marginTop: 6, marginBottom: 6 }]}>Weekly weight change</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {[['kg', 'In kg'], ['pct', 'As % only'], ['off', 'Hide']].map(([k, l]) => (
              <Chip key={k} label={l} active={state.share.weight === k} onPress={() => update((s) => ({ share: { ...s.share, weight: k } }))} />
            ))}
          </View>
        </View>

        <Text style={[S.label, { marginHorizontal: 20 }]}>
          How it works: group updates travel through free public Nostr relays, encrypted with a key that only exists in the invite. Relays can
          see that an anonymous key posted something, and when, but not what. Anyone you give the invite to can read the group, so share it
          only with people you trust.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
