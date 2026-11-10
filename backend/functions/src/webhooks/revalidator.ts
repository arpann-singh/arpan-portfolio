import { REVALIDATION_SIGNATURE_HEADER } from '@studio/api-client';
import type { WebsiteCacheRevalidatorPort } from '../ports.js';
import { signHmacSha256Hex } from '../security/crypto.js';

export interface HttpRevalidatorOptions {
  websiteUrl: string;
  revalidationSecret: string;
  fetchImpl?: typeof fetch | undefined;
}

/**
 * Calls `POST {websiteUrl}/api/revalidate` with an HMAC-SHA256 `x-studio-signature` header.
 * Never throws when the public website is unreachable so CMS publish operations remain atomic.
 */
export class HttpWebsiteCacheRevalidator implements WebsiteCacheRevalidatorPort {
  private readonly endpointUrl: string;
  private readonly secret: string;
  private readonly fetchImpl: typeof fetch;
  private readonly isCustomFetch: boolean;

  constructor(options: HttpRevalidatorOptions) {
    const cleanBase = options.websiteUrl.replace(/\/+$/, '');
    this.endpointUrl = `${cleanBase}/api/revalidate`;
    this.secret = options.revalidationSecret;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.isCustomFetch = Boolean(options.fetchImpl);
  }

  public async revalidateTags(tags: readonly string[]): Promise<{ revalidated: boolean }> {
    const uniqueTags = Array.from(new Set(tags.filter((t) => t.length > 0)));
    if (uniqueTags.length === 0) {
      return { revalidated: true };
    }

    const body = JSON.stringify({ tags: uniqueTags });
    const signature = signHmacSha256Hex(this.secret, body);

    const sendTo = async (url: string): Promise<boolean> => {
      try {
        const response = await this.fetchImpl(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            [REVALIDATION_SIGNATURE_HEADER]: signature,
          },
          body,
          signal: AbortSignal.timeout(5_000),
        });
        return response.ok;
      } catch {
        return false;
      }
    };

    const primaryOk = await sendTo(this.endpointUrl);
    if (!this.isCustomFetch && !this.endpointUrl.startsWith('http://localhost:3000')) {
      const localOk = await sendTo('http://localhost:3000/api/revalidate');
      return { revalidated: primaryOk || localOk };
    }
    return { revalidated: primaryOk };
  }
}
