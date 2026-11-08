import type { ZodError } from 'zod';
import type { ApiErrorCode, ApiFailure, ValidationIssue } from '@studio/shared-types';

export class AppError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly details: ValidationIssue[] | null;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details: ValidationIssue[] | null = null,
  ) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function zodToValidationIssues(error: ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.filter(
      (segment): segment is string | number =>
        typeof segment === 'string' || typeof segment === 'number',
    ),
    message: issue.message,
  }));
}

export const Errors = {
  badRequest: (message: string) => new AppError(400, 'bad_request', message),
  validationFailed: (message: string, details: ValidationIssue[]) =>
    new AppError(400, 'validation_failed', message, details),
  fromZod: (error: ZodError, message = 'Validation failed.') =>
    new AppError(400, 'validation_failed', message, zodToValidationIssues(error)),
  unauthenticated: (message = 'Authentication is required.') =>
    new AppError(401, 'unauthenticated', message),
  forbidden: (message = 'You do not have permission to perform this action.') =>
    new AppError(403, 'forbidden', message),
  notFound: (message = 'Requested resource was not found.') =>
    new AppError(404, 'not_found', message),
  conflict: (message: string) => new AppError(409, 'conflict', message),
  payloadTooLarge: (message: string) => new AppError(413, 'payload_too_large', message),
  unsupportedMediaType: (message: string) => new AppError(415, 'unsupported_media_type', message),
  rateLimited: (message = 'Rate limit exceeded. Please try again shortly.') =>
    new AppError(429, 'rate_limited', message),
  upstreamFailed: (message: string) => new AppError(502, 'upstream_failed', message),
  internal: (message = 'An unexpected server error occurred.') =>
    new AppError(500, 'internal', message),
} as const;

export function toErrorResponse(
  error: unknown,
  requestId: string,
  extraHeaders: Record<string, string> = {},
): Response {
  if (!(error instanceof AppError)) {
    console.error('[toErrorResponse unhandled error]:', error);
  }
  const appErr =
    error instanceof AppError ? error : Errors.internal('An unexpected server error occurred.');

  const payload: ApiFailure = {
    ok: false,
    error: {
      code: appErr.code,
      message: appErr.message,
      requestId,
      details: appErr.details,
    },
  };

  return new Response(JSON.stringify(payload), {
    status: appErr.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Request-Id': requestId,
      ...extraHeaders,
    },
  });
}
