// Group crypto, all on the phone.
// - Each person has a Nostr identity key (secp256k1 / BIP-340 Schnorr) to sign what they post.
// - Each group has a random 256-bit key shared through the invite. Everything posted to a group
//   is encrypted with XChaCha20-Poly1305 under that key, so relays only store scrambled data.
import * as ExpoCrypto from 'expo-crypto';
import { schnorr } from '@noble/curves/secp256k1';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';
import { xchacha20poly1305 } from '@noble/ciphers/chacha';

export const randomBytes = (n) => ExpoCrypto.getRandomBytes(n);
export const randomHex = (n) => bytesToHex(randomBytes(n));

export function newIdentity() {
  for (let i = 0; i < 10; i++) {
    const sk = randomBytes(32);
    try {
      return { sk: bytesToHex(sk), pk: bytesToHex(schnorr.getPublicKey(sk)) };
    } catch (e) {
      // astronomically unlikely invalid key: try again
    }
  }
  throw new Error('Could not create identity key');
}

// ---------- base64url (no reliance on btoa/atob) ----------
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function b64encode(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (a << 16) | (b << 8) | c;
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    out += i + 1 < bytes.length ? B64[(n >> 6) & 63] : '';
    out += i + 2 < bytes.length ? B64[n & 63] : '';
  }
  return out;
}
export function b64decode(str) {
  const clean = str.replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const out = [];
  let buf = 0;
  let bits = 0;
  for (const ch of clean) {
    const v = B64.indexOf(ch);
    if (v < 0) throw new Error('bad base64');
    buf = (buf << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buf >> bits) & 255);
    }
  }
  return new Uint8Array(out);
}

export function utf8Decode(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; ) {
    const c = bytes[i++];
    if (c < 0x80) s += String.fromCharCode(c);
    else if (c < 0xe0) s += String.fromCharCode(((c & 0x1f) << 6) | (bytes[i++] & 0x3f));
    else if (c < 0xf0) s += String.fromCharCode(((c & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f));
    else {
      const cp = (((c & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f)) - 0x10000;
      s += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return s;
}

// ---------- group keys ----------
// A short public tag lets relays find the group's events without revealing the key.
export function groupTag(keyHex) {
  return bytesToHex(sha256(utf8ToBytes('nutramax-group:' + keyHex))).slice(0, 32);
}

export function encryptJson(keyHex, obj) {
  const nonce = randomBytes(24);
  const ct = xchacha20poly1305(hexToBytes(keyHex), nonce).encrypt(utf8ToBytes(JSON.stringify(obj)));
  const all = new Uint8Array(nonce.length + ct.length);
  all.set(nonce, 0);
  all.set(ct, nonce.length);
  return b64encode(all);
}

export function decryptJson(keyHex, content) {
  try {
    const all = b64decode(content);
    const pt = xchacha20poly1305(hexToBytes(keyHex), all.slice(0, 24)).decrypt(all.slice(24));
    return JSON.parse(utf8Decode(pt));
  } catch (e) {
    return null; // not ours, or tampered with
  }
}

// ---------- Nostr events (NIP-01) ----------
export function signEvent(identity, { kind, tags, content, created_at }) {
  const ev = { pubkey: identity.pk, created_at: created_at || Math.floor(Date.now() / 1000), kind, tags, content };
  const id = bytesToHex(sha256(utf8ToBytes(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]))));
  const sig = bytesToHex(schnorr.sign(hexToBytes(id), hexToBytes(identity.sk), randomBytes(32)));
  return { ...ev, id, sig };
}

export function verifyEvent(ev) {
  try {
    if (!ev || typeof ev.id !== 'string' || typeof ev.sig !== 'string' || typeof ev.pubkey !== 'string') return false;
    const id = bytesToHex(sha256(utf8ToBytes(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]))));
    if (id !== ev.id) return false;
    return schnorr.verify(hexToBytes(ev.sig), hexToBytes(ev.id), hexToBytes(ev.pubkey));
  } catch (e) {
    return false;
  }
}

// ---------- invites ----------
export const DEFAULT_RELAYS = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://offchain.pub'];

export function makeInvite(group) {
  return 'nutramax1.' + b64encode(utf8ToBytes(JSON.stringify({ n: group.name, k: group.key, r: group.relays })));
}

export function parseInvite(code) {
  const m = String(code || '').trim().match(/nutramax1\.([A-Za-z0-9_\-+/=]+)/);
  if (!m) return null;
  try {
    const o = JSON.parse(utf8Decode(b64decode(m[1])));
    if (typeof o.k !== 'string' || !/^[0-9a-f]{64}$/.test(o.k)) return null;
    const relays = Array.isArray(o.r) ? o.r.filter((r) => typeof r === 'string' && r.startsWith('wss://')).slice(0, 8) : [];
    return { name: String(o.n || 'Group').slice(0, 40), key: o.k, relays: relays.length ? relays : DEFAULT_RELAYS };
  } catch (e) {
    return null;
  }
}
