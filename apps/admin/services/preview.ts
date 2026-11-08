import * as WebBrowser from 'expo-web-browser';
import type { AdminApiClient } from './contracts';

/**
 * Mints a short-lived HMAC-signed Next.js Draft Mode preview URL via Cloud Functions
 * and opens it inside an Android Chrome Custom Tab so the administrator can verify
 * unpublished layout and motion on a real mobile viewport before publishing.
 */
export async function openSignedDraftPreview(
  api: AdminApiClient,
  targetPath: string,
): Promise<void> {
  const normalizedPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  const preview = await api.createPreviewLink({ path: normalizedPath });
  await WebBrowser.openBrowserAsync(preview.url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
    showTitle: true,
  });
}

export async function openExternalStudioUrl(url: string): Promise<void> {
  await WebBrowser.openBrowserAsync(url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
    showTitle: true,
  });
}
