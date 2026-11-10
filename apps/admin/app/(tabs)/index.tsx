import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Activity,
  BookOpen,
  Briefcase,
  Camera,
  Database,
  ExternalLink,
  Eye,
  Globe,
  Home,
  Image as ImageIcon,
  Inbox,
  LogOut,
  Mail,
  Palette,
  PenTool,
  Plus,
  User,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminSession } from '@/hooks/use-admin-session';
import { useAdminRuntime } from '@/hooks/use-api-client';
import { useDashboardQuery } from '@/hooks/use-admin-queries';
import { formatRelativeTimestamp } from '@/services/cms-helpers';
import type { ContentCollection, ThemePreference } from '@/services/contracts';
import { openExternalStudioUrl, openSignedDraftPreview } from '@/services/preview';
import {
  Chip,
  CmsButton,
  EmptyStateCard,
  IconButton,
  IconTile,
  ListGroup,
  ListItem,
  SectionHeader,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold, SegmentPicker } from '@/components/ui/FormControls';

type Icon = React.ComponentType<{ size: number; color: string }>;

const STAT_TILES: readonly {
  key: ContentCollection;
  label: string;
  icon: Icon;
  route: string;
}[] = [
  { key: 'projects', label: 'Projects', icon: Briefcase, route: '/(tabs)/portfolio' },
  { key: 'graphic_design', label: 'Design', icon: PenTool, route: '/(tabs)/portfolio' },
  { key: 'photography', label: 'Photos', icon: Camera, route: '/(tabs)/portfolio' },
  { key: 'blog_posts', label: 'Journal', icon: BookOpen, route: '/(tabs)/portfolio' },
];

const QUICK_CREATE: readonly { label: string; icon: Icon; route: string }[] = [
  { label: 'Case study', icon: Briefcase, route: '/(tabs)/portfolio/projects/new' },
  { label: 'Artwork', icon: PenTool, route: '/(tabs)/portfolio/graphic-design/new' },
  { label: 'Photo', icon: Camera, route: '/(tabs)/portfolio/photography/new' },
  { label: 'Article', icon: BookOpen, route: '/(tabs)/portfolio/journal/new' },
];

interface PageMapItem {
  title: string;
  path: string;
  summary: string;
  icon: Icon;
  tone: 'primary' | 'secondary' | 'tertiary' | 'neutral';
  route: string;
  shortcuts: readonly { label: string; route: string }[];
}

const PAGE_MAP: readonly PageMapItem[] = [
  {
    title: 'Homepage',
    path: '/',
    summary: 'Hero headline, polaroid badges, 3D sculpture & skills grid',
    icon: Home,
    tone: 'primary',
    route: '/(tabs)/studio/settings',
    shortcuts: [{ label: 'Skills & levels', route: '/(tabs)/studio/skills' }],
  },
  {
    title: 'About me',
    path: '/about',
    summary: 'Bio, portrait, philosophy quote, career & education',
    icon: User,
    tone: 'secondary',
    route: '/(tabs)/studio/profile',
    shortcuts: [
      { label: 'Career timeline', route: '/(tabs)/studio/experience' },
      { label: 'Education', route: '/(tabs)/studio/education' },
    ],
  },
  {
    title: 'Works',
    path: '/work',
    summary: 'Case studies, graphic design, photography & categories',
    icon: Briefcase,
    tone: 'tertiary',
    route: '/(tabs)/portfolio',
    shortcuts: [],
  },
  {
    title: 'Journal',
    path: '/journal',
    summary: 'Editorial essays, case-study write-ups & notes',
    icon: Globe,
    tone: 'neutral',
    route: '/(tabs)/portfolio',
    shortcuts: [],
  },
  {
    title: 'Theme & navigation',
    path: 'global',
    summary: 'Colour palettes, navbar links, logo & primary CTA',
    icon: Palette,
    tone: 'primary',
    route: '/(tabs)/studio/design-tokens',
    shortcuts: [{ label: 'Navbar & CTA', route: '/(tabs)/studio/navigation' }],
  },
  {
    title: 'Contact & footer',
    path: '/contact',
    summary: 'Contact form copy, email, studio base & colophon',
    icon: Mail,
    tone: 'secondary',
    route: '/(tabs)/studio/contact',
    shortcuts: [{ label: 'Open inbox', route: '/(tabs)/inbox' }],
  },
];

function greetingForHour(hour: number): string {
  if (hour < 5) return 'Working late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardScreen(): React.JSX.Element {
  const { md, shape, type, preference, setPreference, space } = useCmsTheme();
  const session = useAdminSession();
  const { api, env, connectionStatus, lastLatencyMs } = useAdminRuntime();
  const router = useRouter();
  const dashboardQuery = useDashboardQuery();

  const summary = dashboardQuery.data;
  const admin = session.status === 'authorized' ? session.admin : null;
  const isDemo = env.EXPO_PUBLIC_DEV_DEMO_MODE === 'true';
  const isFirestoreConnected = connectionStatus === 'connected';
  const displayName = admin?.displayName ?? admin?.email?.split('@')[0] ?? 'Studio';
  const firstName = displayName.split(' ')[0] ?? displayName;
  const initial = (firstName.charAt(0) || 'S').toUpperCase();

  const totals = STAT_TILES.reduce(
    (acc, { key }) => {
      const c = summary?.content[key];
      return { published: acc.published + (c?.published ?? 0), draft: acc.draft + (c?.draft ?? 0) };
    },
    { published: 0, draft: 0 },
  );

  const go = (route: string) => router.push(route as never);

  return (
    <ScreenScaffold
      title={`${greetingForHour(new Date().getHours())}, ${firstName}`}
      subtitle="Creative Studio CMS"
      refreshing={dashboardQuery.isRefetching}
      onRefresh={() => void dashboardQuery.refetch()}
      rightSlot={
        <View
          accessibilityLabel={`Signed in as ${displayName}`}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: md.tertiaryContainer,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...type.titleSm, color: md.onTertiaryContainer }}>{initial}</Text>
        </View>
      }
    >
      {/* Hero status card */}
      <SurfaceCard tone="primary" style={{ gap: space[4], padding: space[5] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: shape.full,
              backgroundColor: md.surface,
            }}
          >
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: isFirestoreConnected ? md.success : md.warning,
              }}
            />
            <Text style={{ ...type.labelMd, color: md.onSurface }}>
              {isFirestoreConnected
                ? `Firestore Live${lastLatencyMs ? ` · ${lastLatencyMs}ms` : ''}`
                : connectionStatus === 'checking'
                  ? 'Connecting to Firestore…'
                  : 'Offline fallback'}
            </Text>
          </View>
          {admin ? <StatusPill status={admin.role} /> : null}
        </View>
        <View style={{ gap: 4 }}>
          <Text style={{ ...type.headlineSm, color: md.onPrimaryContainer }}>
            {summary ? `${totals.published} works published` : 'Loading your studio…'}
          </Text>
          <Text style={{ ...type.bodyMd, color: md.onPrimaryContainer, opacity: 0.8 }}>
            {summary
              ? `${totals.draft} drafts in progress · ${summary.contactMessages.unread} unread messages`
              : 'Pull down to refresh at any time.'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <CmsButton
            label="View site"
            compact
            icon={<ExternalLink size={16} color={md.onPrimary} />}
            onPress={() => void openExternalStudioUrl(env.EXPO_PUBLIC_WEBSITE_URL)}
            style={{ flex: 1 }}
          />
          <CmsButton
            label="Draft preview"
            compact
            variant="tonal"
            icon={<Eye size={16} color={md.onSecondaryContainer} />}
            onPress={() => void openSignedDraftPreview(api, '/')}
            style={{ flex: 1 }}
          />
        </View>
      </SurfaceCard>

      {/* Live Firebase & Firestore Diagnostics + Quick Theme Card */}
      <ListGroup>
        <ListItem
          overline={
            isFirestoreConnected
              ? 'FIREBASE & FIRESTORE · CONNECTED'
              : 'FIREBASE & FIRESTORE · DIAGNOSTICS'
          }
          title="Firebase & Cloud Firestore Diagnostics"
          subtitle={
            isFirestoreConnected
              ? `Live connection verified to portfolio-arpan (${lastLatencyMs ?? 1} ms). Tap to inspect probes.`
              : 'Tap to verify Firebase Auth, Cloud Firestore REST, and USB/LAN bridge.'
          }
          icon={Database}
          iconTone={isFirestoreConnected ? 'primary' : 'tertiary'}
          onPress={() => go('/(tabs)/studio/diagnostics')}
        />
      </ListGroup>

      {/* Stats carousel */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -space[4] }}
        contentContainerStyle={{ paddingHorizontal: space[4], gap: space[3] }}
      >
        {STAT_TILES.map(({ key, label, icon, route }) => {
          const counts = summary?.content[key];
          return (
            <SurfaceCard key={key} onPress={() => go(route)} style={{ width: 132, gap: space[3] }}>
              <IconTile icon={icon} tone="neutral" size={36} />
              <View>
                <Text style={{ ...type.headlineMd, color: md.onSurface }}>
                  {counts ? counts.published : '–'}
                </Text>
                <Text style={{ ...type.labelLg, color: md.onSurface }}>{label}</Text>
                <Text style={{ ...type.bodySm, color: md.onSurfaceVariant }}>
                  {counts ? `${counts.draft} drafts` : ' '}
                </Text>
              </View>
            </SurfaceCard>
          );
        })}
        <SurfaceCard onPress={() => go('/(tabs)/media')} style={{ width: 132, gap: space[3] }}>
          <IconTile icon={ImageIcon} tone="neutral" size={36} />
          <View>
            <Text style={{ ...type.headlineMd, color: md.onSurface }}>
              {summary ? summary.mediaAssets : '–'}
            </Text>
            <Text style={{ ...type.labelLg, color: md.onSurface }}>Media</Text>
            <Text style={{ ...type.bodySm, color: md.onSurfaceVariant }}>Hosted assets</Text>
          </View>
        </SurfaceCard>
        <SurfaceCard
          tone="tertiary"
          onPress={() => go('/(tabs)/inbox')}
          style={{ width: 132, gap: space[3] }}
        >
          <IconTile icon={Inbox} tone="tertiary" size={36} />
          <View>
            <Text style={{ ...type.headlineMd, color: md.onTertiaryContainer }}>
              {summary ? summary.contactMessages.unread : '–'}
            </Text>
            <Text style={{ ...type.labelLg, color: md.onTertiaryContainer }}>Unread</Text>
            <Text style={{ ...type.bodySm, color: md.onTertiaryContainer, opacity: 0.8 }}>
              {summary ? `${summary.contactMessages.total} total` : ' '}
            </Text>
          </View>
        </SurfaceCard>
      </ScrollView>

      {/* Quick create */}
      <View style={{ gap: space[3] }}>
        <SectionHeader title="Create" overline="Quick actions" />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {QUICK_CREATE.map(({ label, icon: QIcon, route }) => (
            <View key={label} style={{ alignItems: 'center', gap: space[2], flex: 1 }}>
              <IconButton
                icon={
                  <View>
                    <QIcon size={24} color={md.onSecondaryContainer} />
                    <View
                      style={{
                        position: 'absolute',
                        right: -8,
                        bottom: -6,
                        width: 16,
                        height: 16,
                        borderRadius: 8,
                        backgroundColor: md.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Plus size={11} color={md.onPrimary} strokeWidth={3} />
                    </View>
                  </View>
                }
                onPress={() => go(route)}
                accessibilityLabel={`New ${label}`}
                variant="tonal"
                size={60}
                style={{ borderRadius: shape.lg + 4 }}
              />
              <Text style={{ ...type.labelMd, color: md.onSurfaceVariant }}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Website page map */}
      <View style={{ gap: space[3] }}>
        <SectionHeader title="Edit by page" overline="Website map" />
        <ListGroup>
          {PAGE_MAP.map((item) => (
            <ListItem
              key={item.title}
              title={item.title}
              overline={item.path}
              subtitle={item.summary}
              icon={item.icon}
              iconTone={item.tone}
              onPress={() => go(item.route)}
            />
          ))}
        </ListGroup>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -space[4] }}
          contentContainerStyle={{ paddingHorizontal: space[4], gap: space[2] }}
        >
          {PAGE_MAP.flatMap((p) => p.shortcuts).map((s) => (
            <Chip key={s.label} label={s.label} onPress={() => go(s.route)} />
          ))}
        </ScrollView>
      </View>

      {/* Activity */}
      <View style={{ gap: space[3] }}>
        <SectionHeader title="Recent activity" overline="Audit trail" />
        {summary && summary.recentActivity.length > 0 ? (
          <ListGroup>
            {summary.recentActivity.slice(0, 5).map((entry) => (
              <ListItem
                key={entry.id}
                title={entry.summary}
                subtitle={`${entry.action} · ${formatRelativeTimestamp(entry.createdAt)} · ${entry.actorEmail}`}
                icon={Activity}
                iconTone="neutral"
              />
            ))}
          </ListGroup>
        ) : (
          <EmptyStateCard
            title="No activity yet"
            description="Draft saves, publishes, uploads and reorders will show up here."
          />
        )}
      </View>

      {/* Appearance & account */}
      <View style={{ gap: space[3] }}>
        <SectionHeader title="Appearance & account" overline="Settings" />
        <SurfaceCard style={{ gap: space[4] }}>
          <SegmentPicker<ThemePreference>
            label="App theme"
            options={[
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
              { value: 'system', label: 'System' },
            ]}
            value={preference}
            onChange={setPreference}
          />
        </SurfaceCard>
        <ListGroup>
          <ListItem
            title={isDemo ? 'Demo mode active' : 'Sign out'}
            subtitle={admin?.email ?? 'End this device session'}
            icon={LogOut}
            iconTone="tertiary"
            showChevron={false}
            onPress={() => {
              if ('signOut' in session && session.signOut) {
                session.signOut();
              }
            }}
          />
        </ListGroup>
      </View>
    </ScreenScaffold>
  );
}
