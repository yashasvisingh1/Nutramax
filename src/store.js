import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { today } from './calc';

const KEY = 'nutramax.v1';
const Ctx = createContext(null);

const EMPTY = {
  profile: null, // { name, sex, age, heightCm, weightKg, activity, goal, rateKgWeek }
  tdee: null, // current expenditure estimate
  targets: null, // { kcal, protein, carbs, fat, fiber, waterMl }
  manualTargets: false,
  logs: {}, // { 'YYYY-MM-DD': { entries: [...], waterMl: 0 } }
  weights: {}, // { 'YYYY-MM-DD': kg }
  customFoods: [],
  recents: [], // food snapshots, newest first
  lastCheckin: null,
  checkins: [], // { date, tdee, kcal }
  identity: null, // { sk, pk } Nostr key for groups (never leaves the phone except in your own backup)
  groups: [], // { key, tag, name, relays, joinedAt }
  groupData: {}, // { [tag]: { members: { [pk]: { name, status, at } }, messages: [...] } }
  share: { meals: true, weight: 'kg' }, // weight: 'kg' | 'pct' | 'off'
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function StoreProvider({ children }) {
  const [state, setState] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setState({ ...EMPTY, ...JSON.parse(raw) });
      } catch (e) {
        console.warn('load failed', e);
      }
      setReady(true);
    })();
  }, []);

  // debounced persistence — everything stays on the device
  useEffect(() => {
    if (!ready) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch((e) => console.warn('save failed', e));
    }, 300);
  }, [state, ready]);

  const update = useCallback((fn) => setState((s) => ({ ...s, ...fn(s) })), []);

  const api = {
    state,
    ready,
    update,
    setProfile: (profile, tdee, targets) =>
      update(() => ({ profile, tdee, targets, weights: { [today()]: profile.weightKg } })),
    addEntry: (date, entry, food) =>
      update((s) => {
        const day = s.logs[date] || { entries: [], waterMl: 0 };
        const e = { id: uid(), time: Date.now(), ...entry };
        const recents = food
          ? [food, ...s.recents.filter((r) => r.id !== food.id)].slice(0, 30)
          : s.recents;
        return { logs: { ...s.logs, [date]: { ...day, entries: [...day.entries, e] } }, recents };
      }),
    removeEntry: (date, id) =>
      update((s) => {
        const day = s.logs[date];
        if (!day) return {};
        return { logs: { ...s.logs, [date]: { ...day, entries: day.entries.filter((e) => e.id !== id) } } };
      }),
    copyDay: (from, to) =>
      update((s) => {
        const src = s.logs[from];
        if (!src || !src.entries.length) return {};
        const dst = s.logs[to] || { entries: [], waterMl: 0 };
        const copies = src.entries.map((e) => ({ ...e, id: uid(), time: Date.now() }));
        return { logs: { ...s.logs, [to]: { ...dst, entries: [...dst.entries, ...copies] } } };
      }),
    addWater: (date, ml) =>
      update((s) => {
        const day = s.logs[date] || { entries: [], waterMl: 0 };
        return { logs: { ...s.logs, [date]: { ...day, waterMl: Math.max(0, (day.waterMl || 0) + ml) } } };
      }),
    logWeight: (date, kg) =>
      update((s) => {
        const weights = { ...s.weights };
        if (kg == null) delete weights[date];
        else weights[date] = kg;
        return { weights };
      }),
    addCustomFood: (food) => {
      const f = { ...food, id: 'c_' + uid(), source: 'custom' };
      update((s) => ({ customFoods: [f, ...s.customFoods] }));
      return f;
    },
    removeCustomFood: (id) => update((s) => ({ customFoods: s.customFoods.filter((f) => f.id !== id) })),
    addGroup: (g) =>
      update((s) => (s.groups.some((x) => x.tag === g.tag) ? {} : { groups: [...s.groups, g] })),
    removeGroup: (tag) =>
      update((s) => {
        const groupData = { ...s.groupData };
        delete groupData[tag];
        return { groups: s.groups.filter((g) => g.tag !== tag), groupData };
      }),
    importAll: (obj) => setState({ ...EMPTY, ...obj }),
    resetAll: () => setState(EMPTY),
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
