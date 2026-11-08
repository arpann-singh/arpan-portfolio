import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Briefcase,
  Compass,
  ExternalLink,
  Eye,
  Globe,
  Home,
  LogOut,
  Mail,
  Palette,
  Plus,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminSession } from '@/hooks/use-admin-session';
import { useAdminRuntime } from '@/hooks/use-api-client';
import { useDashboardQuery } from '@/hooks/use-admin-queries';
import { formatRelativeTimestamp } from '@/services/cms-helpers';
import type { ContentCollection, ThemePreference } from '@/services/contracts';
import { openExternalStudioUrl, openSignedDraftPreview } from '@/services/preview';
import {
  BodyText,
  CmsButton,
  DisplayHeading,
  EmptyStateCard,
  MonoLabel,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold, SegmentPicker } from '@/components/ui/FormControls';

const SUMMARY_COLLECTIONS: readonly { key: ContentCollection; label: string; page: string }[] = [
  { key: 'projects', label: 'Projects', page: 'Appears on /work & /' },
  { key: 'graphic_design', label: 'Graphic Design', page: 'Appears on /work' },
  { key: 'photography', label: 'Photography', page: 'Appears on /work' },
  { key: 'blog_posts', label: 'Journal Posts', page: 'Appears on /journal' },
];

interface PageMapItem {
  pageTitle: string;
  scopeBadge: string;
  summary: string;
  icon: React.ComponentType<{ size: number; color: string }>;
  quickActions: readonly { label: string; route: string; isPrimary?: boolean }[];
}

const PAGE_MAP_ITEMS: readonly PageMapItem[] = [
  {
    pageTitle: 'Homepage (/)',
    scopeBadge: 'HERO, 3D SCULPTURE & GRID',
    summary:
      'Headline text, 3D interactive sculpture, continuous animated grid, and skills/tools pills with 1–5 level dots.',
    icon: Home,
    quickActions: [
      { label: 'Edit Hero & Grid', route: '/(tabs)/studio/settings', isPrimary: true },
      { label: 'Edit Skills & Dots', route: '/(tabs)/studio/skills' },
    ],
  },
  {
    pageTitle: 'About Me (/about)',
    scopeBadge: 'BIO, TIMELINE & DEGREES',
    summary:
      'Personal bio paragraph, studio portrait photo, philosophy quote, career work history timeline, and university education.',
    icon: User,
    quickActions: [
      { label: 'Edit Bio & Portrait', route: '/(tabs)/studio/profile', isPrimary: true },
      { label: 'Edit Career Timeline', route: '/(tabs)/studio/experience' },
      { label: 'Edit Education', route: '/(tabs)/studio/education' },
    ],
  },
  {
    pageTitle: 'Works & Portfolio (/work)',
    scopeBadge: 'PROJECTS, ARTWORKS & PHOTOS',
    summary:
      'Curated case studies, category filter bar, graphic design posters, typography layouts, and photography showcase.',
    icon: Briefcase,
    quickActions: [
      { label: 'Manage All Works', route: '/(tabs)/portfolio', isPrimary: true },
      { label: '+ New Project', route: '/(tabs)/portfolio/projects/new' },
      { label: '+ New Artwork', route: '/(tabs)/portfolio/graphic-design/new' },
    ],
  },
  {
    pageTitle: 'Journal & Articles (/journal)',
    scopeBadge: 'EDITORIAL ESSAYS & NOTES',
    summary:
      'Published design articles, case study write-ups, and creative engineering thoughts on your journal page.',
    icon: Globe,
    quickActions: [
      { label: 'Manage Articles', route: '/(tabs)/portfolio' },
      { label: '+ New Article', route: '/(tabs)/portfolio/journal/new', isPrimary: true },
    ],
  },
  {
    pageTitle: 'Global Theme & Header Menu',
    scopeBadge: 'NAVBAR, LOGO & THEME COLORS',
    summary:
      'Top navbar brand logo, menu routes (Work, About, Journal, Contact), primary CTA button, and Light/Dark theme color palettes.',
    icon: Palette,
    quickActions: [
      { label: 'Edit Theme Colors', route: '/(tabs)/studio/design-tokens', isPrimary: true },
      { label: 'Edit Navbar & CTA', route: '/(tabs)/studio/navigation' },
    ],
  },
  {
    pageTitle: 'Contact Messages (/contact)',
    scopeBadge: 'INQUIRIES & CLIENT FORM',
    summary:
      'Inbound messages sent via the public website contact form with rate-limit and spam honeypot filtering.',
    icon: Mail,
    quickActions: [{ label: 'Open Contact Inbox', route: '/(tabs)/inbox', isPrimary: true }],
  },
] as const;

export default function DashboardScreen(): React.JSX.Element {
  const { colors, preference, setPreference, space } = useCmsTheme();
  const session = useAdminSession();
  const { api, env } = useAdminRuntime();
  const router = useRouter();
  const dashboardQuery = useDashboardQuery();

  const summary = dashboardQuery.data;
  const admin = session.status === 'authorized' ? session.admin : null;
  const isDemo = env.EXPO_PUBLIC_DEV_DEMO_MODE === 'true';

  return (
    <ScreenScaffold
      title="Studio Dashboard"
      subtitle="VISUAL PAGE NAVIGATOR & CMS HUB"
      refreshing={dashboardQuery.isRefetching}
      onRefresh={() => void dashboardQuery.refetch()}
      rightSlot={admin ? <StatusPill status={admin.role} /> : undefined}
    >
      {/* Studio Welcome & Quick Launch */}
      <SurfaceCard style={{ gap: space[3] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <MonoLabel color={colors.accent}>
            {admin?.displayName ?? admin?.email ?? 'Administrator'}
          </MonoLabel>
          {isDemo ? <StatusPill status="draft" /> : null}
        </View>

        <DisplayHeading style={{ fontSize: 28, lineHeight: 34 }}>
          Digital Creative Studio
        </DisplayHeading>

        <BodyText small muted>
          Every element on your public website is editable directly from this admin panel. Use the
          Visual Element Map below to jump straight to any section.
        </BodyText>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          <CmsButton
            label="Preview Live Site"
            compact
            variant="outline"
            icon={<ExternalLink size={15} color={colors.textPrimary} />}
            onPress={() => void openExternalStudioUrl(env.EXPO_PUBLIC_WEBSITE_URL)}
          />
          <CmsButton
            label="Draft Home Preview"
            compact
            variant="outline"
            icon={<Eye size={15} color={colors.textPrimary} />}
            onPress={() => void openSignedDraftPreview(api, '/')}
          />
        </View>
      </SurfaceCard>

      {/* Visual Element & Page Navigator */}
      <View style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
            <Sparkles size={16} color={colors.accent} />
            <MonoLabel color={colors.accent}>EDIT BY WEBSITE PAGE</MonoLabel>
          </View>
          <SectionTitle>Visual Element Navigator</SectionTitle>
          <BodyText small muted>
            Click any section below to directly edit its text, imagery, or theme settings:
          </BodyText>
        </View>

        {PAGE_MAP_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <SurfaceCard key={item.pageTitle} style={{ gap: space[3] }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space[3] }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: colors.surfaceElevated,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Icon size={20} color={colors.accent} />
                </View>

                <View style={{ flex: 1, gap: 2 }}>
                  <MonoLabel color={colors.accentSecondary}>{item.scopeBadge}</MonoLabel>
                  <SectionTitle style={{ fontSize: 18 }}>{item.pageTitle}</SectionTitle>
                  <BodyText small muted>
                    {item.summary}
                  </BodyText>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
                {item.quickActions.map((action) => (
                  <CmsButton
                    key={action.label}
                    label={action.label}
                    compact
                    variant={action.isPrimary ? 'solid' : 'outline'}
                    onPress={() => router.push(action.route as any)}
                  />
                ))}
              </View>
            </SurfaceCard>
          );
        })}
      </View>

      {/* Quick Create Shortcuts */}
      <SurfaceCard style={{ gap: space[3] }}>
        <MonoLabel>QUICK CREATE NEW CONTENT</MonoLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          <CmsButton
            label="+ Case Study"
            compact
            icon={<Plus size={15} color={colors.background} />}
            onPress={() => router.push('/(tabs)/portfolio/projects/new')}
          />
          <CmsButton
            label="+ Artwork"
            compact
            variant="outline"
            icon={<Plus size={15} color={colors.textPrimary} />}
            onPress={() => router.push('/(tabs)/portfolio/graphic-design/new')}
          />
          <CmsButton
            label="+ Photograph"
            compact
            variant="outline"
            icon={<Plus size={15} color={colors.textPrimary} />}
            onPress={() => router.push('/(tabs)/portfolio/photography/new')}
          />
          <CmsButton
            label="+ Journal Post"
            compact
            variant="outline"
            icon={<Plus size={15} color={colors.textPrimary} />}
            onPress={() => router.push('/(tabs)/portfolio/journal/new')}
          />
        </View>
      </SurfaceCard>

      {/* Content Counts */}
      <View style={{ gap: space[2] }}>
        <MonoLabel>EXACT STUDIO COUNTS</MonoLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
          {SUMMARY_COLLECTIONS.map(({ key, label, page }) => {
            const counts = summary?.content[key];
            return (
              <SurfaceCard key={key} style={{ width: '47%', gap: 4 }}>
                <MonoLabel>{label}</MonoLabel>
                <SectionTitle style={{ fontSize: 24 }}>
                  {counts ? counts.published : '—'}
                </SectionTitle>
                <BodyText small muted>
                  {counts ? `${counts.draft} draft • ${counts.archived} arch.` : 'Loading…'}
                </BodyText>
                <MonoLabel style={{ fontSize: 9 }}>{page}</MonoLabel>
              </SurfaceCard>
            );
          })}

          <SurfaceCard
            style={{ width: '47%', gap: 4 }}
            onPress={() => router.push('/(tabs)/media')}
          >
            <MonoLabel>Media Library</MonoLabel>
            <SectionTitle style={{ fontSize: 24 }}>
              {summary ? summary.mediaAssets : '—'}
            </SectionTitle>
            <BodyText small muted>
              Hosted assets
            </BodyText>
            <MonoLabel style={{ fontSize: 9 }}>ImgBB Storage</MonoLabel>
          </SurfaceCard>

          <SurfaceCard
            style={{ width: '47%', gap: 4 }}
            onPress={() => router.push('/(tabs)/inbox')}
          >
            <MonoLabel color={colors.accentSecondary}>Inquiries</MonoLabel>
            <SectionTitle style={{ fontSize: 24 }}>
              {summary ? summary.contactMessages.unread : '—'}
            </SectionTitle>
            <BodyText small muted>
              {summary ? `${summary.contactMessages.total} total messages` : 'Loading…'}
            </BodyText>
            <MonoLabel style={{ fontSize: 9 }}>Appears on /contact</MonoLabel>
          </SurfaceCard>
        </View>
      </View>

      {/* Audit Activity */}
      <View style={{ gap: space[2] }}>
        <MonoLabel>RECENT AUDIT TRAIL</MonoLabel>
        {summary && summary.recentActivity.length > 0 ? (
          summary.recentActivity.slice(0, 6).map((entry) => (
            <SurfaceCard key={entry.id} style={{ gap: 4, paddingVertical: space[3] }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <MonoLabel color={colors.accent}>{entry.action}</MonoLabel>
                <MonoLabel>{formatRelativeTimestamp(entry.createdAt)}</MonoLabel>
              </View>
              <BodyText small>{entry.summary}</BodyText>
              <BodyText small muted>
                {entry.target.collection}/{entry.target.documentId} • {entry.actorEmail}
              </BodyText>
            </SurfaceCard>
          ))
        ) : (
          <EmptyStateCard
            eyebrow="Activity Log"
            title="No Recorded Mutations Yet"
            description="Every draft save, publish, media upload, and reorder is recorded in append-only activity_logs."
          />
        )}
      </View>

      {/* App Appearance & Sign Out */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SegmentPicker<ThemePreference>
          label="CMS App Theme Appearance"
          options={[
            { value: 'dark', label: 'Studio Dark' },
            { value: 'light', label: 'Studio Light' },
            { value: 'system', label: 'System Default' },
          ]}
          value={preference}
          onChange={setPreference}
        />

        <CmsButton
          label={isDemo ? 'Demo Mode Active (Auth Bypassed)' : 'Sign Out of Device'}
          variant="outline"
          icon={<LogOut size={16} color={colors.textPrimary} />}
          onPress={() => {
            if ('signOut' in session && session.signOut) {
              session.signOut();
            }
          }}
        />
      </SurfaceCard>
    </ScreenScaffold>
  );
}
