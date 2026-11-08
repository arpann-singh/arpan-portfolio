import { z } from 'zod';
import {
  MAX_UPLOAD_BYTES,
  type MediaProviderCapabilities,
  type StoredMediaObject,
} from '@studio/shared-types';
import { Errors } from '../errors.js';
import type { MediaStoragePort, MediaUploadInput } from '../ports.js';
import { inspectImageBytes } from './image-inspector.js';

const imgbbSuccessResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    id: z.string().min(1),
    url: z.url(),
    display_url: z.url().optional(),
    width: z.coerce.number().int().positive().optional(),
    height: z.coerce.number().int().positive().optional(),
    size: z.coerce.number().int().positive().optional(),
    thumb: z.object({ url: z.url() }).optional(),
    medium: z.object({ url: z.url() }).optional(),
    delete_url: z.url().optional(),
  }),
});

export interface ImgbbAdapterOptions {
  apiKey: string;
  endpointUrl?: string | undefined;
  fetchImpl?: typeof fetch | undefined;
}

/**
 * Server-only ImgBB upload adapter implementing `MediaStoragePort`.
 *
 * Security invariants:
 * - `IMGBB_API_KEY` never leaves the server or appears in error payloads.
 * - Binary headers are verified with `inspectImageBytes` before contacting ImgBB.
 * - Advertises `supportsRemoteDelete: false` honestly because ImgBB's `delete_url` is a
 *   browser page rather than an authenticated programmatic deletion endpoint.
 */
export class ImgbbMediaStorageAdapter implements MediaStoragePort {
  public readonly capabilities: MediaProviderCapabilities = {
    provider: 'imgbb',
    maxUploadBytes: MAX_UPLOAD_BYTES,
    supportsRemoteDelete: false,
  };

  private readonly apiKey: string;
  private readonly endpointUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: ImgbbAdapterOptions) {
    this.apiKey = options.apiKey;
    this.endpointUrl = options.endpointUrl ?? 'https://api.imgbb.com/1/upload';
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  public async upload(input: MediaUploadInput): Promise<StoredMediaObject> {
    if (!this.apiKey || this.apiKey.startsWith('dev_placeholder')) {
      throw Errors.badRequest(
        'IMGBB_API_KEY is not configured. Please add your API key from https://api.imgbb.com/ to backend/functions/.env to enable photo uploads.',
      );
    }
    const inspected = inspectImageBytes(input.bytes);

    const safeBaseName =
      input.filename
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64) || 'studio-media';

    const form = new FormData();
    form.set('key', this.apiKey);
    const ext =
      inspected.mimeType === 'image/jpeg'
        ? 'jpg'
        : inspected.mimeType === 'image/webp'
          ? 'webp'
          : inspected.mimeType === 'image/gif'
            ? 'gif'
            : 'png';
    const blob = new Blob([input.bytes as unknown as BlobPart], { type: inspected.mimeType });
    form.set('image', blob, `${safeBaseName}.${ext}`);

    let response: Response;
    try {
      response = await this.fetchImpl(this.endpointUrl, {
        method: 'POST',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          Accept: 'application/json',
        },
        body: form,
        signal: AbortSignal.timeout(25_000),
      });
    } catch {
      throw Errors.upstreamFailed('Media storage provider could not be reached. Please retry.');
    }

    if (!response.ok) {
      let detail = `(HTTP ${response.status})`;
      try {
        const errJson = (await response.json()) as any;
        if (errJson?.error?.message) {
          detail = `${errJson.error.message} (ImgBB error ${errJson.error.code ?? response.status})`;
        }
      } catch {
        // ignore json parse error
      }
      throw Errors.upstreamFailed(`Media storage provider rejected the upload: ${detail}`);
    }

    let rawJson: unknown;
    try {
      rawJson = await response.json();
    } catch {
      throw Errors.upstreamFailed('Media storage provider returned an invalid JSON response.');
    }

    const parsed = imgbbSuccessResponseSchema.safeParse(rawJson);
    if (!parsed.success) {
      throw Errors.upstreamFailed('Media storage provider returned an unexpected payload schema.');
    }

    const { data } = parsed.data;
    const primaryUrl = data.url;
    const displayUrl = data.display_url ?? primaryUrl;

    return {
      provider: 'imgbb',
      providerAssetId: data.id,
      url: primaryUrl,
      displayUrl,
      thumbUrl: data.thumb?.url ?? null,
      mediumUrl: data.medium?.url ?? null,
      width: data.width ?? inspected.width,
      height: data.height ?? inspected.height,
      sizeBytes: data.size ?? inspected.sizeBytes,
      mimeType: inspected.mimeType,
      providerDeleteUrl: data.delete_url ?? null,
    };
  }

  public async deleteRemote(): Promise<boolean> {
    return false;
  }
}
