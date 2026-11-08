import type {
  Request as FirebaseRequest,
  Response as FirebaseResponse,
} from 'firebase-functions/v2/https';

export type WebRequestHandler = (request: Request) => Promise<Response>;

function buildRequestUrl(req: FirebaseRequest): string {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const rawProto = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto;
  const protocol = rawProto?.split(',')[0]?.trim() || req.protocol || 'https';

  const forwardedHost = req.headers['x-forwarded-host'];
  const rawHost = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost;
  const host = rawHost?.split(',')[0]?.trim() || req.headers.host || 'localhost';

  const rawPath = req.originalUrl || req.url || '/';
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return `${protocol}://${host}${path}`;
}

function buildRequestHeaders(req: FirebaseRequest): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(key, item);
      }
    } else {
      headers.set(key, value);
    }
  }
  return headers;
}

function extractRawBodyBytes(req: FirebaseRequest): Uint8Array<ArrayBuffer> | undefined {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD') {
    return undefined;
  }

  if (req.rawBody && req.rawBody.byteLength > 0) {
    const copy = new Uint8Array(req.rawBody.byteLength);
    copy.set(req.rawBody);
    return copy;
  }

  if (typeof req.body === 'string' && req.body.length > 0) {
    const encoded = new TextEncoder().encode(req.body);
    const copy = new Uint8Array(encoded.byteLength);
    copy.set(encoded);
    return copy;
  }

  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    const encoded = new TextEncoder().encode(JSON.stringify(req.body));
    const copy = new Uint8Array(encoded.byteLength);
    copy.set(encoded);
    return copy;
  }

  return undefined;
}

/**
 * Bridges Firebase Cloud Functions v2 `(req, res)` invocations to our portable WHATWG
 * `Request` -> `Response` router, preserving raw binary buffers (`req.rawBody`) so
 * `multipart/form-data` media uploads parse cleanly via `request.formData()`.
 */
export function createFirebaseHttpsBridge(
  resolveHandler: () => WebRequestHandler,
): (req: FirebaseRequest, res: FirebaseResponse) => Promise<void> {
  return async function firebaseHttpsBridge(
    req: FirebaseRequest,
    res: FirebaseResponse,
  ): Promise<void> {
    try {
      const handler = resolveHandler();
      const url = buildRequestUrl(req);
      const method = (req.method || 'GET').toUpperCase();
      const headers = buildRequestHeaders(req);
      const bodyBytes = extractRawBodyBytes(req);

      const requestInit: RequestInit =
        bodyBytes !== undefined ? { method, headers, body: bodyBytes } : { method, headers };

      const webRequest = new Request(url, requestInit);
      const webResponse = await handler(webRequest);

      if (typeof res.status === 'function') {
        res.status(webResponse.status);
      } else {
        res.statusCode = webResponse.status;
      }
      webResponse.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });

      if (webResponse.status === 204 || method === 'HEAD') {
        res.end();
        return;
      }

      const responseBuffer = Buffer.from(await webResponse.arrayBuffer());
      if (typeof res.send === 'function') {
        res.send(responseBuffer);
      } else {
        res.end(responseBuffer);
      }
    } catch (error) {
      console.error('[functions:bridge] Unhandled bridge failure', {
        name: error instanceof Error ? error.name : 'UnknownError',
        message: error instanceof Error ? error.message : 'Unexpected failure',
      });
      if (!res.headersSent) {
        if (typeof res.status === 'function') {
          res.status(500).json({
            ok: false,
            error: {
              code: 'internal_error',
              message: 'An unexpected server error occurred.',
              requestId: 'bridge-failure',
            },
          });
        } else {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: false,
              error: {
                code: 'internal_error',
                message: 'An unexpected server error occurred.',
                requestId: 'bridge-failure',
              },
            }),
          );
        }
      }
    }
  };
}
