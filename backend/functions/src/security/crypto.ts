import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export interface SignedPreviewClaims {
  scope: 'draft-preview';
  actorId: string;
  exp: number;
}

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
