import { randomUUID } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import type { ApiResponse } from '@studio/shared-types';
import { revalidationRequestSchema } from '@studio/validation';
import { REVALIDATION_SIGNATURE_HEADER } from '@/lib/contracts';
import { verifyHmacSha256Signature } from '@/lib/webhooks';

/**
 * Signed cache-invalidation webhook called by Firebase Cloud Functions after a CMS
 * publish / unpublish / archive operation.
 */
export async function POST(request: Request) {
  const requestId = randomUUID();
  const secret = process.env.REVALIDATION_SECRET ?? '';

  const rawBody = await request.text();
  const signature = request.headers.get(REVALIDATION_SIGNATURE_HEADER);

  if (!verifyHmacSha256Signature(secret, rawBody, signature)) {
    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'forbidden',
        message: 'Invalid or missing revalidation signature.',
        requestId,
        details: null,
      },
    };
    return NextResponse.json(body, { status: 403 });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'bad_request',
        message: 'Malformed JSON body.',
        requestId,
        details: null,
      },
    };
    return NextResponse.json(body, { status: 400 });
  }

  const parsed = revalidationRequestSchema.safeParse(parsedJson);
  if (!parsed.success) {
    const body: ApiResponse<never> = {
      ok: false,
      error: {
        code: 'validation_failed',
        message: 'Invalid revalidation payload.',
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

  for (const tag of parsed.data.tags) {
    revalidateTag(tag, { expire: 0 });
  }

  const responseBody: ApiResponse<{ revalidated: true; tags: string[] }> = {
    ok: true,
    data: {
      revalidated: true,
      tags: parsed.data.tags,
    },
  };
  return NextResponse.json(responseBody, { status: 200 });
}
