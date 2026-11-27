import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { fetchVisitorProfileSession } from '@/lib/user-profile';
import { ProfileView } from '@/features/profile/profile-view';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Profile & Connected Accounts',
  description:
    'Connect your Spotify or YouTube account to view your personal music profile, top tracks, liked library, and stream full songs.',
};

function resolveNotice(params: Record<string, string | string[] | undefined>) {
  const spotifyStatus = typeof params.spotify_player === 'string' ? params.spotify_player : '';
  const ytStatus = typeof params.youtube === 'string' ? params.youtube : '';

  if (spotifyStatus === 'connected') {
    return { tone: 'success' as const, message: 'Spotify account connected!' };
  }
  if (spotifyStatus === 'denied') {
    return { tone: 'info' as const, message: 'Spotify login was cancelled.' };
  }
  if (spotifyStatus === 'expired' || spotifyStatus === 'error') {
    return {
      tone: 'warn' as const,
      message: 'Spotify login session expired or failed. Click Continue with Spotify to try again.',
    };
  }
  if (ytStatus === 'connected') {
    return { tone: 'success' as const, message: 'YouTube account connected!' };
  }
  if (ytStatus === 'not_configured') {
    return {
      tone: 'warn' as const,
      message:
        'YouTube OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (with redirect URI /api/youtube/callback) to enable Google/YouTube login.',
    };
  }
  if (ytStatus === 'denied') {
    return { tone: 'info' as const, message: 'YouTube login was cancelled.' };
  }
  if (ytStatus === 'error' || ytStatus === 'invalid_state') {
    return {
      tone: 'warn' as const,
      message: 'Could not complete YouTube login. Please try again.',
    };
  }
  return null;
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [cookieStore, resolvedSearchParams] = await Promise.all([cookies(), searchParams]);
  const session = await fetchVisitorProfileSession(cookieStore);
  const notice = resolveNotice(resolvedSearchParams);

  return <ProfileView session={session} notice={notice} />;
}
