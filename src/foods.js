import { microFor } from './foodsMicro';

// Built-in offline food list. Values are per 100 g (or 100 ml) and are typical
// averages for home-style preparations (IFCT / USDA style references). Recipes
// vary a lot, so treat them as estimates and add your own custom foods freely.
// Format: [name, kcal, protein, carbs, fat, fiber, "serving:grams|serving:grams"]
const RAW = [
  // Breads
  ['Roti / Chapati (plain)', 280, 9, 50, 5, 5, '1 roti:40|1 large roti:55'],
  ['Phulka', 265, 9, 51, 2.5, 5, '1 phulka:30'],
  ['Roti with ghee', 330, 8.5, 48, 11, 4.5, '1 roti:45'],
  ['Paratha (plain)', 320, 7.5, 45, 12.5, 4, '1 paratha:80'],
  ['Aloo paratha', 260, 6, 36, 10, 3.5, '1 paratha:130'],
  ['Paneer paratha', 290, 10, 32, 13, 3, '1 paratha:130'],
  ['Methi thepla', 300, 8, 42, 11, 5, '1 thepla:45'],
  ['Naan', 290, 9, 50, 6, 2, '1 naan:90'],
  ['Butter naan', 320, 8.5, 48, 10, 2, '1 naan:100'],
  ['Puri', 420, 7, 45, 23, 3, '1 puri:25'],
  ['Bhatura', 350, 8, 48, 14, 2, '1 bhatura:80'],
  ['Bajra roti', 290, 8, 55, 4.5, 8, '1 roti:50'],
  ['Jowar roti', 280, 8.5, 56, 2.5, 7, '1 roti:50'],
  ['Makki di roti', 300, 6.5, 55, 6, 6, '1 roti:60'],
  ['White bread', 265, 9, 49, 3.2, 2.7, '1 slice:25'],
  ['Brown / whole wheat bread', 250, 12, 43, 3.5, 6, '1 slice:28'],
  ['Pav', 280, 9, 52, 4, 2, '1 pav:40'],
  // Rice & grains
  ['White rice (cooked)', 130, 2.7, 28, 0.3, 0.4, '1 katori:150|1 cup:160'],
  ['Brown rice (cooked)', 123, 2.7, 26, 1, 1.6, '1 katori:150'],
  ['Jeera rice', 160, 3, 28, 4, 0.6, '1 katori:150'],
  ['Veg pulao', 150, 3.5, 25, 4, 1.5, '1 plate:250'],
  ['Chicken biryani', 175, 9, 20, 6.5, 1, '1 plate:300'],
  ['Mutton biryani', 190, 9, 19, 8.5, 1, '1 plate:300'],
  ['Veg biryani', 155, 3.5, 23, 5.5, 2, '1 plate:300'],
  ['Egg biryani', 165, 6.5, 21, 6, 1, '1 plate:300'],
  ['Curd rice', 125, 3.5, 18, 4, 0.5, '1 bowl:200'],
  ['Lemon rice', 165, 3, 27, 5, 1, '1 bowl:200'],
  ['Khichdi (dal-rice)', 120, 4.5, 20, 2.5, 2, '1 bowl:250'],
  ['Poha', 180, 3.5, 30, 5, 1.5, '1 plate:180'],
  ['Upma', 170, 4, 25, 6, 2, '1 plate:200'],
  ['Oats (dry)', 389, 16.9, 66, 6.9, 10.6, '1 cup:80|3 tbsp:30'],
  ['Oats porridge with milk', 110, 4.5, 15, 3.5, 1.5, '1 bowl:250'],
  ['Daliya (broken wheat, cooked)', 95, 3.5, 18, 1, 3, '1 bowl:200'],
  ['Quinoa (cooked)', 120, 4.4, 21, 1.9, 2.8, '1 cup:185'],
  ['Cornflakes', 375, 7, 84, 1, 3, '1 bowl:30'],
  ['Muesli', 370, 9, 66, 7, 7, '1 bowl:45'],
  // South Indian
  ['Idli', 135, 4, 28, 0.5, 1.5, '1 idli:40'],
  ['Plain dosa', 165, 4, 27, 4.5, 1.5, '1 dosa:80'],
  ['Masala dosa', 190, 4, 27, 7.5, 2, '1 dosa:180'],
  ['Rava dosa', 200, 4, 28, 8, 1, '1 dosa:100'],
  ['Uttapam', 160, 4.5, 26, 4.5, 2, '1 uttapam:120'],
  ['Medu vada', 290, 9, 28, 16, 4, '1 vada:45'],
  ['Sambar', 65, 3, 9, 2, 2.5, '1 katori:150'],
  ['Coconut chutney', 230, 3, 9, 21, 5, '2 tbsp:30'],
  ['Rasam', 30, 1, 5, 1, 0.8, '1 katori:150'],
  ['Appam', 160, 3, 30, 3, 1, '1 appam:60'],
  ['Pongal (ven)', 150, 4.5, 20, 5.5, 1.5, '1 bowl:200'],
  // Dals & legumes (cooked)
  ['Dal (toor/arhar, tadka)', 105, 5.5, 13, 3.5, 3, '1 katori:150'],
  ['Moong dal (yellow, cooked)', 95, 6, 13, 2, 3, '1 katori:150'],
  ['Dal makhani', 140, 6, 14, 7, 4, '1 katori:150'],
  ['Chana masala / chole', 150, 7, 19, 5.5, 6, '1 katori:150'],
  ['Rajma masala', 135, 6.5, 17, 4.5, 5.5, '1 katori:150'],
  ['Masoor dal', 100, 6.5, 14, 2, 3.5, '1 katori:150'],
  ['Sprouts (moong, raw)', 30, 3, 6, 0.2, 1.8, '1 cup:100'],
  ['Sprouts chaat', 90, 5.5, 14, 1.5, 4, '1 bowl:150'],
  ['Besan chilla', 200, 9, 22, 8.5, 4, '1 chilla:80'],
  ['Moong dal chilla', 170, 10, 20, 5.5, 4, '1 chilla:80'],
  ['Soya chunks (dry)', 345, 52, 33, 0.5, 13, '1 cup:50|1 tbsp:10'],
  // Paneer, dairy, eggs
  ['Paneer', 265, 18, 3.5, 20, 0, '50 g:50|100 g:100'],
  ['Low-fat paneer', 180, 22, 5, 8, 0, '100 g:100'],
  ['Paneer butter masala', 230, 8.5, 8, 18, 1.5, '1 katori:150'],
  ['Palak paneer', 160, 8, 6, 11.5, 2.5, '1 katori:150'],
  ['Paneer bhurji', 230, 13, 6, 17, 1.5, '1 katori:120'],
  ['Kadai paneer', 200, 9, 7, 15, 2, '1 katori:150'],
  ['Matar paneer', 170, 8, 9, 11, 3, '1 katori:150'],
  ['Tofu (firm)', 144, 15.5, 3, 8.7, 2.3, '100 g:100'],
  ['Milk (toned, 3% fat)', 58, 3.1, 4.7, 3, 0, '1 glass:250|1 cup:200'],
  ['Milk (full cream)', 77, 3.2, 4.8, 5.5, 0, '1 glass:250'],
  ['Milk (double toned/skim)', 45, 3.3, 4.8, 1.5, 0, '1 glass:250'],
  ['Curd / dahi', 75, 3.5, 4.5, 4.5, 0, '1 katori:150|1 cup:200'],
  ['Greek yogurt (plain)', 75, 9.5, 4, 2, 0, '1 cup:150'],
  ['Buttermilk / chaas', 25, 1.5, 2.5, 1, 0, '1 glass:250'],
  ['Lassi (sweet)', 105, 3, 16, 3, 0, '1 glass:250'],
  ['Raita', 70, 3, 5, 4, 0.5, '1 katori:100'],
  ['Ghee', 900, 0, 0, 100, 0, '1 tsp:5|1 tbsp:14'],
  ['Butter', 717, 0.9, 0.1, 81, 0, '1 tsp:5|1 tbsp:14'],
  ['Cheese slice', 305, 18, 6, 23, 0, '1 slice:20'],
  ['Whole egg (boiled)', 155, 12.6, 1.1, 10.6, 0, '1 egg:50'],
  ['Egg white', 52, 10.9, 0.7, 0.2, 0, '1 white:33'],
  ['Omelette (2 eggs, little oil)', 165, 11, 1.5, 12.5, 0.3, '1 omelette:120'],
  ['Egg bhurji', 185, 11.5, 3, 14, 0.5, '1 serving:120'],
  ['Egg curry', 150, 8, 5, 11, 1, '1 katori:150'],
  // Meat & fish
  ['Chicken breast (cooked)', 165, 31, 0, 3.6, 0, '100 g:100|1 breast:150'],
  ['Chicken curry', 150, 14, 4, 9, 1, '1 katori:150'],
  ['Butter chicken', 200, 13, 6, 14, 1, '1 katori:150'],
  ['Chicken tikka', 150, 24, 3, 5, 0.5, '6 pieces:150'],
  ['Tandoori chicken', 165, 25, 3, 6, 0.5, '1 leg piece:120'],
  ['Mutton curry', 190, 15, 4, 13, 1, '1 katori:150'],
  ['Fish curry', 125, 13, 4, 6.5, 0.8, '1 katori:150'],
  ['Fish fry', 220, 20, 6, 13, 0.5, '1 piece:80'],
  ['Prawns (cooked)', 100, 21, 0.2, 1.5, 0, '100 g:100'],
  ['Keema (mutton)', 220, 17, 5, 15, 1.5, '1 katori:150'],
  // Sabzis
  ['Aloo sabzi', 120, 2, 16, 5.5, 2, '1 katori:150'],
  ['Aloo gobi', 100, 2.5, 11, 5.5, 3, '1 katori:150'],
  ['Bhindi sabzi', 110, 2.5, 9, 7.5, 4, '1 katori:120'],
  ['Baingan bharta', 95, 2, 9, 6, 4, '1 katori:150'],
  ['Mixed veg sabzi', 90, 2.5, 9, 5, 3, '1 katori:150'],
  ['Palak (spinach) sabzi', 70, 3, 5, 4.5, 2.5, '1 katori:150'],
  ['Lauki / bottle gourd sabzi', 55, 1, 5, 3.5, 1.5, '1 katori:150'],
  ['Cabbage sabzi', 70, 1.5, 7, 4, 2.5, '1 katori:150'],
  ['Green salad (cucumber, tomato, onion)', 20, 1, 4, 0.2, 1.3, '1 bowl:150'],
  // Snacks & street food
  ['Samosa', 300, 5, 32, 17, 3, '1 samosa:100'],
  ['Kachori', 420, 8, 40, 26, 4, '1 kachori:60'],
  ['Pakora / bhajji', 315, 7, 30, 19, 4, '4 pieces:80'],
  ['Pav bhaji (bhaji only)', 120, 3, 14, 6.5, 3.5, '1 plate bhaji:200'],
  ['Vada pav', 290, 6.5, 40, 12, 3, '1 vada pav:140'],
  ['Pani puri', 180, 3.5, 28, 6, 2.5, '6 puris:120'],
  ['Bhel puri', 170, 4.5, 28, 4.5, 3, '1 plate:150'],
  ['Dhokla', 160, 6, 23, 5, 2, '2 pieces:80'],
  ['Maggi / instant noodles (cooked)', 135, 3, 19, 5.5, 1, '1 pack cooked:280'],
  ['Veg hakka noodles', 175, 4, 25, 6.5, 2, '1 plate:250'],
  ['Momos (veg, steamed)', 160, 5, 26, 4, 2, '6 pieces:150'],
  ['Momos (chicken, steamed)', 175, 10, 22, 5, 1, '6 pieces:150'],
  ['Makhana (roasted)', 350, 9.7, 77, 0.1, 14.5, '1 cup:15'],
  ['Roasted chana', 370, 22, 58, 5, 17, '1 handful:30'],
  ['Peanuts (roasted)', 585, 24, 21, 49, 8, '1 handful:30'],
  ['Almonds', 580, 21, 22, 50, 12.5, '10 almonds:12'],
  ['Cashews', 553, 18, 30, 44, 3.3, '10 cashews:15'],
  ['Walnuts', 654, 15, 14, 65, 6.7, '4 halves:15'],
  ['Peanut butter', 590, 25, 20, 50, 6, '1 tbsp:16'],
  ['Namkeen / bhujia', 540, 12, 45, 35, 6, '1 small bowl:30'],
  ['Biscuits (Marie type)', 440, 7, 76, 12, 2, '1 biscuit:7'],
  ['Potato chips', 536, 7, 53, 34, 4.4, '1 small pack:30'],
  // Sweets
  ['Gulab jamun', 380, 5, 50, 18, 0.5, '1 piece:40'],
  ['Rasgulla', 185, 4, 38, 2, 0, '1 piece:50'],
  ['Jalebi', 400, 3, 60, 17, 0.5, '1 piece:30'],
  ['Kheer', 150, 4, 22, 5, 0.3, '1 katori:150'],
  ['Besan ladoo', 500, 10, 55, 27, 3, '1 ladoo:40'],
  ['Halwa (sooji)', 330, 4, 45, 15, 1, '1 katori:100'],
  ['Kaju katli', 450, 8, 55, 22, 1.5, '1 piece:15'],
  ['Dark chocolate (70%)', 600, 7.8, 46, 43, 11, '2 squares:20'],
  ['Ice cream (vanilla)', 207, 3.5, 24, 11, 0.7, '1 scoop:65'],
  // Fruits
  ['Banana', 89, 1.1, 23, 0.3, 2.6, '1 medium:118'],
  ['Apple', 52, 0.3, 14, 0.2, 2.4, '1 medium:180'],
  ['Mango', 60, 0.8, 15, 0.4, 1.6, '1 cup:165|1 mango:250'],
  ['Papaya', 43, 0.5, 11, 0.3, 1.7, '1 cup:145'],
  ['Orange', 47, 0.9, 12, 0.1, 2.4, '1 medium:130'],
  ['Guava', 68, 2.6, 14, 1, 5.4, '1 medium:100'],
  ['Watermelon', 30, 0.6, 8, 0.2, 0.4, '1 cup:150'],
  ['Pomegranate', 83, 1.7, 19, 1.2, 4, '1 cup arils:150'],
  ['Grapes', 69, 0.7, 18, 0.2, 0.9, '1 cup:150'],
  ['Chikoo / sapota', 83, 0.4, 20, 1.1, 5.3, '1 medium:100'],
  ['Dates (dried)', 280, 2.5, 75, 0.4, 8, '1 date:8'],
  // Drinks
  ['Chai (milk, sugar)', 50, 1.5, 7, 1.7, 0, '1 cup:150'],
  ['Chai (milk, no sugar)', 30, 1.5, 2.5, 1.7, 0, '1 cup:150'],
  ['Coffee (milk, sugar)', 55, 1.8, 7.5, 2, 0, '1 cup:150'],
  ['Black coffee', 2, 0.3, 0, 0, 0, '1 cup:200'],
  ['Nimbu pani (sweet)', 30, 0, 8, 0, 0, '1 glass:250'],
  ['Coconut water', 19, 0.7, 3.7, 0.2, 1.1, '1 glass:250'],
  ['Sugarcane juice', 70, 0.2, 18, 0, 0, '1 glass:250'],
  ['Cola / soft drink', 42, 0, 10.6, 0, 0, '1 can:330|1 glass:250'],
  ['Beer', 43, 0.5, 3.6, 0, 0, '1 pint:500|1 can:330'],
  ['Whey protein (1 scoop typical)', 400, 78, 8, 6, 0, '1 scoop:30'],
  // Basics
  ['Sugar', 387, 0, 100, 0, 0, '1 tsp:4|1 tbsp:12'],
  ['Jaggery', 383, 0.4, 98, 0.1, 0, '1 piece:10'],
  ['Honey', 304, 0.3, 82, 0, 0, '1 tsp:7|1 tbsp:21'],
  ['Cooking oil', 884, 0, 0, 100, 0, '1 tsp:5|1 tbsp:14'],
  ['Pickle (achar)', 200, 1.5, 6, 19, 2, '1 tsp:10'],
  ['Papad (roasted)', 370, 25, 60, 3, 9, '1 papad:12'],
];

export const FOODS = RAW.map(([name, kcal, protein, carbs, fat, fiber, sv], i) => ({
  id: 'b_' + i,
  name,
  kcal,
  protein,
  carbs,
  fat,
  fiber,
  source: 'builtin',
  micro: microFor(name),
  servings: sv.split('|').map((s) => {
    const [label, g] = s.split(':');
    return { label, g: Number(g) };
  }),
}));

export function searchLocal(q, customFoods = []) {
  const all = [...customFoods, ...FOODS];
  const s = q.trim().toLowerCase();
  if (!s) return all.slice(0, 40);
  const words = s.split(/\s+/);
  return all
    .map((f) => {
      const n = f.name.toLowerCase();
      if (!words.every((w) => n.includes(w))) return null;
      const score = (n.startsWith(s) ? 0 : 1) + (f.source === 'custom' ? -0.5 : 0) + n.length / 100;
      return { f, score };
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score)
    .map((x) => x.f)
    .slice(0, 50);
}
