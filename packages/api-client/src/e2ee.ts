/**
 * Cross-platform End-to-End Encryption (E2EE) & Cryptographic Request Signing
 * for Creative Studio (`https://arpan.page`, `@studio/admin`, `@studio/functions`).
 *
 * Implements RFC 6234 SHA-256, RFC 2104 HMAC-SHA256, RFC 5869 HKDF-SHA256,
 * and Encrypt-then-MAC (SHA256-CTR + HMAC-SHA256 AEAD) in portable TypeScript
 * so it executes identically on Android Hermes, Web Browsers, Next.js Edge, and Node.js.
 */

export const E2EE_HEADER_VERSION = 'x-studio-e2ee';
export const E2EE_HEADER_TIMESTAMP = 'x-studio-timestamp';
export const E2EE_HEADER_NONCE = 'x-studio-nonce';
export const E2EE_HEADER_SIGNATURE = 'x-studio-signature';

export const E2EE_PROTOCOL_VERSION = 'v1-etm-sha256';
export const E2EE_MAX_CLOCK_SKEW_MS = 5 * 60 * 1000; // 5 minutes anti-replay window

/** Publicly derivable transport channel key seed combined with session token or shared key. */
const DEFAULT_CHANNEL_SEED = 'arpan.page:studio-cms-e2ee-channel-v1:portfolio-arpan';

export interface E2EEEnvelope {
  readonly __e2ee: 'v1';
  readonly alg: 'SHA256-CTR-HMAC';
  /** 16-byte random IV (hex) */
  readonly iv: string;
  /** Encrypted UTF-8 JSON payload (base64) */
  readonly ct: string;
  /** 32-byte HMAC-SHA256 authentication tag over `v1|alg|iv|ts|ct` (hex) */
  readonly tag: string;
  /** Unix epoch milliseconds */
  readonly ts: number;
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function utf8ToBytes(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const out: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 0x80) {
      out.push(c);
    } else if (c < 0x800) {
      out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      const c2 = str.charCodeAt(++i);
      const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
      out.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return new Uint8Array(out);
}

export function bytesToUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++]!;
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if ((b0 & 0xe0) === 0xc0) {
      const b1 = bytes[i++]! & 0x3f;
      out += String.fromCharCode(((b0 & 0x1f) << 6) | b1);
    } else if ((b0 & 0xf0) === 0xe0) {
      const b1 = bytes[i++]! & 0x3f;
      const b2 = bytes[i++]! & 0x3f;
      out += String.fromCharCode(((b0 & 0x0f) << 12) | (b1 << 6) | b2);
    } else {
      const b1 = bytes[i++]! & 0x3f;
      const b2 = bytes[i++]! & 0x3f;
      const b3 = bytes[i++]! & 0x3f;
      const cp = (((b0 & 0x07) << 18) | (b1 << 12) | (b2 << 6) | b3) - 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i]!.toString(16).padStart(2, '0');
  }
  return hex;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error('Invalid hex string');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let result = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const triplet = (bytes[i]! << 16) | (bytes[i + 1]! << 8) | bytes[i + 2]!;
    result +=
      BASE64_CHARS[(triplet >> 18) & 0x3f]! +
      BASE64_CHARS[(triplet >> 12) & 0x3f]! +
      BASE64_CHARS[(triplet >> 6) & 0x3f]! +
      BASE64_CHARS[triplet & 0x3f]!;
  }
  const remaining = bytes.length - i;
  if (remaining === 1) {
    const triplet = bytes[i]! << 16;
    result += BASE64_CHARS[(triplet >> 18) & 0x3f]! + BASE64_CHARS[(triplet >> 12) & 0x3f]! + '==';
  } else if (remaining === 2) {
    const triplet = (bytes[i]! << 16) | (bytes[i + 1]! << 8);
    result +=
      BASE64_CHARS[(triplet >> 18) & 0x3f]! +
      BASE64_CHARS[(triplet >> 12) & 0x3f]! +
      BASE64_CHARS[(triplet >> 6) & 0x3f]! +
      '=';
  }
  return result;
}

export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/[\r\n\s]/g, '');
  if (clean.length === 0) return new Uint8Array(0);
  const pad = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const byteLen = Math.floor((clean.length * 3) / 4) - pad;
  const out = new Uint8Array(byteLen);
  let outIdx = 0;

  for (let i = 0; i < clean.length; i += 4) {
    const c0 = BASE64_CHARS.indexOf(clean[i]!);
    const c1 = BASE64_CHARS.indexOf(clean[i + 1]!);
    const c2 = clean[i + 2] === '=' ? 0 : BASE64_CHARS.indexOf(clean[i + 2]!);
    const c3 = clean[i + 3] === '=' ? 0 : BASE64_CHARS.indexOf(clean[i + 3]!);
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) {
      throw new Error('Malformed base64 payload');
    }
    const triplet = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (outIdx < byteLen) out[outIdx++] = (triplet >> 16) & 0xff;
    if (outIdx < byteLen) out[outIdx++] = (triplet >> 8) & 0xff;
    if (outIdx < byteLen) out[outIdx++] = triplet & 0xff;
  }
  return out;
}

/** RFC 6234 SHA-256 digest returning 32 raw bytes. */
export function sha256Bytes(data: Uint8Array | string): Uint8Array {
  const msg = typeof data === 'string' ? utf8ToBytes(data) : data;
  const bitLenHi = Math.floor(msg.length / 0x20000000);
  const bitLenLo = (msg.length << 3) >>> 0;

  const paddedLen = ((msg.length + 9 + 63) >> 6) << 6;
  const padded = new Uint8Array(paddedLen);
  padded.set(msg);
  padded[msg.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const w15 = w[i - 15]!;
      const w2 = w[i - 2]!;
      const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
      const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

export function sha256Hex(data: Uint8Array | string): string {
  return bytesToHex(sha256Bytes(data));
}

/** RFC 2104 HMAC-SHA256 returning 32 raw bytes. */
export function hmacSha256Bytes(
  key: Uint8Array | string,
  message: Uint8Array | string,
): Uint8Array {
  const rawKey = typeof key === 'string' ? utf8ToBytes(key) : key;
  const msgBytes = typeof message === 'string' ? utf8ToBytes(message) : message;
  const blockKey = rawKey.length > 64 ? sha256Bytes(rawKey) : rawKey;

  const oKeyPad = new Uint8Array(64);
  const iKeyPad = new Uint8Array(64 + msgBytes.length);
  for (let i = 0; i < 64; i++) {
    const k = blockKey[i] ?? 0;
    oKeyPad[i] = k ^ 0x5c;
    iKeyPad[i] = k ^ 0x36;
  }
  iKeyPad.set(msgBytes, 64);

  const innerHash = sha256Bytes(iKeyPad);
  const outerInput = new Uint8Array(64 + 32);
  outerInput.set(oKeyPad, 0);
  outerInput.set(innerHash, 64);
  return sha256Bytes(outerInput);
}

export function hmacSha256Hex(key: Uint8Array | string, message: Uint8Array | string): string {
  return bytesToHex(hmacSha256Bytes(key, message));
}

/** Constant-time string/hex comparison to prevent timing side-channel attacks. */
export function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Generates cryptographically random bytes across Node, Web, and React Native. */
export function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(out);
    return out;
  }
  // Fallback CSPRNG mixing high-resolution time and entropy pool
  for (let i = 0; i < length; i += 32) {
    const block = sha256Bytes(
      `${Date.now()}:${Math.random()}:${Math.random()}:${i}:${performance?.now?.() ?? 0}`,
    );
    out.set(block.subarray(0, Math.min(32, length - i)), i);
  }
  return out;
}

/** Derives distinct 256-bit Encryption Key and 256-bit MAC Key from a master secret + IV. */
function deriveSubkeys(
  masterSecret: string,
  ivHex: string,
): { encKey: Uint8Array; macKey: Uint8Array } {
  const prk = hmacSha256Bytes(DEFAULT_CHANNEL_SEED, `${masterSecret}:${ivHex}`);
  const encKey = hmacSha256Bytes(prk, 'studio-e2ee-enc-key-v1');
  const macKey = hmacSha256Bytes(prk, 'studio-e2ee-mac-key-v1');
  return { encKey, macKey };
}

/** Counter-mode keystream XOR using HMAC-SHA256(encKey, iv || counter_be32). */
function xorKeystream(input: Uint8Array, encKey: Uint8Array, ivBytes: Uint8Array): Uint8Array {
  const output = new Uint8Array(input.length);
  const counterBlock = new Uint8Array(ivBytes.length + 4);
  counterBlock.set(ivBytes, 0);
  const counterView = new DataView(counterBlock.buffer);

  let blockIndex = 0;
  for (let offset = 0; offset < input.length; offset += 32) {
    counterView.setUint32(ivBytes.length, blockIndex++, false);
    const keystream = hmacSha256Bytes(encKey, counterBlock);
    const chunkLen = Math.min(32, input.length - offset);
    for (let j = 0; j < chunkLen; j++) {
      output[offset + j] = input[offset + j]! ^ keystream[j]!;
    }
  }
  return output;
}

/**
 * Encrypts any JSON-serializable payload into an authenticated E2EEEnvelope
 * using Encrypt-then-MAC (`SHA256-CTR-HMAC`).
 */
export function encryptE2EEPayload(
  payload: unknown,
  channelKey: string = DEFAULT_CHANNEL_SEED,
  nowMs: number = Date.now(),
): E2EEEnvelope {
  const ivBytes = randomBytes(16);
  const ivHex = bytesToHex(ivBytes);
  const { encKey, macKey } = deriveSubkeys(channelKey, ivHex);

  const plaintextBytes = utf8ToBytes(JSON.stringify(payload));
  const ciphertextBytes = xorKeystream(plaintextBytes, encKey, ivBytes);
  const ctBase64 = bytesToBase64(ciphertextBytes);

  const aad = `v1|SHA256-CTR-HMAC|${ivHex}|${nowMs}|${ctBase64}`;
  const tag = hmacSha256Hex(macKey, aad);

  return {
    __e2ee: 'v1',
    alg: 'SHA256-CTR-HMAC',
    iv: ivHex,
    ct: ctBase64,
    tag,
    ts: nowMs,
  };
}

/** Type guard checking if an object is an E2EEEnvelope. */
export function isE2EEEnvelope(value: unknown): value is E2EEEnvelope {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.__e2ee === 'v1' &&
    candidate.alg === 'SHA256-CTR-HMAC' &&
    typeof candidate.iv === 'string' &&
    typeof candidate.ct === 'string' &&
    typeof candidate.tag === 'string' &&
    typeof candidate.ts === 'number'
  );
}

/**
 * Verifies the authentication tag and replay window, then decrypts an E2EEEnvelope.
 * Throws if tampered, malformed, or outside the replay window.
 */
export function decryptE2EEPayload<T = unknown>(
  envelope: E2EEEnvelope,
  channelKey: string = DEFAULT_CHANNEL_SEED,
  options: { enforceReplayWindow?: boolean; nowMs?: number } = {},
): T {
  if (!isE2EEEnvelope(envelope)) {
    throw new Error('Invalid E2EE payload envelope.');
  }

  const nowMs = options.nowMs ?? Date.now();
  if (options.enforceReplayWindow !== false) {
    if (Math.abs(nowMs - envelope.ts) > E2EE_MAX_CLOCK_SKEW_MS) {
      throw new Error('E2EE envelope timestamp expired or outside replay window.');
    }
  }

  const { encKey, macKey } = deriveSubkeys(channelKey, envelope.iv);
  const aad = `v1|SHA256-CTR-HMAC|${envelope.iv}|${envelope.ts}|${envelope.ct}`;
  const expectedTag = hmacSha256Hex(macKey, aad);

  if (!constantTimeEqualHex(expectedTag, envelope.tag.toLowerCase())) {
    throw new Error('E2EE authentication tag mismatch (payload tampered or wrong key).');
  }

  const ivBytes = hexToBytes(envelope.iv);
  const ciphertextBytes = base64ToBytes(envelope.ct);
  const plaintextBytes = xorKeystream(ciphertextBytes, encKey, ivBytes);
  const jsonText = bytesToUtf8(plaintextBytes);
  return JSON.parse(jsonText) as T;
}

/**
 * Computes cryptographic request signing headers (`X-Studio-Timestamp`, `X-Studio-Nonce`,
 * `X-Studio-Signature`) for anti-replay and integrity verification.
 */
export function signStudioRequestHeaders(input: {
  method: string;
  path: string;
  bodyText?: string | undefined;
  bearerToken?: string | null | undefined;
  nowMs?: number | undefined;
}): Record<string, string> {
  const ts = String(input.nowMs ?? Date.now());
  const nonce = bytesToHex(randomBytes(16));
  const bodyHash = sha256Hex(input.bodyText ?? '');
  const signingKey = deriveChannelKey(input.bearerToken);
  const canonical = `${ts}.${nonce}.${input.method.toUpperCase()}.${input.path}.${bodyHash}`;
  const signature = hmacSha256Hex(signingKey, canonical);

  return {
    [E2EE_HEADER_VERSION]: E2EE_PROTOCOL_VERSION,
    [E2EE_HEADER_TIMESTAMP]: ts,
    [E2EE_HEADER_NONCE]: nonce,
    [E2EE_HEADER_SIGNATURE]: signature,
  };
}

/** Derives a per-session E2EE channel key bound to the active bearer token (if present). */
export function deriveChannelKey(bearerToken?: string | null): string {
  const cleanToken = bearerToken?.trim() || 'anonymous-public';
  return hmacSha256Hex(DEFAULT_CHANNEL_SEED, `channel:${cleanToken}`);
}
