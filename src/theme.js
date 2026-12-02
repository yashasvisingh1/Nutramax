export const C = {
  bg: '#FBF7F0',
  card: '#FFFFFF',
  ink: '#1E1B16',
  sub: '#6E675C',
  line: '#ECE4D6',
  brand: '#D9480F', // turmeric-chilli orange
  brandSoft: '#FFE8D9',
  protein: '#C2255C',
  carbs: '#E8A100',
  fat: '#2B8A3E',
  fiber: '#5C7CFA',
  water: '#1C7ED6',
  danger: '#C92A2A',
};

export const MEALS = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];

export const S = {
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  h1: { fontSize: 26, fontWeight: '800', color: C.ink },
  h2: { fontSize: 18, fontWeight: '700', color: C.ink },
  label: { fontSize: 13, color: C.sub },
  body: { fontSize: 16, color: C.ink },
  input: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: C.ink,
    backgroundColor: '#fff',
  },
};
