import type {
  ApiErrorBody,
  ApiErrorCode,
  ApiResponse,
  ValidationIssue,
} from '@studio/shared-types';
import {
  decryptE2EEPayload,
  deriveChannelKey,
  encryptE2EEPayload,
  isE2EEEnvelope,
  signStudioRequestHeaders,
} from './e2ee.js';

export class PortfolioApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly requestId: string;
  readonly details: ValidationIssue[] | null;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.name = 'PortfolioApiError';
    this.status = status;
    this.code = body.code;
    this.requestId = body.requestId;
    this.details = body.details;
  }
}

export interface TransportOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  /** Async bearer-token provider (e.g. Firebase ID token). */
  getToken?: () => Promise<string | null>;
  /** Extra static or dynamic headers merged into every request. */
  defaultHeaders?: Record<string, string>;
  /**
   * Enables End-to-End Encrypted (E2EE) request/response envelopes and HMAC-SHA256
   * request signing. Defaults to true for live network transport (`!fetchImpl`).
   */
  e2ee?: boolean;
  /**
   * Optional hook allowing framework hosts (such as Next.js Server Components) to attach
   * `next: { tags, revalidate }` or `cache` directives to `RequestInit` without coupling
   * this package to Next.js.
   */
  decorateRequestInit?: (context: {
    method: string;
    path: string;
    cacheTags?: readonly string[] | undefined;
  }) => RequestInit;
}

export interface RequestCallOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
  cacheTags?: readonly string[];
  headers?: Record<string, string>;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
): string {
  const trimmedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${trimmedBase}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export function createHttpTransport(options: TransportOptions) {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    throw new Error('No global fetch implementation available; pass fetchImpl explicitly.');
  }
  const useE2EE = options.e2ee ?? !options.fetchImpl;

  return async function request<T>(path: string, call: RequestCallOptions = {}): Promise<T> {
    const method = call.method ?? 'GET';
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = buildUrl(options.baseUrl, normalizedPath, call.query);

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.defaultHeaders,
      ...call.headers,
    };

    let bearerToken: string | null = null;
    if (options.getToken) {
      bearerToken = await options.getToken();
      if (bearerToken) {
        headers.Authorization = `Bearer ${bearerToken}`;
      }
    }

    const channelKey = deriveChannelKey(bearerToken);

    let requestBody: BodyInit | undefined;
    let serializedBodyText = '';

    const jsonUpload = (
      call.formData as { __studioJsonUpload?: unknown } | undefined
    )?.__studioJsonUpload;

    if (jsonUpload !== undefined) {
      headers['Content-Type'] = 'application/json';
      const payloadToSerialize = useE2EE
        ? encryptE2EEPayload(jsonUpload, channelKey)
        : jsonUpload;
      serializedBodyText = JSON.stringify(payloadToSerialize);
      requestBody = serializedBodyText;
    } else if (call.formData) {
      requestBody = call.formData;
    } else if (call.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      const payloadToSerialize = useE2EE
        ? encryptE2EEPayload(call.body, channelKey)
        : call.body;
      serializedBodyText = JSON.stringify(payloadToSerialize);
      requestBody = serializedBodyText;
    }

    if (useE2EE) {
      const signedHeaders = signStudioRequestHeaders({
        method,
        path: normalizedPath,
        bodyText: serializedBodyText,
        bearerToken,
      });
      Object.assign(headers, signedHeaders);
      if (normalizedPath.startsWith('/admin')) {
        headers['x-studio-e2ee-mode'] = 'full';
      }
    }

    const hostExtras = options.decorateRequestInit?.({
      method,
      path: normalizedPath,
      cacheTags: call.cacheTags,
    });

    const init: RequestInit = {
      ...hostExtras,
      method,
      headers: {
        ...(hostExtras?.headers as Record<string, string> | undefined),
        ...headers,
      },
      ...(requestBody !== undefined ? { body: requestBody } : {}),
      ...(call.signal !== undefined ? { signal: call.signal } : {}),
    };

    const response = await fetchFn(url, init);

    let parsed: ApiResponse<T> | null = null;
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      try {
        parsed = (await response.json()) as ApiResponse<T>;
      } catch {
        parsed = null;
      }
    }

    if (!response.ok || !parsed || !parsed.ok) {
      const errorBody: ApiErrorBody =
        parsed && !parsed.ok
          ? parsed.error
          : {
              code:
                response.status === 401
                  ? 'unauthenticated'
                  : response.status === 403
                    ? 'forbidden'
                    : 'internal',
              message: `Request failed with HTTP ${response.status}`,
              requestId: response.headers.get('x-request-id') ?? 'unknown',
              details: null,
            };
      throw new PortfolioApiError(response.status, errorBody);
    }

    if (isE2EEEnvelope(parsed.data)) {
      return decryptE2EEPayload<T>(parsed.data, channelKey);
    }

    return parsed.data;
  };
}
