import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { PortfolioApiError, createPublicApiClient } from '@studio/api-client';
import type { ApiResponse } from '@studio/shared-types';
import { contactSubmissionSchema, detectContactSpamReason } from '@studio/validation';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 5;
const edgeRateBuckets = new Map<string, number[]>();

function checkSlidingWindow(ipKey: string, nowMs: number): boolean {
  const existing = edgeRateBuckets.get(ipKey) ?? [];
  const active = existing.filter((ts) => nowMs - ts < WINDOW_MS);
  if (active.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    edgeRateBuckets.set(ipKey, active);
    return false;
  }
  active.push(nowMs);
  edgeRateBuckets.set(ipKey, active);
  return true;
}

function getClientIpKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  return request.headers.get('x-real-ip')?.trim() || 'anonymous';
}

/**
 * Validates contact submissions at the website edge (schema, honeypot, minimum completion
 * duration, sliding-window rate guard) and forwards valid inquiries to `POST /public/contact`.
 */
export async function POST(request: Request) {
  const requestId = randomUUID();
  const nowMs = Date.now();

  const ipKey = getClientIpKey(request);
  if (!checkSlidingWindow(ipKey, nowMs)) {
    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'rate_limited',
        message: 'Too many submissions in a short period. Please wait a few minutes and try again.',
        requestId,
        details: null,
      },
    };
    return NextResponse.json(body, { status: 429 });
  }

  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'bad_request',
        message: 'Expected a JSON request body.',
        requestId,
        details: null,
      },
    };
    return NextResponse.json(body, { status: 400 });
  }

  const parsed = contactSubmissionSchema.safeParse(rawJson);
  if (!parsed.success) {
    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'validation_failed',
        message: 'Please review the highlighted fields and try again.',
        requestId,
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.filter(
            (segment): segment is string | number =>
              typeof segment === 'string' || typeof segment === 'number',
          ),
          message: issue.message,
        })),
      },
    };
    return NextResponse.json(body, { status: 400 });
  }

  const spamReason = detectContactSpamReason(parsed.data, nowMs);
  if (spamReason === 'submitted_too_fast' || spamReason === 'clock_skew') {
    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'bad_request',
        message: 'Please take a moment to complete your message before sending.',
        requestId,
        details: null,
      },
    };
    return NextResponse.json(body, { status: 400 });
  }

  // Silently accept honeypot-tripped bot requests only when no backend is configured;
  // when connected, forward so the backend can classify or log spam server-side.
  const baseUrl = process.env.PORTFOLIO_API_BASE_URL?.trim();
  if (!baseUrl) {
    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'upstream_failed',
        message:
          'The studio message service is not yet connected in this environment. Please use the direct email link if available.',
        requestId,
        details: null,
      },
    };
    return NextResponse.json(body, { status: 503 });
  }

  try {
    const userAgent = request.headers.get('user-agent')?.trim();
    const client = createPublicApiClient({
      baseUrl,
      defaultHeaders: {
        'x-forwarded-for': ipKey,
        ...(userAgent ? { 'user-agent': userAgent } : {}),
      },
    });
    const result = await client.submitContact(parsed.data);
    const body: ApiResponse<{ received: true }> = {
      ok: true,
      data: { received: result.received },
    };
    return NextResponse.json(body, { status: 200 });
  } catch (error) {
    if (error instanceof PortfolioApiError) {
      const body: ApiResponse<never> = {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          requestId: error.requestId || requestId,
          details: error.details,
        },
      };
      return NextResponse.json(body, { status: error.status });
    }

    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'upstream_failed',
        message: 'Unable to reach the message service right now. Please try again shortly.',
        requestId,
        details: null,
      },
    };
    return NextResponse.json(body, { status: 502 });
  }
}
