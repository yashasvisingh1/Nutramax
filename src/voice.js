// Turns a spoken sentence into food log items, fully on-device.
// "two rotis and one and a half katori dal for lunch, a glass of water"
import { FOODS } from './foods';

const NUM = {
  a: 1, an: 1, one: 1, single: 1, two: 2, couple: 2, three: 3, few: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20,
  half: 0.5, quarter: 0.25, dozen: 12,
};

// unit word → words to look for in a serving label
const UNITS = {
  katori: ['katori', 'bowl'], katoris: ['katori', 'bowl'], bowl: ['bowl', 'katori'], bowls: ['bowl', 'katori'],
  cup: ['cup', 'katori', 'glass'], cups: ['cup', 'katori', 'glass'], glass: ['glass', 'cup'], glasses: ['glass', 'cup'],
  plate: ['plate'], plates: ['plate'], piece: ['piece'], pieces: ['piece'], slice: ['slice'], slices: ['slice'],
  scoop: ['scoop'], scoops: ['scoop'], handful: ['handful'], handfuls: ['handful'],
  tablespoon: ['tbsp'], tablespoons: ['tbsp'], tbsp: ['tbsp'], spoon: ['tsp', 'tbsp'], spoons: ['tsp', 'tbsp'],
  teaspoon: ['tsp'], teaspoons: ['tsp'], tsp: ['tsp'], pack: ['pack'], packet: ['pack'], can: ['can'], pint: ['pint'],
  gram: 'g', grams: 'g', g: 'g', gm: 'g', gms: 'g', ml: 'g', millilitre: 'g', milliliter: 'g', millilitres: 'g', milliliters: 'g',
};

const FILLER = new Set(
  ('i i\'ve ive had have ate eaten eat drank drink drinking eating having for my the of some today just also then in at with and ' +
  'about around approximately like um uh okay ok so me log add please this morning tonight yesterday plus').split(' ')
);

// common spoken names → exact built-in food name
const ALIAS = {
  roti: 'Roti / Chapati (plain)', chapati: 'Roti / Chapati (plain)', chapatti: 'Roti / Chapati (plain)', phulka: 'Phulka',
  dal: 'Dal (toor/arhar, tadka)', daal: 'Dal (toor/arhar, tadka)', dhal: 'Dal (toor/arhar, tadka)',
  rice: 'White rice (cooked)', chawal: 'White rice (cooked)', egg: 'Whole egg (boiled)', 'boiled egg': 'Whole egg (boiled)',
  chai: 'Chai (milk, sugar)', tea: 'Chai (milk, sugar)', coffee: 'Coffee (milk, sugar)', milk: 'Milk (toned, 3% fat)',
  curd: 'Curd / dahi', dahi: 'Curd / dahi', yogurt: 'Curd / dahi', chaas: 'Buttermilk / chaas', buttermilk: 'Buttermilk / chaas',
  dosa: 'Plain dosa', paratha: 'Paratha (plain)', chole: 'Chana masala / chole', rajma: 'Rajma masala', bread: 'White bread',
  oats: 'Oats porridge with milk', whey: 'Whey protein (1 scoop typical)', 'protein shake': 'Whey protein (1 scoop typical)',
  'protein powder': 'Whey protein (1 scoop typical)', biryani: 'Chicken biryani', chicken: 'Chicken curry', khichdi: 'Khichdi (dal-rice)',
  salad: 'Green salad (cucumber, tomato, onion)', sabzi: 'Mixed veg sabzi', sabji: 'Mixed veg sabzi', maggi: 'Maggi / instant noodles (cooked)',
  noodles: 'Veg hakka noodles', momos: 'Momos (veg, steamed)', momo: 'Momos (veg, steamed)', peanuts: 'Peanuts (roasted)',
  nuts: 'Almonds', chana: 'Roasted chana', sprouts: 'Sprouts chaat', pakora: 'Pakora / bhajji', pakoda: 'Pakora / bhajji',
  bhaji: 'Pav bhaji (bhaji only)', 'pav bhaji': 'Pav bhaji (bhaji only)', chips: 'Potato chips', biscuit: 'Biscuits (Marie type)',
  coke: 'Cola / soft drink', cola: 'Cola / soft drink', pepsi: 'Cola / soft drink', 'soft drink': 'Cola / soft drink',
  chocolate: 'Dark chocolate (70%)', 'ice cream': 'Ice cream (vanilla)', omelet: 'Omelette (2 eggs, little oil)',
  omelette: 'Omelette (2 eggs, little oil)', fish: 'Fish curry', mutton: 'Mutton curry', paneer: 'Paneer bhurji',
  tofu: 'Tofu (firm)', quinoa: 'Quinoa (cooked)', lassi: 'Lassi (sweet)', ghee: 'Ghee', oil: 'Cooking oil',
};

const MEALS = [
  [/\b(breakfast|nashta)\b/, 'Breakfast'],
  [/\blunch\b/, 'Lunch'],
  [/\b(dinner|supper)\b/, 'Dinner'],
  [/\b(snacks?|evening snack)\b/, 'Snacks'],
];

export function mealForTime(d = new Date()) {
  const h = d.getHours();
  if (h < 11) return 'Breakfast';
  if (h < 16) return 'Lunch';
  if (h < 19) return 'Snacks';
  return 'Dinner';
}

function singular(w) {
  if (w.length <= 3 || w.endsWith('ss')) return w;
  if (w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.endsWith('oes')) return w.slice(0, -2);
  if (w.endsWith('s')) return w.slice(0, -1);
  return w;
}
const words = (s) => s.toLowerCase().replace(/[^a-z0-9.\s]/g, ' ').split(/\s+/).filter(Boolean);

function nameTokens(name) {
  return words(name).map(singular);
}

const INDEX_CACHE = new WeakMap();
function indexFoods(foods) {
  let idx = INDEX_CACHE.get(foods);
  if (!idx) {
    idx = foods.map((f) => ({ f, t: nameTokens(f.name), n: f.name.toLowerCase() }));
    INDEX_CACHE.set(foods, idx);
  }
  return idx;
}

// best food candidates for a list of query words
export function matchFood(qWords, foods) {
  const q = qWords.map(singular);
  const phrase = q.join(' ');
  const results = [];
  const aliasName = ALIAS[phrase] || ALIAS[qWords.join(' ')];
  for (const { f, t, n } of indexFoods(foods)) {
    let hits = 0;
    for (const w of q) if (t.some((x) => x === w || (w.length >= 4 && (x.startsWith(w) || w.startsWith(x) && x.length >= 4)))) hits++;
    if (!hits) continue;
    let score = hits / q.length - 0.04 * Math.max(0, t.length - hits);
    if (n.startsWith(phrase)) score += 0.15;
    if (f.source === 'custom') score += 0.1; // your own versions first
    if (aliasName && f.name === aliasName) score += 1;
    results.push({ f, score });
  }
  if (aliasName && !results.some((r) => r.f.name === aliasName)) {
    const f = foods.find((x) => x.name === aliasName);
    if (f) results.push({ f, score: 1 });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, 4).map((r) => r.f);
}

export function pickServing(food, unitHint) {
  if (unitHint === 'g') return { label: 'grams', g: 1 };
  if (Array.isArray(unitHint)) {
    for (const u of unitHint) {
      const s = food.servings.find((sv) => sv.label.toLowerCase().includes(u));
      if (s) return s;
    }
  }
  return food.servings[0];
}

// returns { meal, items: [{ text, qty, unitHint, candidates, food, serving }], water }
export function parseUtterance(text, foods = FOODS, now = new Date()) {
  let s = ' ' + text.toLowerCase().replace(/[’']/g, '') + ' ';
  let meal = null;
  for (const [re, m] of MEALS) {
    if (re.test(s)) {
      meal = m;
      s = s.replace(new RegExp('\\b(for|at|in)?\\s*' + re.source.replace(/\\b/g, '') + '\\b', 'g'), ' ');
    }
  }
  // "one and a half" / "2 and a half" → 1.5 / 2.5 before splitting on "and"
  s = s.replace(/\b(\d+(?:\.\d+)?|[a-z]+)\s+and\s+a\s+half\b/g, (m, n) => {
    const v = /^\d/.test(n) ? parseFloat(n) : NUM[n];
    return v != null ? ` ${v + 0.5} ` : m;
  });
  s = s.replace(/\bhalf\s+(a|an)\b/g, ' 0.5 ');
  const chunks = s.split(/,|;|\.(?!\d)|\band\b|\bwith\b|\bplus\b|\balong\b|&/).map((c) => c.trim()).filter(Boolean);

  let water = 0;
  const items = [];
  for (const chunk of chunks) {
    let qty = null;
    let unitHint = null;
    const rest = [];
    for (const w of words(chunk)) {
      if (qty == null && /^\d+(\.\d+)?$/.test(w)) { qty = parseFloat(w); continue; }
      const m = w.match(/^(\d+(?:\.\d+)?)(g|gm|gms|ml)$/); // "200g"
      if (m) { qty = parseFloat(m[1]); unitHint = 'g'; continue; }
      if (qty == null && NUM[w] != null) { qty = NUM[w]; continue; }
      if (qty != null && NUM[w] != null && rest.length === 0 && w === 'half') { qty += 0.5; continue; }
      if (UNITS[w] && unitHint == null) { unitHint = UNITS[w]; continue; }
      if (FILLER.has(w)) continue;
      rest.push(w);
    }
    if (!rest.length) continue;
    if (rest.length === 1 && rest[0] === 'water') {
      const perUnit = unitHint === 'g' ? 1 : 250; // a glass ≈ 250 ml
      water += Math.round((qty || 1) * perUnit);
      continue;
    }
    const candidates = matchFood(rest, foods);
    const food = candidates[0] || null;
    let q = qty || 1;
    const serving = food ? pickServing(food, unitHint) : null;
    if (serving && serving.label === 'grams' && !qty) q = food.servings[0].g;
    items.push({ text: rest.join(' '), qty: q, unitHint, candidates, food, serving });
  }
  return { meal: meal || mealForTime(now), items, water };
}
