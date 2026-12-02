// Keeps groups in sync through public Nostr relays. Nothing here talks to a server of ours.
// Each member publishes one encrypted "status" (replaced on every update) and encrypted chat
// messages. Everyone in the group subscribes to the group's tag and decrypts with the group key.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useStore } from '../store';
import { RelayPool } from './relay';
import { newIdentity, randomHex, groupTag, encryptJson, decryptJson, signEvent, verifyEvent, parseInvite, DEFAULT_RELAYS } from './crypto';
import { today, addDays, totals, weightTrend } from '../calc';

const KIND = 30078; // NIP-78 application data; addressable, so each person's status replaces itself
const MAX_MESSAGES = 300;
const Ctx = createContext(null);

export function buildStatus(state) {
  const t = today();
  const days = {};
  for (let i = 0; i < 7; i++) {
    const k = addDays(t, -i);
    const entries = state.logs[k]?.entries;
    if (entries && entries.length) days[k] = { k: Math.round(totals(entries).kcal), t: state.targets.kcal };
  }
  let meals;
  if (state.share.meals) {
    meals = {};
    for (const k of [t, addDays(t, -1)]) {
      const entries = state.logs[k]?.entries;
      if (entries && entries.length) meals[k] = entries.slice(0, 40).map((e) => [e.meal, String(e.name).slice(0, 60), e.kcal]);
    }
  }
  let streak = 0;
  let d = state.logs[t]?.entries?.length ? t : addDays(t, -1);
  while (state.logs[d]?.entries?.length && streak < 999) {
    streak++;
    d = addDays(d, -1);
  }
  let w = null;
  if (state.share.weight !== 'off') {
    const tr = weightTrend(state.weights);
    const latest = tr[tr.length - 1];
    const weekAgo = [...tr].reverse().find((x) => x.date <= addDays(t, -7));
    if (latest && weekAgo) {
      const kg = +(latest.trend - weekAgo.trend).toFixed(2);
      const pct = +((kg / weekAgo.trend) * 100).toFixed(2);
      w = state.share.weight === 'kg' ? { kg, pct } : { pct };
    }
  }
  return { v: 1, type: 'status', name: (state.profile?.name || 'Member').slice(0, 30), days, meals, streak, w };
}

function cleanText(s, max) {
  return typeof s === 'string' ? s.slice(0, max) : '';
}

export function GroupsProvider({ children }) {
  const { state, ready, update } = useStore();
  const [connected, setConnected] = useState(0);
  const poolRef = useRef(null);
  const bufferRef = useRef([]);
  const flushTimer = useRef(null);
  const lastPublished = useRef({});
  const groupsRef = useRef(state.groups);
  groupsRef.current = state.groups;
  const stateRef = useRef(state);
  stateRef.current = state;

  const relays = useMemo(() => [...new Set(state.groups.flatMap((g) => g.relays || DEFAULT_RELAYS))].sort(), [state.groups]);
  const relayKey = relays.join('|');
  const tagsKey = state.groups.map((g) => g.tag).sort().join('|');

  // apply incoming events in small batches so a burst from the relays is one state update
  const flush = useCallback(() => {
    flushTimer.current = null;
    const batch = bufferRef.current;
    bufferRef.current = [];
    if (!batch.length) return;
    update((s) => {
      const groupData = { ...s.groupData };
      for (const { tag, ev, payload } of batch) {
        const gd = groupData[tag] ? { members: { ...groupData[tag].members }, messages: groupData[tag].messages || [] } : { members: {}, messages: [] };
        const name = cleanText(payload.name, 30) || 'Member';
        if (payload.type === 'status') {
          const prev = gd.members[ev.pubkey];
          if (!prev || (prev.at || 0) <= ev.created_at) gd.members[ev.pubkey] = { name, status: payload, at: ev.created_at };
        } else if (payload.type === 'msg') {
          const text = cleanText(payload.text, 500).trim();
          if (text && !gd.messages.some((m) => m.id === ev.id)) {
            gd.messages = [...gd.messages, { id: ev.id, pk: ev.pubkey, name, text, ts: ev.created_at }]
              .sort((a, b) => a.ts - b.ts)
              .slice(-MAX_MESSAGES);
          }
          if (!gd.members[ev.pubkey]) gd.members[ev.pubkey] = { name, status: null, at: 0 };
        }
        groupData[tag] = gd;
      }
      return { groupData };
    });
  }, [update]);

  const onEvent = useCallback(
    (ev) => {
      if (ev.kind !== KIND || !Array.isArray(ev.tags)) return;
      const tagVal = ev.tags.find((x) => x[0] === 'g')?.[1];
      const group = groupsRef.current.find((g) => g.tag === tagVal);
      if (!group || !verifyEvent(ev)) return;
      const payload = decryptJson(group.key, ev.content);
      if (!payload || typeof payload !== 'object' || payload.v !== 1) return;
      bufferRef.current.push({ tag: group.tag, ev, payload });
      if (!flushTimer.current) flushTimer.current = setTimeout(flush, 400);
    },
    [flush]
  );

  // one pool for all groups, rebuilt only when the relay list changes
  useEffect(() => {
    if (!ready || !relays.length) return;
    const pool = new RelayPool(relays, setConnected);
    poolRef.current = pool;
    lastPublished.current = {};
    return () => {
      pool.close();
      if (poolRef.current === pool) poolRef.current = null;
      setConnected(0);
    };
  }, [ready, relayKey]);

  // subscribe to every group's tag
  useEffect(() => {
    const pool = poolRef.current;
    if (!pool || !state.groups.length) return;
    const since = Math.floor(Date.now() / 1000) - 14 * 86400;
    const unsub = pool.subscribe([{ kinds: [KIND], '#g': state.groups.map((g) => g.tag), since, limit: 1000 }], onEvent);
    return unsub;
  }, [relayKey, tagsKey, onEvent]);

  const publish = useCallback((group, payload, dTag) => {
    const pool = poolRef.current;
    const id = stateRef.current.identity;
    if (!pool || !id) return null;
    const ev = signEvent(id, { kind: KIND, tags: [['d', dTag], ['g', group.tag]], content: encryptJson(group.key, payload) });
    pool.publish(ev);
    return ev;
  }, []);

  const publishStatus = useCallback(
    (force) => {
      const s = stateRef.current;
      if (!s.identity || !s.profile) return;
      const status = buildStatus(s);
      const sig = JSON.stringify(status);
      for (const g of s.groups) {
        if (!force && lastPublished.current[g.tag] === sig) continue;
        const ev = publish(g, status, g.tag + ':s');
        if (ev) {
          lastPublished.current[g.tag] = sig;
          // show our own status right away too
          bufferRef.current.push({ tag: g.tag, ev, payload: status });
          if (!flushTimer.current) flushTimer.current = setTimeout(flush, 400);
        }
      }
    },
    [publish, flush]
  );

  // publish a few seconds after anything we share changes (coalesces bursts of logging)
  useEffect(() => {
    if (!ready || !state.groups.length) return;
    const t = setTimeout(() => publishStatus(false), 4000);
    return () => clearTimeout(t);
  }, [ready, state.logs, state.weights, state.targets, state.share, state.profile?.name, tagsKey, connected > 0, publishStatus]);

  // when the app comes back to the foreground: reconnect and refresh
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active' && poolRef.current) {
        poolRef.current.wake();
        setTimeout(() => publishStatus(false), 1500);
      }
    });
    return () => sub.remove();
  }, [publishStatus]);

  const ensureIdentity = () => {
    if (stateRef.current.identity) return stateRef.current.identity;
    const id = newIdentity();
    update(() => ({ identity: id }));
    stateRef.current = { ...stateRef.current, identity: id };
    return id;
  };

  const api = {
    connected,
    relayCount: relays.length,
    myPk: state.identity?.pk,
    createGroup: (name) => {
      ensureIdentity();
      const key = randomHex(32);
      const g = { key, tag: groupTag(key), name: name.trim().slice(0, 40) || 'My group', relays: DEFAULT_RELAYS, joinedAt: Date.now() };
      update((s) => ({ groups: [...s.groups, g] }));
      return g;
    },
    joinGroup: (code) => {
      const inv = parseInvite(code);
      if (!inv) return { error: 'That is not a valid Nutramax invite.' };
      const tag = groupTag(inv.key);
      if (stateRef.current.groups.some((g) => g.tag === tag)) return { error: 'You are already in this group.', tag };
      ensureIdentity();
      const g = { key: inv.key, tag, name: inv.name, relays: inv.relays, joinedAt: Date.now() };
      update((s) => ({ groups: [...s.groups, g] }));
      return { group: g };
    },
    sendMessage: (tag, text) => {
      const g = stateRef.current.groups.find((x) => x.tag === tag);
      const t = text.trim().slice(0, 500);
      if (!g || !t) return false;
      const payload = { v: 1, type: 'msg', name: (stateRef.current.profile?.name || 'Member').slice(0, 30), text: t };
      const ev = publish(g, payload, g.tag + ':m:' + randomHex(6));
      if (!ev) return false;
      bufferRef.current.push({ tag: g.tag, ev, payload });
      flush();
      return true;
    },
    refresh: () => {
      poolRef.current?.wake();
      publishStatus(true);
    },
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useGroups = () => useContext(Ctx);
