import { NextResponse } from 'next/server';

/**
 * Logs out the visitor's YouTube/Google session cookies.
 */
export async function DELETE() {
  const response = NextResponse.json(
    { disconnected: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
  response.cookies.delete('youtube_access');
  response.cookies.delete('youtube_refresh');
  return response;
}
