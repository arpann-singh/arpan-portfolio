import { getStudioBridgeHandler } from '@/lib/studio-bridge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function forwardToBridge(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const strippedPath = url.pathname.replace(/^\/api\/studio-bridge/, '') || '/';
  const targetUrl = new URL(strippedPath + url.search, url.origin);

  const init: RequestInit = {
    method: request.method,
    headers: request.headers,
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const bodyBuffer = await request.arrayBuffer();
    if (bodyBuffer.byteLength > 0) {
      init.body = bodyBuffer;
    }
  }

  const forwardedRequest = new Request(targetUrl.toString(), init);
  const handler = getStudioBridgeHandler();
  return handler(forwardedRequest);
}

export async function GET(request: Request): Promise<Response> {
  return forwardToBridge(request);
}

export async function POST(request: Request): Promise<Response> {
  return forwardToBridge(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return forwardToBridge(request);
}

export async function DELETE(request: Request): Promise<Response> {
  return forwardToBridge(request);
}

export async function OPTIONS(request: Request): Promise<Response> {
  return forwardToBridge(request);
}
