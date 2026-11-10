import { randomUUID } from 'node:crypto';
import {
  COLLECTION_ROUTE_SEGMENTS,
  E2EE_HEADER_NONCE,
  E2EE_HEADER_SIGNATURE,
  E2EE_HEADER_TIMESTAMP,
  E2EE_HEADER_VERSION,
  E2EE_PROTOCOL_VERSION,
  PREVIEW_TOKEN_HEADER,
  SINGLETON_ROUTE_SEGMENTS,
  decryptE2EEPayload,
  deriveChannelKey,
  encryptE2EEPayload,
  isE2EEEnvelope,
} from '@studio/api-client';
import {
  SINGLETON_REQUIRED_ROLE,
  type AdminRecord,
  type AdminRole,
  type ApiSuccess,
  type ContentCollection,
  type SingletonKey,
} from '@studio/shared-types';
import { Errors, toErrorResponse } from '../errors.js';
import type { AdminAuthorizerPort, ClerkTokenVerifierPort } from '../ports.js';
import { extractBearerToken } from '../security/clerk-auth.js';
import type { PortfolioService } from '../services/portfolio-service.js';

const SEGMENT_TO_COLLECTION = new Map<string, ContentCollection>(
  (Object.entries(COLLECTION_ROUTE_SEGMENTS) as [ContentCollection, string][]).map(([col, seg]) => [
    seg,
    col,
  ]),
);

const SEGMENT_TO_SINGLETON = new Map<string, SingletonKey>(
  (Object.entries(SINGLETON_ROUTE_SEGMENTS) as [SingletonKey, string][]).map(([key, seg]) => [
    seg,
    key,
  ]),
);

export interface HttpRouterDeps {
  service: PortfolioService;
  tokenVerifier: ClerkTokenVerifierPort;
  adminAuthorizer: AdminAuthorizerPort;
  allowedOrigins: readonly string[];
}

function buildCorsHeaders(
  originHeader: string | null,
  allowedOrigins: readonly string[],
): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': [
      'Authorization',
      'Content-Type',
      'X-Request-Id',
      PREVIEW_TOKEN_HEADER,
      E2EE_HEADER_VERSION,
      E2EE_HEADER_TIMESTAMP,
      E2EE_HEADER_NONCE,
      E2EE_HEADER_SIGNATURE,
      'x-studio-e2ee-mode',
    ].join(', '),
    'Access-Control-Expose-Headers': `X-Request-Id, ${E2EE_HEADER_VERSION}`,
    'Access-Control-Max-Age': '86400',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  };

  if (originHeader && allowedOrigins.includes(originHeader)) {
    headers['Access-Control-Allow-Origin'] = originHeader;
  }
  return headers;
}

function extractRawBearerToken(request: Request): string | null {
  const raw = request.headers.get('authorization');
  if (!raw) return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match?.[1]?.trim() || null;
}

const INTERNAL_E2EE_KEY_HEADER = 'x-studio-internal-e2ee-key';

function jsonSuccess<T>(
  data: T,
  requestId: string,
  corsHeaders: Record<string, string>,
  status = 200,
): Response {
  const outHeaders = { ...corsHeaders };
  const e2eeChannelKey = outHeaders[INTERNAL_E2EE_KEY_HEADER];
  delete outHeaders[INTERNAL_E2EE_KEY_HEADER];

  const payload = e2eeChannelKey ? encryptE2EEPayload(data, e2eeChannelKey) : data;
  const body: ApiSuccess<unknown> = { ok: true, data: payload };

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Request-Id': requestId,
      ...outHeaders,
    },
  });
}

async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.trim().length === 0) {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw Errors.badRequest('Malformed JSON request body.');
  }

  if (isE2EEEnvelope(parsed)) {
    try {
      const bearerToken = extractRawBearerToken(request);
      const channelKey = deriveChannelKey(bearerToken);
      return decryptE2EEPayload(parsed, channelKey);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'E2EE decryption failed';
      throw Errors.badRequest(`Encrypted request payload rejected: ${msg}`);
    }
  }

  return parsed;
}

function searchParamsToRecord(params: URLSearchParams): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of params.entries()) {
    out[k] = v;
  }
  return out;
}

function normalizePathname(rawPathname: string): string {
  const trimmed = rawPathname.replace(/\/+$/, '') || '/';
  // Support Firebase Function invocation both at `/public/...` and `/api/public/...`.
  if (trimmed === '/api') {
    return '/';
  }
  if (trimmed.startsWith('/api/')) {
    return trimmed.slice(4);
  }
  return trimmed;
}

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  return request.headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

export function createPortfolioHttpHandler(
  deps: HttpRouterDeps,
): (request: Request) => Promise<Response> {
  const { service, tokenVerifier, adminAuthorizer, allowedOrigins } = deps;

  async function authenticateAdmin(request: Request, minimumRole: AdminRole): Promise<AdminRecord> {
    const token = extractBearerToken(request);
    const verified = await tokenVerifier.verifyBearerToken(token);
    const adminId = verified.userId || verified.clerkUserId || '';
    return adminAuthorizer.requireAdmin(adminId, minimumRole);
  }

  return async function handleRequest(request: Request): Promise<Response> {
    const requestId = request.headers.get('x-request-id')?.trim() || randomUUID();
    const corsHeaders = buildCorsHeaders(request.headers.get('origin'), allowedOrigins);
    const method = request.method.toUpperCase();

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const wantEncryptedResponse = request.headers.get('x-studio-e2ee-mode') === 'full';
    const rawBearerToken = extractRawBearerToken(request);

    try {
      const url = new URL(request.url);
      const pathname = normalizePathname(url.pathname);
      const segments = pathname
        .split('/')
        .filter((s) => s.length > 0)
        .map(decodeURIComponent);
      const query = searchParamsToRecord(url.searchParams);

      if (segments[0] === 'admin') {
        corsHeaders['Cache-Control'] = 'no-store, no-cache, must-revalidate, private';
        corsHeaders[E2EE_HEADER_VERSION] = E2EE_PROTOCOL_VERSION;
        if (wantEncryptedResponse) {
          corsHeaders[INTERNAL_E2EE_KEY_HEADER] = deriveChannelKey(rawBearerToken);
        }
      }

      if (method === 'GET' && pathname === '/health') {
        corsHeaders[E2EE_HEADER_VERSION] = E2EE_PROTOCOL_VERSION;
        return jsonSuccess({ status: 'ok' as const }, requestId, corsHeaders);
      }

      /* ==================================================================== */
      /*                              /public/*                               */
      /* ==================================================================== */
      if (segments[0] === 'public') {
        const previewToken = request.headers.get(PREVIEW_TOKEN_HEADER);
        const resource = segments[1];
        const slugParam = segments[2];

        if (method === 'GET' && resource === 'site' && segments.length === 2) {
          return jsonSuccess(
            await service.getPublicSiteBundle(previewToken),
            requestId,
            corsHeaders,
          );
        }
        if (method === 'GET' && resource === 'profile' && segments.length === 2) {
          return jsonSuccess(
            await service.getPublicSingleton('profile', previewToken),
            requestId,
            corsHeaders,
          );
        }
        if (method === 'GET' && resource === 'settings' && segments.length === 2) {
          return jsonSuccess(
            await service.getPublicSingleton('website_settings', previewToken),
            requestId,
            corsHeaders,
          );
        }
        if (method === 'GET' && resource === 'design-tokens' && segments.length === 2) {
          return jsonSuccess(
            await service.getPublicSingleton('design_tokens', previewToken),
            requestId,
            corsHeaders,
          );
        }
        if (method === 'GET' && resource === 'navigation' && segments.length === 2) {
          return jsonSuccess(
            await service.getPublicSingleton('navigation', previewToken),
            requestId,
            corsHeaders,
          );
        }

        if (method === 'GET' && resource === 'projects') {
          if (segments.length === 2) {
            return jsonSuccess(
              await service.listPublicItems('projects', query, previewToken),
              requestId,
              corsHeaders,
            );
          }
          if (segments.length === 3 && slugParam) {
            return jsonSuccess(
              await service.getPublicProjectDetail(slugParam, previewToken),
              requestId,
              corsHeaders,
            );
          }
        }

        if (method === 'GET' && resource === 'project-categories' && segments.length === 2) {
          return jsonSuccess(
            await service.listAllPublicItems('project_categories', previewToken),
            requestId,
            corsHeaders,
          );
        }

        if (method === 'GET' && resource === 'graphic-design') {
          if (segments.length === 2) {
            return jsonSuccess(
              await service.listPublicItems('graphic_design', query, previewToken),
              requestId,
              corsHeaders,
            );
          }
          if (segments.length === 3 && slugParam) {
            return jsonSuccess(
              await service.getPublicItemBySlug('graphic_design', slugParam, previewToken),
              requestId,
              corsHeaders,
            );
          }
        }

        if (method === 'GET' && resource === 'photography' && segments.length === 2) {
          return jsonSuccess(
            await service.listPublicItems('photography', query, previewToken),
            requestId,
            corsHeaders,
          );
        }

        if (method === 'GET' && resource === 'photography-collections' && segments.length === 2) {
          return jsonSuccess(
            await service.listAllPublicItems('photography_collections', previewToken),
            requestId,
            corsHeaders,
          );
        }

        if (method === 'GET' && resource === 'blog-posts') {
          if (segments.length === 2) {
            return jsonSuccess(
              await service.listPublicItems('blog_posts', query, previewToken),
              requestId,
              corsHeaders,
            );
          }
          if (segments.length === 3 && slugParam) {
            return jsonSuccess(
              await service.getPublicItemBySlug('blog_posts', slugParam, previewToken),
              requestId,
              corsHeaders,
            );
          }
        }

        if (method === 'GET' && resource === 'skills' && segments.length === 2) {
          return jsonSuccess(
            await service.listAllPublicItems('skills', previewToken),
            requestId,
            corsHeaders,
          );
        }

        if (method === 'GET' && resource === 'experience' && segments.length === 2) {
          return jsonSuccess(
            await service.listAllPublicItems('experience', previewToken),
            requestId,
            corsHeaders,
          );
        }

        if (method === 'GET' && resource === 'education' && segments.length === 2) {
          return jsonSuccess(
            await service.listAllPublicItems('education', previewToken),
            requestId,
            corsHeaders,
          );
        }

        if (method === 'POST' && resource === 'contact' && segments.length === 2) {
          const payload = await readJsonBody(request);
          const result = await service.submitPublicContact(
            payload,
            extractClientIp(request),
            request.headers.get('user-agent'),
          );
          return jsonSuccess(result, requestId, corsHeaders, 201);
        }

        throw Errors.notFound(`Unknown public endpoint: ${method} ${pathname}`);
      }

      /* ==================================================================== */
      /*                               /admin/*                               */
      /* ==================================================================== */
      if (segments[0] === 'admin') {
        const resource = segments[1];
        if (!resource) {
          throw Errors.notFound('Missing admin resource path.');
        }

        // 1. Session & Dashboard
        if (resource === 'session' && segments.length === 2 && method === 'GET') {
          const admin = await authenticateAdmin(request, 'editor');
          return jsonSuccess({ admin }, requestId, corsHeaders);
        }

        if (resource === 'dashboard' && segments.length === 2 && method === 'GET') {
          await authenticateAdmin(request, 'editor');
          return jsonSuccess(await service.getDashboardSummary(), requestId, corsHeaders);
        }

        // 2. Signed Preview Link
        if (resource === 'preview' && segments.length === 2 && method === 'POST') {
          const admin = await authenticateAdmin(request, 'editor');
          const payload = await readJsonBody(request);
          return jsonSuccess(service.createPreviewLink(payload, admin), requestId, corsHeaders);
        }

        // 3. Media Library
        if (resource === 'media') {
          if (segments[2] === 'capabilities' && segments.length === 3 && method === 'GET') {
            await authenticateAdmin(request, 'editor');
            return jsonSuccess(service.getMediaCapabilities(), requestId, corsHeaders);
          }

          if (segments.length === 2 && method === 'GET') {
            await authenticateAdmin(request, 'editor');
            return jsonSuccess(await service.listAdminMedia(query), requestId, corsHeaders);
          }

          if (segments[2] === 'upload' && segments.length === 3 && method === 'POST') {
            const admin = await authenticateAdmin(request, 'editor');
            const reqContentType = request.headers.get('content-type') ?? '';

            if (reqContentType.includes('application/json')) {
              const jsonPayload = (await readJsonBody(request)) as {
                fileBase64?: unknown;
                filename?: unknown;
                meta?: unknown;
              };
              if (typeof jsonPayload?.fileBase64 !== 'string' || !jsonPayload.fileBase64) {
                throw Errors.badRequest('Missing "fileBase64" string in JSON media upload.');
              }
              const cleanBase64 = jsonPayload.fileBase64.replace(
                /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
                '',
              );
              const bytes = new Uint8Array(Buffer.from(cleanBase64, 'base64'));
              const filename =
                typeof jsonPayload.filename === 'string' && jsonPayload.filename.trim().length > 0
                  ? jsonPayload.filename.trim()
                  : 'upload.jpg';
              const asset = await service.uploadAdminMedia(
                bytes,
                filename,
                jsonPayload.meta,
                admin,
              );
              return jsonSuccess(asset, requestId, corsHeaders, 201);
            }

            let formData: FormData;
            try {
              formData = await request.formData();
            } catch {
              throw Errors.badRequest('Expected multipart/form-data upload request.');
            }

            const fileField = formData.get('file');
            const base64Field = formData.get('fileBase64');
            const metaField = formData.get('meta');
            if (typeof metaField !== 'string') {
              throw Errors.badRequest('Missing "meta" JSON field in multipart upload.');
            }

            let parsedMetaJson: unknown;
            try {
              parsedMetaJson = JSON.parse(metaField);
            } catch {
              throw Errors.badRequest('Malformed JSON in "meta" upload field.');
            }

            let bytes: Uint8Array;
            let filename = 'upload';
            if (fileField instanceof Blob) {
              filename =
                'name' in fileField && typeof fileField.name === 'string'
                  ? fileField.name
                  : 'upload';
              bytes = new Uint8Array(await fileField.arrayBuffer());
            } else if (typeof base64Field === 'string' && base64Field.length > 0) {
              const cleanBase64 = base64Field.replace(
                /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
                '',
              );
              bytes = new Uint8Array(Buffer.from(cleanBase64, 'base64'));
              const fnameField = formData.get('filename');
              if (typeof fnameField === 'string' && fnameField.trim().length > 0) {
                filename = fnameField.trim();
              }
            } else {
              throw Errors.badRequest('Missing "file" binary field in multipart upload.');
            }

            const asset = await service.uploadAdminMedia(bytes, filename, parsedMetaJson, admin);
            return jsonSuccess(asset, requestId, corsHeaders, 201);
          }

          const mediaId = segments[2];
          if (mediaId && segments.length === 3) {
            if (method === 'PATCH') {
              const admin = await authenticateAdmin(request, 'editor');
              const payload = await readJsonBody(request);
              return jsonSuccess(
                await service.updateAdminMediaMetadata(mediaId, payload, admin),
                requestId,
                corsHeaders,
              );
            }
            if (method === 'DELETE') {
              const admin = await authenticateAdmin(request, 'editor');
              return jsonSuccess(
                await service.deleteAdminMedia(mediaId, admin),
                requestId,
                corsHeaders,
              );
            }
          }
        }

        // 4. Contact Messages Inbox
        if (resource === 'contact-messages') {
          if (segments.length === 2 && method === 'GET') {
            await authenticateAdmin(request, 'editor');
            return jsonSuccess(await service.listContactMessages(query), requestId, corsHeaders);
          }

          const messageId = segments[2];
          if (messageId && segments.length === 3) {
            if (method === 'PATCH') {
              const admin = await authenticateAdmin(request, 'editor');
              const payload = await readJsonBody(request);
              return jsonSuccess(
                await service.updateContactMessageStatus(messageId, payload, admin),
                requestId,
                corsHeaders,
              );
            }
            if (method === 'DELETE') {
              const admin = await authenticateAdmin(request, 'editor');
              return jsonSuccess(
                await service.deleteContactMessage(messageId, admin),
                requestId,
                corsHeaders,
              );
            }
          }
        }

        // 5. Singletons (`profile`, `website-settings`, `design-tokens`, `navigation`)
        const singletonKey = SEGMENT_TO_SINGLETON.get(resource);
        if (singletonKey) {
          const writeRole = SINGLETON_REQUIRED_ROLE[singletonKey];

          if (segments.length === 2 && method === 'GET') {
            const admin = await authenticateAdmin(request, 'editor');
            return jsonSuccess(
              await service.getOrInitSingleton(singletonKey, admin),
              requestId,
              corsHeaders,
            );
          }

          if (segments.length === 2 && method === 'PATCH') {
            const admin = await authenticateAdmin(request, writeRole);
            const payload = await readJsonBody(request);
            return jsonSuccess(
              await service.updateSingletonDraft(singletonKey, payload, admin),
              requestId,
              corsHeaders,
            );
          }

          if (segments[2] === 'publish' && segments.length === 3 && method === 'POST') {
            const admin = await authenticateAdmin(request, writeRole);
            const payload = await readJsonBody(request);
            return jsonSuccess(
              await service.publishSingleton(singletonKey, payload, admin),
              requestId,
              corsHeaders,
            );
          }

          if (segments[2] === 'revisions' && segments.length === 3 && method === 'GET') {
            await authenticateAdmin(request, 'editor');
            return jsonSuccess(
              await service.listSingletonRevisions(singletonKey),
              requestId,
              corsHeaders,
            );
          }

          if (segments[2] === 'revert' && segments.length === 3 && method === 'POST') {
            const admin = await authenticateAdmin(request, writeRole);
            const payload = await readJsonBody(request);
            return jsonSuccess(
              await service.revertSingleton(singletonKey, payload, admin),
              requestId,
              corsHeaders,
            );
          }
        }

        // 6. Content Collections (`projects`, `project-categories`, `skills`, ...)
        const collection = SEGMENT_TO_COLLECTION.get(resource);
        if (collection) {
          if (segments.length === 2 && method === 'GET') {
            await authenticateAdmin(request, 'editor');
            return jsonSuccess(
              await service.listAdminCollection(collection, query),
              requestId,
              corsHeaders,
            );
          }

          if (segments.length === 2 && method === 'POST') {
            const admin = await authenticateAdmin(request, 'editor');
            const payload = await readJsonBody(request);
            return jsonSuccess(
              await service.createAdminDocument(collection, payload, admin),
              requestId,
              corsHeaders,
              201,
            );
          }

          if (segments[2] === 'reorder' && segments.length === 3 && method === 'POST') {
            const admin = await authenticateAdmin(request, 'editor');
            const payload = await readJsonBody(request);
            return jsonSuccess(
              await service.reorderAdminCollection(collection, payload, admin),
              requestId,
              corsHeaders,
            );
          }

          const itemId = segments[2];
          if (itemId && segments.length === 3) {
            if (method === 'GET') {
              await authenticateAdmin(request, 'editor');
              return jsonSuccess(
                await service.getAdminDocument(collection, itemId),
                requestId,
                corsHeaders,
              );
            }
            if (method === 'PATCH') {
              const admin = await authenticateAdmin(request, 'editor');
              const payload = await readJsonBody(request);
              return jsonSuccess(
                await service.updateAdminDraft(collection, itemId, payload, admin),
                requestId,
                corsHeaders,
              );
            }
            if (method === 'DELETE') {
              const admin = await authenticateAdmin(request, 'editor');
              return jsonSuccess(
                await service.deleteAdminDocument(collection, itemId, admin),
                requestId,
                corsHeaders,
              );
            }
          }

          const subAction = segments[3];
          if (itemId && subAction && segments.length === 4) {
            if (subAction === 'publish' && method === 'POST') {
              const admin = await authenticateAdmin(request, 'editor');
              const payload = await readJsonBody(request);
              return jsonSuccess(
                await service.publishAdminDocument(collection, itemId, payload, admin),
                requestId,
                corsHeaders,
              );
            }
            if (subAction === 'unpublish' && method === 'POST') {
              const admin = await authenticateAdmin(request, 'editor');
              return jsonSuccess(
                await service.unpublishAdminDocument(collection, itemId, admin),
                requestId,
                corsHeaders,
              );
            }
            if (subAction === 'archive' && method === 'POST') {
              const admin = await authenticateAdmin(request, 'editor');
              return jsonSuccess(
                await service.archiveAdminDocument(collection, itemId, admin),
                requestId,
                corsHeaders,
              );
            }
            if (subAction === 'restore' && method === 'POST') {
              const admin = await authenticateAdmin(request, 'editor');
              return jsonSuccess(
                await service.restoreAdminDocument(collection, itemId, admin),
                requestId,
                corsHeaders,
              );
            }
            if (subAction === 'revisions' && method === 'GET') {
              await authenticateAdmin(request, 'editor');
              return jsonSuccess(
                await service.listAdminRevisions(collection, itemId),
                requestId,
                corsHeaders,
              );
            }
            if (subAction === 'revert' && method === 'POST') {
              const admin = await authenticateAdmin(request, 'editor');
              const payload = await readJsonBody(request);
              return jsonSuccess(
                await service.revertAdminDocument(collection, itemId, payload, admin),
                requestId,
                corsHeaders,
              );
            }
          }
        }

        throw Errors.notFound(`Unknown admin endpoint: ${method} ${pathname}`);
      }

      throw Errors.notFound(`Endpoint not found: ${method} ${pathname}`);
    } catch (error) {
      delete corsHeaders[INTERNAL_E2EE_KEY_HEADER];
      return toErrorResponse(error, requestId, corsHeaders);
    }
  };
}
