import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, View, Text, TextInput, Pressable, Alert, Share, KeyboardAvoidingView, Platform } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useStore } from '../store';
import { useGroups } from '../groups/sync';
import { makeInvite } from '../groups/crypto';
import { C, S, MEALS } from '../theme';
import { Button, Chip } from '../components/ui';
import { today, addDays } from '../calc';

function timeAgo(ts) {
  const s = Math.max(0, Date.now() / 1000 - ts);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

function Member({ m, isMe, expanded, onToggle }) {
  const st = m.status;
  const d = st?.days?.[today()];
  const pct = d ? d.k / d.t : 0;
  const week = st ? Object.entries(st.days || {}).filter(([k]) => k >= addDays(today(), -6)) : [];
  const onTarget = week.filter(([, v]) => Math.abs(v.k - v.t) <= v.t * 0.1).length;
  const w = st?.w;
  const meals = st?.meals?.[today()];
  return (
    <Pressable onPress={onToggle} style={{ paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.line }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={S.h2}>{isMe ? `${m.name} (you)` : m.name}</Text>
        <Text style={S.label}>{m.at ? timeAgo(m.at) : 'no update yet'}</Text>
      </View>
      {st ? (
        <>
          <View style={{ height: 8, backgroundColor: C.line, borderRadius: 4, marginVertical: 8 }}>
            <View style={{ width: `${Math.min(100, pct * 100)}%`, height: 8, borderRadius: 4, backgroundColor: pct > 1.1 ? C.danger : pct >= 0.9 ? C.fat : C.brand }} />
          </View>
          <Text style={S.body}>
            {d ? `${d.k} of ${d.t} kcal today` : 'Nothing logged today yet'}
          </Text>
          <Text style={S.label}>
            {st.streak ? `${st.streak}-day logging streak · ` : ''}on target {onTarget}/7 days
            {w ? ` · weight ${w.kg != null ? `${w.kg > 0 ? '+' : ''}${w.kg} kg` : `${w.pct > 0 ? '+' : ''}${w.pct}%`}/week` : ''}
          </Text>
          {expanded &&
            (meals && meals.length ? (
              <View style={{ marginTop: 8 }}>
                {MEALS.map((meal) => {
                  const items = meals.filter((x) => x[0] === meal);
                  if (!items.length) return null;
                  return (
                    <View key={meal} style={{ marginBottom: 6 }}>
                      <Text style={[S.label, { fontWeight: '700' }]}>{meal}</Text>
                      {items.map((x, i) => (
                        <Text key={i} style={S.body}>
                          {x[1]} · {x[2]} kcal
                        </Text>
                      ))}
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={[S.label, { marginTop: 6 }]}>{st.meals ? 'No meals logged today.' : 'Meals are private.'}</Text>
            ))}
        </>
      ) : (
        <Text style={S.label}>Has only chatted so far.</Text>
      )}
    </Pressable>
  );
}

export default function GroupDetail({ navigation, route }) {
  const { tag } = route.params;
  const { state, removeGroup } = useStore();
  const groups = useGroups();
  const group = state.groups.find((g) => g.tag === tag);
  const gd = state.groupData[tag] || { members: {}, messages: [] };
  const [tab, setTab] = useState('board');
  const [showInvite, setShowInvite] = useState(!!route.params.showInvite);
  const [expanded, setExpanded] = useState(null);
  const [msg, setMsg] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (group) navigation.setOptions({ title: group.name });
  }, [group?.name]);

  if (!group) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 20 }}>
        <Text style={S.body}>This group was removed.</Text>
      </View>
    );
  }

  const invite = makeInvite(group);
  const members = Object.entries(gd.members).sort(([a, x], [b, y]) => (a === groups.myPk ? -1 : b === groups.myPk ? 1 : (y.at || 0) - (x.at || 0)));

  const leave = () =>
    Alert.alert('Leave group?', 'It disappears from this phone. Others keep their copy. To fully remove someone, start a new group and invite only the people you want.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          navigation.goBack();
          removeGroup(tag);
        },
      },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12 }}>
        <Chip label="Board" active={tab === 'board'} onPress={() => setTab('board')} />
        <Chip label={`Chat${gd.messages.length ? ` (${gd.messages.length})` : ''}`} active={tab === 'chat'} onPress={() => setTab('chat')} />
        <Chip label="Invite" active={showInvite} onPress={() => setShowInvite(!showInvite)} />
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: 30 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => tab === 'chat' && scrollRef.current?.scrollToEnd({ animated: false })}
      >
        {showInvite && (
          <View style={[S.card, { alignItems: 'center' }]}>
            <Text style={[S.h2, { marginBottom: 4 }]}>Invite people</Text>
            <Text style={[S.label, { textAlign: 'center', marginBottom: 12 }]}>They scan this in Nutramax → Groups → Scan invite, or paste the code you send them.</Text>
            <View style={{ padding: 12, backgroundColor: '#fff', borderRadius: 12 }}>
              <QRCode value={invite} size={220} />
            </View>
            <Button
              title="Send invite code"
              style={{ marginTop: 12, alignSelf: 'stretch' }}
              onPress={() => Share.share({ message: `Join my Nutramax group "${group.name}": open Nutramax → Groups → paste this code:\n\n${invite}` })}
            />
            <Text style={[S.label, { marginTop: 8, textAlign: 'center' }]}>Anyone with this code can read the group. Only share it with people you trust.</Text>
          </View>
        )}

        {tab === 'board' ? (
          <View style={S.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Text style={S.h2}>Today</Text>
              <Pressable onPress={groups.refresh} hitSlop={10}>
                <Text style={{ color: C.brand, fontWeight: '700' }}>Refresh</Text>
              </Pressable>
            </View>
            <Text style={[S.label, { marginBottom: 4 }]}>Tap someone to see what they ate today.</Text>
            {members.length === 0 && <Text style={[S.body, { paddingVertical: 12 }]}>No updates yet. Your own status appears once a relay connects ({groups.connected} connected).</Text>}
            {members.map(([pk, m]) => (
              <Member key={pk} m={m} isMe={pk === groups.myPk} expanded={expanded === pk} onToggle={() => setExpanded(expanded === pk ? null : pk)} />
            ))}
          </View>
        ) : (
          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            {gd.messages.length === 0 && <Text style={[S.label, { textAlign: 'center', marginVertical: 20 }]}>No messages yet. Say hi!</Text>}
            {gd.messages.map((m) => {
              const mine = m.pk === groups.myPk;
              return (
                <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', marginBottom: 8 }}>
                  {!mine && <Text style={[S.label, { marginLeft: 4 }]}>{m.name}</Text>}
                  <View style={{ backgroundColor: mine ? C.brand : C.card, borderRadius: 14, padding: 10, borderWidth: mine ? 0 : 1, borderColor: C.line }}>
                    <Text style={{ color: mine ? '#fff' : C.ink, fontSize: 16 }}>{m.text}</Text>
                  </View>
                  <Text style={[S.label, { fontSize: 11, alignSelf: mine ? 'flex-end' : 'flex-start', marginHorizontal: 4 }]}>{timeAgo(m.ts)}</Text>
                </View>
              );
            })}
          </View>
        )}

        {tab === 'board' && <Button title="Leave group" kind="ghost" style={{ marginHorizontal: 16, marginTop: 8 }} onPress={leave} />}
      </ScrollView>

      {tab === 'chat' && (
        <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg }}>
          <TextInput style={[S.input, { flex: 1 }]} value={msg} onChangeText={setMsg} placeholder="Message" maxLength={500} />
          <Button
            title="Send"
            disabled={!msg.trim()}
            onPress={() => {
              if (groups.sendMessage(tag, msg)) setMsg('');
              else Alert.alert('Not sent', 'No relay connection yet. Check your internet and try again.');
            }}
          />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
