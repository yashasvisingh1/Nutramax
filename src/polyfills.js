// Must load before anything that touches crypto. Gives JS libraries secure random
// numbers from the phone's native generator (expo-crypto).
import * as ExpoCrypto from 'expo-crypto';

const g = typeof globalThis !== 'undefined' ? globalThis : global;
if (!g.crypto) g.crypto = {};
if (typeof g.crypto.getRandomValues !== 'function') {
  g.crypto.getRandomValues = (arr) => ExpoCrypto.getRandomValues(arr);
}
