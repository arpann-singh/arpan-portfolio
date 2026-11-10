import { NextRequest, NextResponse } from 'next/server';
import { isAuthenticatedVisualEditRequest, mintSignedBackendToken } from '../auth/route';

const BACKEND_BASE_URL =
  process.env.PORTFOLIO_API_BASE_URL ||
  'http://localhost:5001/portfolio-arpan/us-central1/api';

export async function POST(req: NextRequest) {
  try {
    if (!isAuthenticatedVisualEditRequest(req)) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized. Authenticate with your Studio PIN first.' },
        { status: 401 },
      );
    }

    const contentType = req.headers.get('content-type') || '';
    const forwardForm = new FormData();

    let requestedCategory = 'site';
    let requestedAlt = 'Portfolio visual asset';

    if (contentType.includes('application/json')) {
      const json = await req.json();
      const base64Data = json.base64;
      const fileName = json.name || 'upload.jpg';
      if (typeof json.category === 'string' && json.category.trim()) {
        requestedCategory = json.category.trim();
      }
      if (typeof json.alt === 'string' && json.alt.trim()) {
        requestedAlt = json.alt.trim();
      }

      if (!base64Data || typeof base64Data !== 'string') {
        return NextResponse.json({ ok: false, error: 'Missing base64 image data' }, { status: 400 });
      }

      const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');
      const blob = new Blob([buffer], { type: 'image/jpeg' });
      forwardForm.append('file', blob, fileName);
    } else {
      const formData = await req.formData();
      const file = formData.get('file');
      const catField = formData.get('category');
      const altField = formData.get('alt');
      if (typeof catField === 'string' && catField.trim()) {
        requestedCategory = catField.trim();
      }
      if (typeof altField === 'string' && altField.trim()) {
        requestedAlt = altField.trim();
      }

      if (!file || !(file instanceof Blob)) {
        return NextResponse.json({ ok: false, error: 'No image file uploaded' }, { status: 400 });
      }

      forwardForm.append('file', file, (file as File).name || 'upload.png');
    }

    forwardForm.append(
      'meta',
      JSON.stringify({
        alt: requestedAlt,
        caption: null,
        category: requestedCategory,
        tags: ['portfolio', 'studio'],
        replaceMediaId: null,
      }),
    );

    const backendToken = mintSignedBackendToken();
    const res = await fetch(`${BACKEND_BASE_URL}/admin/media/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${backendToken}`,
      },
      body: forwardForm,
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { ok: false, error: `Media upload failed: ${errText}` },
        { status: res.status },
      );
    }

    const data = await res.json();
    const uploadedUrl = data?.data?.url || data?.url;

    return NextResponse.json({
      ok: true,
      data: data.data || data,
      url: uploadedUrl,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Media upload error' },
      { status: 500 },
    );
  }
}
