import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextResponse } from 'next/server';

const FALLBACK_STUDIO_ADMIN_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
    <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
    <title>Creative Studio CMS</title>
    <style id="expo-reset">
      html,
      body {
        height: 100%;
      }
      body {
        overflow: hidden;
      }
      #root {
        display: flex;
        height: 100%;
        flex: 1;
      }
    </style>
  </head>
  <body>
    <noscript> You need to enable JavaScript to run this app. </noscript>
    <div id="root"></div>
    <script src="/studio-admin/_expo/static/js/web/__expo-metro-runtime-97703ae02682710149335928b974f18d.js" defer></script>
    <script src="/studio-admin/_expo/static/js/web/__common-fd6146117d3c677bd32433c40d2b2fed.js" defer></script>
    <script src="/studio-admin/_expo/static/js/web/entry-654e1fa5a93024da2fa8120e183516ee.js" defer></script>
  </body>
</html>`;

function loadStudioAdminHtml(): string {
  try {
    const filePath = join(process.cwd(), 'public', 'studio-admin', 'index.html');
    return readFileSync(filePath, 'utf8');
  } catch {
    return FALLBACK_STUDIO_ADMIN_HTML;
  }
}

export async function GET() {
  const html = loadStudioAdminHtml();
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}
