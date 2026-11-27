import crypto from 'node:crypto';

export interface SignedOAuthStatePayload {
  mode?: 'player' | 'setup' | undefined;
  next?: string | undefined;
  ts: number;
  nonce: string;
}

/**
 * Creates an HMAC-SHA256 signed OAuth state token so OAuth callbacks remain
 * CSRF-safe even when privacy browsers (e.g. Brave Shields) strip or partition
 * SameSite cookies across cross-site OAuth redirects.
 */
export function createSignedOAuthState(
  secret: string,
  extra: { mode?: 'player' | 'setup'; next?: string } = {},
): string {
  const payload: SignedOAuthStatePayload = {
    ...(extra.mode ? { mode: extra.mode } : {}),
    ...(extra.next ? { next: extra.next } : {}),
    ts: Date.now(),
    nonce: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedOAuthState(
  state: string | null,
  secret: string,
  maxAgeMs = 15 * 60 * 1000,
): SignedOAuthStatePayload | null {
  if (!state || !secret) return null;
  const dotIdx = state.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = state.slice(0, dotIdx);
  const sig = state.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as SignedOAuthStatePayload;
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (Math.abs(Date.now() - parsed.ts) > maxAgeMs) return null;
    return parsed;
  } catch {
    return null;
  }
}
