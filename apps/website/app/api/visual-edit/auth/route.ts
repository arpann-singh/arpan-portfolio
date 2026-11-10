import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { deriveChannelKey, encryptE2EEPayload } from '@studio/api-client';

const BACKEND_BASE_URL =
  process.env.PORTFOLIO_API_BASE_URL ||
  'http://localhost:5001/portfolio-arpan/us-central1/api';

const DEFAULT_SALT = 'studio_arpan_salt_2026';
const DEFAULT_HASH = '5e012e58858aad9242a05ccfd7e6e1c7a260a12a234e5f6a669b6204580c3a8e';
const HMAC_SECRET =
  process.env.STUDIO_PIN_SECRET ||
  process.env.PREVIEW_SECRET ||
  'studio_atelier_hmac_secret_2026_xyz';
const SERVER_SIGNING_SECRET =
  process.env.PREVIEW_SECRET || 'development_preview_secret_key_32chars_long';

const PIN_RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_PIN_ATTEMPTS = 5;
const failedPinBuckets = new Map<string, number[]>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

function isRateLimitedForPin(ip: string, nowMs = Date.now()): boolean {
  const attempts = (failedPinBuckets.get(ip) ?? []).filter((ts) => nowMs - ts < PIN_RATE_WINDOW_MS);
  failedPinBuckets.set(ip, attempts);
  return attempts.length >= MAX_FAILED_PIN_ATTEMPTS;
}

function recordFailedPinAttempt(ip: string, nowMs = Date.now()): void {
  const attempts = (failedPinBuckets.get(ip) ?? []).filter((ts) => nowMs - ts < PIN_RATE_WINDOW_MS);
  attempts.push(nowMs);
  failedPinBuckets.set(ip, attempts);
}

function clearFailedPinAttempts(ip: string): void {
  failedPinBuckets.delete(ip);
}

function hashPin(pin: string, salt: string): string {
  return crypto
    .createHash('sha256')
    .update(`${salt}:${pin.trim()}`)
    .digest('hex');
}

function generateSessionToken(dayOffset = 0): string {
  const dayStamp = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) + dayOffset;
  return crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(`studio_admin_session:${dayStamp}`)
    .digest('hex');
}

export function isValidSessionToken(token?: string | null): boolean {
  if (!token || typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) {
    return false;
  }
  const tokenBuf = Buffer.from(token, 'hex');
  for (const offset of [0, -1]) {
    const candidateBuf = Buffer.from(generateSessionToken(offset), 'hex');
    if (
      tokenBuf.length === candidateBuf.length &&
      crypto.timingSafeEqual(tokenBuf, candidateBuf)
    ) {
      return true;
    }
  }
  return false;
}

/** Mints a short-lived HMAC-SHA256 signed server-to-server token (`srv1.<ts>.<hmac>`). */
export function mintSignedBackendToken(nowMs = Date.now()): string {
  const payload = `srv1.${nowMs}`;
  const sig = crypto
    .createHmac('sha256', SERVER_SIGNING_SECRET)
    .update(payload, 'utf8')
    .digest('hex');
  return `${payload}.${sig}`;
}

/** Verifies whether an incoming Next.js visual-edit request carries a valid admin session. */
export function isAuthenticatedVisualEditRequest(req: NextRequest): boolean {
  const cookieToken = req.cookies.get('studio_admin_session')?.value;
  const authHeader = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  if (isValidSessionToken(cookieToken) || isValidSessionToken(authHeader)) {
    return true;
  }
  if (process.env.NODE_ENV !== 'production' && authHeader === 'demo-admin-token') {
    return true;
  }
  return false;
}

async function getStoredPinCredentials(): Promise<{ hash: string; salt: string }> {
  try {
    const backendToken = mintSignedBackendToken();
    const getRes = await fetch(`${BACKEND_BASE_URL}/admin/website-settings`, {
      headers: { Authorization: `Bearer ${backendToken}` },
      cache: 'no-store',
    });

    if (getRes.ok) {
      const { data } = await getRes.json();
      const content = data?.draft?.adminPinHash
        ? data.draft
        : data?.published?.adminPinHash
          ? data.published
          : data?.draft || data?.published;
      if (content?.adminPinHash && content?.adminPinSalt) {
        return { hash: content.adminPinHash, salt: content.adminPinSalt };
      }
    }
  } catch (err) {
    console.warn('[visual-edit-auth] Failed to fetch settings from backend, using defaults:', err);
  }

  return { hash: DEFAULT_HASH, salt: DEFAULT_SALT };
}

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const body = await req.json();
    const { action = 'verify', pin, currentPin, newPin } = body;

    // 1. Verify PIN (with brute-force rate limit protection)
    if (action === 'verify') {
      if (isRateLimitedForPin(clientIp)) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Too many failed PIN attempts. Please wait 15 minutes before trying again.',
          },
          { status: 429 },
        );
      }

      if (!pin || typeof pin !== 'string') {
        return NextResponse.json({ ok: false, error: 'PIN is required' }, { status: 400 });
      }

      const { hash: expectedHash, salt } = await getStoredPinCredentials();
      const inputHash = hashPin(pin, salt);

      const expectedBuffer = Buffer.from(expectedHash, 'hex');
      const inputBuffer = Buffer.from(inputHash, 'hex');

      const isMatch =
        expectedBuffer.length === inputBuffer.length &&
        crypto.timingSafeEqual(expectedBuffer, inputBuffer);

      if (!isMatch) {
        recordFailedPinAttempt(clientIp);
        return NextResponse.json({ ok: false, error: 'Incorrect PIN' }, { status: 401 });
      }

      clearFailedPinAttempts(clientIp);
      const sessionToken = generateSessionToken();
      const res = NextResponse.json({
        ok: true,
        message: 'PIN verified successfully',
        sessionToken,
      });

      res.cookies.set('studio_admin_session', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 60 * 60 * 24,
      });

      return res;
    }

    // 2. Change / Set new PIN (stored and encrypted in Firestore)
    if (action === 'change_pin') {
      if (isRateLimitedForPin(clientIp)) {
        return NextResponse.json(
          { ok: false, error: 'Too many failed attempts. Please wait 15 minutes.' },
          { status: 429 },
        );
      }

      if (!currentPin || !newPin || typeof newPin !== 'string' || newPin.trim().length < 4) {
        return NextResponse.json(
          { ok: false, error: 'New PIN must be at least 4 digits' },
          { status: 400 },
        );
      }

      const { hash: currentHash, salt: currentSalt } = await getStoredPinCredentials();
      const verifyHash = hashPin(currentPin, currentSalt);

      const currentBuf = Buffer.from(currentHash, 'hex');
      const verifyBuf = Buffer.from(verifyHash, 'hex');
      const matchesCurrent =
        currentBuf.length === verifyBuf.length && crypto.timingSafeEqual(currentBuf, verifyBuf);

      if (!matchesCurrent) {
        recordFailedPinAttempt(clientIp);
        return NextResponse.json({ ok: false, error: 'Current PIN is incorrect' }, { status: 401 });
      }

      clearFailedPinAttempts(clientIp);
      const newSalt = crypto.randomBytes(16).toString('hex');
      const newHash = hashPin(newPin, newSalt);
      const backendToken = mintSignedBackendToken();
      const channelKey = deriveChannelKey(backendToken);

      const getRes = await fetch(`${BACKEND_BASE_URL}/admin/website-settings`, {
        headers: { Authorization: `Bearer ${backendToken}` },
        cache: 'no-store',
      });

      if (!getRes.ok) {
        return NextResponse.json(
          { ok: false, error: 'Failed to access Firestore settings' },
          { status: 502 },
        );
      }

      const { data, meta } = await getRes.json();
      const currentDraft = data.draft || data.published || {};
      const expectedUpdatedAt = meta?.updatedAt || data.updatedAt;

      const updatedDraft = {
        ...currentDraft,
        adminPinHash: newHash,
        adminPinSalt: newSalt,
      };

      const patchRes = await fetch(`${BACKEND_BASE_URL}/admin/website-settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${backendToken}`,
        },
        body: JSON.stringify(
          encryptE2EEPayload({ draft: updatedDraft, expectedUpdatedAt }, channelKey),
        ),
      });

      if (!patchRes.ok) {
        return NextResponse.json({ ok: false, error: 'Failed to update PIN draft' }, { status: 502 });
      }

      const patchData = await patchRes.json();
      const nextUpdatedAt = patchData.meta?.updatedAt || patchData.data?.updatedAt;

      await fetch(`${BACKEND_BASE_URL}/admin/website-settings/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${backendToken}`,
        },
        body: JSON.stringify(
          encryptE2EEPayload({ expectedUpdatedAt: nextUpdatedAt, note: null }, channelKey),
        ),
      });

      const sessionToken = generateSessionToken();
      const res = NextResponse.json({
        ok: true,
        message: 'Secret PIN securely updated and encrypted in Firestore!',
        sessionToken,
      });

      res.cookies.set('studio_admin_session', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 60 * 60 * 24,
      });

      return res;
    }

    // 3. Logout / Lock
    if (action === 'logout') {
      const res = NextResponse.json({ ok: true, message: 'Locked successfully' });
      res.cookies.delete('studio_admin_session');
      return res;
    }

    return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const authenticated = isAuthenticatedVisualEditRequest(req);
  return NextResponse.json({ ok: true, authenticated });
}
