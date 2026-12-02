// Open Food Facts — a free, open, crowd-sourced database. No API key, no server of our own.
// Please keep requests modest (their search endpoint allows ~10 requests/min per user).
const UA = 'Nutramax/1.0 (open-source personal nutrition tracker)';
const FIELDS = 'code,product_name,product_name_en,brands,nutriments,serving_size,serving_quantity';

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function normalize(p) {
  if (!p) return null;
  const n = p.nutriments || {};
  let kcal = num(n['energy-kcal_100g']);
  if (!kcal && n['energy_100g']) kcal = num(n['energy_100g']) / 4.184; // kJ → kcal
  const name = (p.product_name_en || p.product_name || '').trim();
  if (!name || !kcal) return null;
  const servings = [{ label: '100 g', g: 100 }];
  const sq = num(p.serving_quantity);
  if (sq > 0) servings.unshift({ label: `1 serving (${p.serving_size || sq + ' g'})`, g: sq });
  return {
    id: 'off_' + p.code,
    barcode: p.code,
    name,
    brand: (p.brands || '').split(',')[0].trim(),
    kcal: Math.round(kcal),
    protein: +num(n.proteins_100g).toFixed(1),
    carbs: +num(n.carbohydrates_100g).toFixed(1),
    fat: +num(n.fat_100g).toFixed(1),
    fiber: +num(n.fiber_100g).toFixed(1),
    servings,
    micro: microFromOff(n),
    source: 'off',
  };
}

// OFF stores minerals and vitamins in grams per 100 g; convert to our units.
// Only nutrients the label actually lists are kept, so missing ≠ zero.
const OFF_MICRO = [
  ['sugar', 'sugars_100g', 1],
  ['satFat', 'saturated-fat_100g', 1],
  ['chol', 'cholesterol_100g', 1000],
  ['sodium', 'sodium_100g', 1000],
  ['potassium', 'potassium_100g', 1000],
  ['calcium', 'calcium_100g', 1000],
  ['iron', 'iron_100g', 1000],
  ['magnesium', 'magnesium_100g', 1000],
  ['zinc', 'zinc_100g', 1000],
  ['vitA', 'vitamin-a_100g', 1e6],
  ['vitC', 'vitamin-c_100g', 1000],
  ['vitD', 'vitamin-d_100g', 1e6],
  ['b12', 'vitamin-b12_100g', 1e6],
  ['folate', 'vitamin-b9_100g', 1e6],
];

function microFromOff(n) {
  const out = {};
  let any = false;
  for (const [key, field, mult] of OFF_MICRO) {
    let raw = n[field];
    if (key === 'folate' && raw == null) raw = n['folates_100g'];
    if (raw == null || raw === '') continue;
    const v = Number(raw) * mult;
    if (!Number.isFinite(v) || v < 0) continue;
    out[key] = +v.toFixed(v >= 10 ? 1 : 3);
    any = true;
  }
  return any ? out : undefined;
}

async function getJson(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

export async function lookupBarcode(code) {
  const j = await getJson(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  if (j.status !== 1) return null;
  return normalize({ ...j.product, code });
}

export async function searchOnline(q) {
  const url =
    'https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=25' +
    `&fields=${FIELDS}&search_terms=${encodeURIComponent(q)}`;
  const j = await getJson(url);
  return (j.products || []).map(normalize).filter(Boolean);
}
