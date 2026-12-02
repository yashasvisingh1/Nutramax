// All nutrition maths runs on-device.
export const KCAL_PER_KG = 7700;

export const ACTIVITY = [
  { key: 'sedentary', label: 'Sedentary (desk job, little exercise)', f: 1.2 },
  { key: 'light', label: 'Lightly active (1–3 workouts/week)', f: 1.375 },
  { key: 'moderate', label: 'Moderately active (3–5 workouts/week)', f: 1.55 },
  { key: 'very', label: 'Very active (6–7 workouts/week)', f: 1.725 },
  { key: 'athlete', label: 'Athlete / physical job', f: 1.9 },
];

// Mifflin–St Jeor
export function bmr({ sex, age, heightCm, weightKg }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

export function initialTdee(p) {
  const a = ACTIVITY.find((x) => x.key === p.activity) || ACTIVITY[0];
  return Math.round(bmr(p) * a.f);
}

// rateKgWeek: negative = lose, positive = gain
export function targetsFrom(tdee, p) {
  const floor = p.sex === 'male' ? 1500 : 1200;
  const kcal = Math.max(floor, Math.round(tdee + (p.rateKgWeek * KCAL_PER_KG) / 7));
  const perKg = p.rateKgWeek < 0 ? 2.0 : 1.8;
  const protein = Math.round(perKg * p.weightKg);
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const fiber = Math.round((kcal / 1000) * 14);
  return { kcal, protein, carbs, fat, fiber, waterMl: Math.round(p.weightKg * 35 / 250) * 250 };
}

// ---------- micronutrients ----------
// Daily goals follow ICMR-NIN 2020 RDAs for Indian adults; limits follow WHO/ICMR advice.
// type "goal" = aim to reach, "limit" = try to stay under.
export const MICROS = [
  { key: 'sugar', label: 'Sugar (total)', unit: 'g', type: 'limit', t: (p, kcal) => Math.round((kcal * 0.1) / 4) },
  { key: 'satFat', label: 'Saturated fat', unit: 'g', type: 'limit', t: (p, kcal) => Math.round((kcal * 0.1) / 9) },
  { key: 'chol', label: 'Cholesterol', unit: 'mg', type: 'limit', t: () => 300 },
  { key: 'sodium', label: 'Sodium', unit: 'mg', type: 'limit', t: () => 2000 },
  { key: 'potassium', label: 'Potassium', unit: 'mg', type: 'goal', t: () => 3500 },
  { key: 'calcium', label: 'Calcium', unit: 'mg', type: 'goal', t: () => 1000 },
  { key: 'iron', label: 'Iron', unit: 'mg', type: 'goal', t: (p) => (p.sex === 'male' ? 19 : 29) },
  { key: 'magnesium', label: 'Magnesium', unit: 'mg', type: 'goal', t: (p) => (p.sex === 'male' ? 440 : 370) },
  { key: 'zinc', label: 'Zinc', unit: 'mg', type: 'goal', t: (p) => (p.sex === 'male' ? 17 : 13.2) },
  { key: 'vitA', label: 'Vitamin A', unit: 'µg', type: 'goal', t: (p) => (p.sex === 'male' ? 1000 : 840) },
  { key: 'vitC', label: 'Vitamin C', unit: 'mg', type: 'goal', t: (p) => (p.sex === 'male' ? 80 : 65) },
  { key: 'vitD', label: 'Vitamin D', unit: 'µg', type: 'goal', t: () => 15 },
  { key: 'b12', label: 'Vitamin B12', unit: 'µg', type: 'goal', t: () => 2.5 },
  { key: 'folate', label: 'Folate', unit: 'µg', type: 'goal', t: (p) => (p.sex === 'male' ? 300 : 220) },
];
export const MICRO_KEYS = MICROS.map((m) => m.key);

export function microTargets(profile, kcal) {
  const out = {};
  for (const m of MICROS) out[m.key] = m.t(profile, kcal);
  return out;
}

export function microTotals(entries = []) {
  const sum = {};
  for (const k of MICRO_KEYS) sum[k] = 0;
  let withData = 0;
  for (const e of entries) {
    if (!e.micro) continue;
    withData++;
    for (const k of MICRO_KEYS) sum[k] += e.micro[k] || 0;
  }
  return { sum, withData, total: entries.length };
}

const round = (v) => (v >= 100 ? Math.round(v) : +v.toFixed(v >= 10 ? 1 : 2));

// ---------- dates ----------
export const pad = (n) => String(n).padStart(2, '0');
export const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dkey(new Date());
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return dkey(dt);
}
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}
export function prettyDate(key) {
  const t = today();
  if (key === t) return 'Today';
  if (key === addDays(t, -1)) return 'Yesterday';
  if (key === addDays(t, 1)) return 'Tomorrow';
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

// ---------- totals ----------
export function totals(entries = []) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  for (const e of entries) {
    t.kcal += e.kcal || 0;
    t.protein += e.protein || 0;
    t.carbs += e.carbs || 0;
    t.fat += e.fat || 0;
    t.fiber += e.fiber || 0;
  }
  return t;
}

// nutrients are stored per 100 g (or 100 ml)
export function scale(food, grams) {
  const k = grams / 100;
  return {
    kcal: Math.round(food.kcal * k),
    protein: +(food.protein * k).toFixed(1),
    carbs: +(food.carbs * k).toFixed(1),
    fat: +(food.fat * k).toFixed(1),
    fiber: +((food.fiber || 0) * k).toFixed(1),
    ...(food.micro ? { micro: scaleMicro(food.micro, k) } : {}),
  };
}

function scaleMicro(micro, k) {
  const out = {};
  for (const key of MICRO_KEYS) {
    if (micro[key] != null) out[key] = round(micro[key] * k);
  }
  return out;
}

// ---------- weight trend (exponentially smoothed, like MacroFactor/Hacker's Diet) ----------
export function weightTrend(weights, alpha = 0.1) {
  const keys = Object.keys(weights).sort();
  if (!keys.length) return [];
  const out = [];
  let trend = weights[keys[0]];
  let prevKey = keys[0];
  let prevW = weights[keys[0]];
  out.push({ date: keys[0], weight: prevW, trend });
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const w = weights[k];
    const gap = daysBetween(prevKey, k);
    // fill gaps by linear interpolation so smoothing is per-day
    for (let g = 1; g <= gap; g++) {
      const interp = prevW + ((w - prevW) * g) / gap;
      trend = trend + alpha * (interp - trend);
    }
    out.push({ date: k, weight: w, trend: +trend.toFixed(2) });
    prevKey = k;
    prevW = w;
  }
  return out;
}

// ---------- adaptive expenditure ----------
// Energy balance: expenditure = average intake − (trend change × 7700 / days)
export function estimateExpenditure({ logs, weights, priorTdee, windowDays = 21 }) {
  const end = today();
  const start = addDays(end, -windowDays + 1);
  const trend = weightTrend(weights);
  const inWin = trend.filter((t) => t.date >= start && t.date <= end);
  let intakeDays = 0;
  let intakeSum = 0;
  for (let i = 0; i < windowDays; i++) {
    const k = addDays(start, i);
    const day = logs[k];
    if (day && day.entries && day.entries.length) {
      // skip clearly incomplete days (< 40% of prior) so a forgotten log doesn't skew results
      const t = totals(day.entries).kcal;
      if (t >= priorTdee * 0.4) {
        intakeDays++;
        intakeSum += t;
      }
    }
  }
  const enough = intakeDays >= 7 && inWin.length >= 4;
  if (!enough) {
    return { ready: false, intakeDays, weighIns: inWin.length, tdee: priorTdee };
  }
  // linear regression on the scale readings in the window: smooths water-weight noise
  // without the lag an exponential trend has, so the slope (kg/day) isn't underestimated
  const xs = inWin.map((t) => daysBetween(start, t.date));
  const ys = inWin.map((t) => t.weight);
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  const slope = den ? num / den : 0;
  const avgIntake = intakeSum / intakeDays;
  const observed = avgIntake - slope * KCAL_PER_KG;
  // weight confidence by amount of data, and blend with prior to avoid big jumps
  const conf = Math.min(1, intakeDays / windowDays) * 0.8;
  let tdee = priorTdee + conf * (observed - priorTdee);
  tdee = Math.max(priorTdee - 300, Math.min(priorTdee + 300, tdee));
  return {
    ready: true,
    intakeDays,
    weighIns: inWin.length,
    avgIntake: Math.round(avgIntake),
    kgPerWeek: +(slope * 7).toFixed(2),
    observed: Math.round(observed),
    tdee: Math.round(tdee),
  };
}
