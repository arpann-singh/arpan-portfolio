import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

export interface SignedPreviewClaims {
  scope: 'draft-preview';
  actorId: string;
  exp: number;
}

const AES_GCM_PREFIX = 'enc:gcm:v1:';
const DEFAULT_AT_REST_SEED = 'arpan.page:firestore-at-rest-aes-256-gcm:portfolio-arpan';

export function signHmacSha256Hex(secret: string, message: string): string {
  return createHmac('sha256', secret).update(message, 'utf8').digest('hex');
}

export function verifyHmacSha256Signature(
  secret: string,
  message: string,
  providedHex: string | null | undefined,
): boolean {
  if (!providedHex || secret.length < 16) {
    return false;
  }
  const normalized = providedHex.trim().replace(/^sha256=/i, '');
  if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
    return false;
  }
  const expected = Buffer.from(signHmacSha256Hex(secret, message), 'hex');
  const actual = Buffer.from(normalized, 'hex');
  if (expected.length !== actual.length) {
    return false;
  }
  return timingSafeEqual(expected, actual);
}

export function createSignedPreviewToken(
  secret: string,
  claims: Omit<SignedPreviewClaims, 'scope'>,
): string {
  const payload: SignedPreviewClaims = {
    scope: 'draft-preview',
    actorId: claims.actorId,
    exp: claims.exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signHmacSha256Hex(secret, encoded);
  return `${encoded}.${signature}`;
}

export function verifySignedPreviewToken(
  secret: string,
  token: string | null | undefined,
  nowEpochMs: number = Date.now(),
): SignedPreviewClaims | null {
  if (!token || secret.length < 16) {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, signature] = parts;
  if (!encoded || !signature) {
    return null;
  }
  if (!verifyHmacSha256Signature(secret, encoded, signature)) {
    return null;
  }

  try {
    const raw = Buffer.from(encoded, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<SignedPreviewClaims>;
    if (
      parsed.scope !== 'draft-preview' ||
      typeof parsed.actorId !== 'string' ||
      parsed.actorId.length === 0 ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= nowEpochMs
    ) {
      return null;
    }
    return {
      scope: 'draft-preview',
      actorId: parsed.actorId,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

/** One-way salted SHA-256 hash so raw visitor IP addresses are never stored in Firestore. */
export function hashClientIp(salt: string, rawIp: string): string {
  return createHash('sha256').update(`${salt}:${rawIp}`, 'utf8').digest('hex');
}

function deriveAes256Key(secret: string): Buffer {
  return createHmac('sha256', DEFAULT_AT_REST_SEED).update(secret, 'utf8').digest();
}

/**
 * Encrypts sensitive string fields (such as visitor contact emails and messages)
 * at rest using NIST AES-256-GCM with a 96-bit random IV and 128-bit auth tag.
 */
export function encryptFieldAes256Gcm(
  plaintext: string,
  secret: string = process.env.CONTACT_IP_SALT || DEFAULT_AT_REST_SEED,
): string {
  if (!plaintext || plaintext.startsWith(AES_GCM_PREFIX)) {
    return plaintext;
  }
  const key = deriveAes256Key(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${AES_GCM_PREFIX}${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypts an AES-256-GCM at-rest encrypted field (`enc:gcm:v1:...`).
 * Transparently returns legacy plaintext values unchanged for backward compatibility.
 */
export function decryptFieldAes256Gcm(
  storedValue: string,
  secret: string = process.env.CONTACT_IP_SALT || DEFAULT_AT_REST_SEED,
): string {
  if (!storedValue || !storedValue.startsWith(AES_GCM_PREFIX)) {
    return storedValue;
  }
  const rest = storedValue.slice(AES_GCM_PREFIX.length);
  const [ivHex, tagHex, ctBase64] = rest.split(':');
  if (!ivHex || !tagHex || ctBase64 === undefined) {
    return storedValue;
  }
  try {
    const key = deriveAes256Key(secret);
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const ciphertext = Buffer.from(ctBase64, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '[Encrypted Payload]';
  }
}
