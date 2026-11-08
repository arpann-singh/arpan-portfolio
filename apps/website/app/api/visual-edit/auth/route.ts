import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const BACKEND_BASE_URL =
  process.env.PORTFOLIO_API_BASE_URL ||
  'http://localhost:5001/portfolio-arpan/us-central1/api';

const DEFAULT_SALT = 'studio_arpan_salt_2026';
// Default PIN is '2026'
const DEFAULT_HASH = '5e012e58858aad9242a05ccfd7e6e1c7a260a12a234e5f6a669b6204580c3a8e';
const HMAC_SECRET = process.env.STUDIO_PIN_SECRET || 'studio_atelier_hmac_secret_2026_xyz';

function hashPin(pin: string, salt: string): string {
  return crypto
    .createHash('sha256')
    .update(`${salt}:${pin.trim()}`)
    .digest('hex');
}

function generateSessionToken(): string {
  const dayStamp = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  return crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(`studio_admin_session:${dayStamp}`)
    .digest('hex');
}

export function isValidSessionToken(token?: string | null): boolean {
  if (!token) return false;
  const currentToken = generateSessionToken();
  // Also check yesterday's stamp in case of day rollover
  const yesterdayStamp = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) - 1;
  const yesterdayToken = crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(`studio_admin_session:${yesterdayStamp}`)
    .digest('hex');

  return token === currentToken || token === yesterdayToken;
}

async function getStoredPinCredentials(): Promise<{ hash: string; salt: string }> {
  try {
    const getRes = await fetch(`${BACKEND_BASE_URL}/admin/website-settings`, {
      headers: { Authorization: 'Bearer demo-admin-token' },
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
    const body = await req.json();
    const { action = 'verify', pin, currentPin, newPin } = body;

    // 1. Verify PIN
    if (action === 'verify') {
      if (!pin || typeof pin !== 'string') {
        return NextResponse.json({ ok: false, error: 'PIN is required' }, { status: 400 });
      }

      const { hash: expectedHash, salt } = await getStoredPinCredentials();
      const inputHash = hashPin(pin, salt);

      // Timing safe comparison to mitigate timing attacks
      const expectedBuffer = Buffer.from(expectedHash, 'hex');
      const inputBuffer = Buffer.from(inputHash, 'hex');

      const isMatch =
        expectedBuffer.length === inputBuffer.length &&
        crypto.timingSafeEqual(expectedBuffer, inputBuffer);

      if (!isMatch) {
        return NextResponse.json({ ok: false, error: 'Incorrect PIN' }, { status: 401 });
      }

      const sessionToken = generateSessionToken();
      const res = NextResponse.json({
        ok: true,
        message: 'PIN verified successfully',
        sessionToken,
      });

      res.cookies.set('studio_admin_session', sessionToken, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24, // 24 hours
      });

      return res;
    }

    // 2. Change / Set new PIN (stored and encrypted in Firestore)
    if (action === 'change_pin') {
      if (!currentPin || !newPin || typeof newPin !== 'string' || newPin.trim().length < 4) {
        return NextResponse.json(
          { ok: false, error: 'New PIN must be at least 4 digits' },
          { status: 400 }
        );
      }

      const { hash: currentHash, salt: currentSalt } = await getStoredPinCredentials();
      const verifyHash = hashPin(currentPin, currentSalt);

      if (verifyHash !== currentHash) {
        return NextResponse.json({ ok: false, error: 'Current PIN is incorrect' }, { status: 401 });
      }

      // Generate new salt and salted hash
      const newSalt = crypto.randomBytes(16).toString('hex');
      const newHash = hashPin(newPin, newSalt);

      // Fetch current document & concurrency token
      const getRes = await fetch(`${BACKEND_BASE_URL}/admin/website-settings`, {
        headers: { Authorization: 'Bearer demo-admin-token' },
        cache: 'no-store',
      });

      if (!getRes.ok) {
        return NextResponse.json(
          { ok: false, error: 'Failed to access Firestore settings' },
          { status: 502 }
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

      // Patch draft
      const patchRes = await fetch(`${BACKEND_BASE_URL}/admin/website-settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-admin-token',
        },
        body: JSON.stringify({
          draft: updatedDraft,
          expectedUpdatedAt,
        }),
      });

      if (!patchRes.ok) {
        return NextResponse.json({ ok: false, error: 'Failed to update PIN draft' }, { status: 502 });
      }

      // Publish to live Firestore
      const patchData = await patchRes.json();
      const nextUpdatedAt = patchData.meta?.updatedAt || patchData.data?.updatedAt;

      await fetch(`${BACKEND_BASE_URL}/admin/website-settings/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-admin-token',
        },
        body: JSON.stringify({
          expectedUpdatedAt: nextUpdatedAt,
          note: null,
        }),
      });

      const sessionToken = generateSessionToken();
      const res = NextResponse.json({
        ok: true,
        message: 'Secret PIN securely updated and encrypted in Firestore!',
        sessionToken,
      });

      res.cookies.set('studio_admin_session', sessionToken, {
        httpOnly: true,
        sameSite: 'lax',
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
  const cookieToken = req.cookies.get('studio_admin_session')?.value;
  const authHeader = req.headers.get('authorization')?.replace('Bearer ', '');
  const token = cookieToken || authHeader;

  const authenticated = isValidSessionToken(token);
  return NextResponse.json({ ok: true, authenticated });
}
