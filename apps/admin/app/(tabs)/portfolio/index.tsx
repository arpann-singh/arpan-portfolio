import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowUpDown,
  BookOpen,
  Briefcase,
  Camera,
  ChevronRight,
  FolderKanban,
  Layers,
  PenTool,
  Plus,
  Search,
  X,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionListQuery, useCollectionMutations } from '@/hooks/use-admin-queries';
import { formatRelativeTimestamp } from '@/services/cms-helpers';
import type { ContentCollection, ContentStatus, PublishableDocument } from '@/services/contracts';
import {
  Chip,
  CmsButton,
  EmptyStateCard,
  IconTile,
  MonoLabel,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold } from '@/components/ui/FormControls';
import { ReorderModal } from '@/components/ui/ReorderModal';

type PortfolioCollectionTab =
  | 'projects'
  | 'project_categories'
  | 'graphic_design'
  | 'photography'
  | 'photography_collections'
  | 'blog_posts';

type IconComp = React.ComponentType<{ size: number; color: string }>;

const PORTFOLIO_TABS: readonly {
  value: PortfolioCollectionTab;
  label: string;
  routePrefix: string;
  icon: IconComp;
  pageBadge: string;
  summary: string;
}[] = [
  {
    value: 'projects',
    label: 'Projects',
    routePrefix: '/(tabs)/portfolio/projects',
    icon: Briefcase,
    pageBadge: '/work & /',
    summary: 'Multi-section case studies with deliverables, metrics & media gallery.',
  },
  {
    value: 'graphic_design',
    label: 'Design',
    routePrefix: '/(tabs)/portfolio/graphic-design',
    icon: PenTool,
    pageBadge: '/work',
    summary: 'Posters, typography compositions, brand identities & print works.',
  },
  {
    value: 'photography',
    label: 'Photography',
    routePrefix: '/(tabs)/portfolio/photography',
    icon: Camera,
    pageBadge: '/work',
    summary: 'Curated photographic captures with EXIF metadata & captions.',
  },
  {
    value: 'blog_posts',
    label: 'Journal',
    routePrefix: '/(tabs)/portfolio/journal',
    icon: BookOpen,
    pageBadge: '/journal',
    summary: 'Editorial essays, design perspectives & engineering notes.',
  },
  {
    value: 'project_categories',
    label: 'Categories',
    routePrefix: '/(tabs)/portfolio/categories',
    icon: Layers,
    pageBadge: '/work filter bar',
    summary: 'Interactive filter chips displayed above the portfolio works grid.',
  },
  {
    value: 'photography_collections',
    label: 'Photo Series',
    routePrefix: '/(tabs)/portfolio/photo-collections',
    icon: FolderKanban,
    pageBadge: '/work series',
    summary: 'Themed photographic lookbooks and visual collections.',
  },
];

const STATUS_OPTIONS: readonly { value: 'all' | ContentStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

type StatusFilter = 'all' | ContentStatus;

function extractItemDisplay(
  collection: ContentCollection,
  doc: PublishableDocument<unknown>,
): { title: string; subtitle: string; thumbUrl: string | null } {
  const draft = doc.draft as Record<string, unknown>;
  const title =
    (typeof draft.title === 'string' && draft.title.trim()) ||
    (typeof draft.name === 'string' && draft.name.trim()) ||
    '(Untitled Draft)';

  const subtitle =
    (typeof draft.summary === 'string' && draft.summary) ||
    (typeof draft.excerpt === 'string' && draft.excerpt) ||
    (typeof draft.description === 'string' && draft.description) ||
    (typeof draft.caption === 'string' && draft.caption) ||
    (typeof draft.slug === 'string' && draft.slug ? `/${draft.slug}` : collection);

  const imgCandidate = (draft.coverImage ?? draft.image ?? null) as {
    thumbUrl?: string | null;
    url?: string;
  } | null;
  const thumbUrl = imgCandidate?.thumbUrl ?? imgCandidate?.url ?? null;

  return { title, subtitle, thumbUrl };
}

export default function PortfolioHubScreen(): React.JSX.Element {
  const { md, shape, space, type } = useCmsTheme();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<PortfolioCollectionTab>('projects');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [reorderOpen, setReorderOpen] = useState(false);

  const tabMeta = PORTFOLIO_TABS.find((t) => t.value === activeTab) ?? PORTFOLIO_TABS[0]!;

  const listQuery = useCollectionListQuery(activeTab, {
    limit: 60,
    status: statusFilter === 'all' ? undefined : statusFilter,
    search: search.trim() || undefined,
    sort: 'sortOrder',
    direction: 'asc',
  });
  const mutations = useCollectionMutations(activeTab);

  const items = listQuery.data?.items ?? [];

  const reorderableItems = useMemo(
    () =>
      items.map((doc) => {
        const display = extractItemDisplay(activeTab, doc as PublishableDocument<unknown>);
        return {
          id: doc.id,
          title: display.title,
          subtitle: display.subtitle,
        };
      }),
    [activeTab, items],
  );

  return (
    <ScreenScaffold
      title="Works & Posts"
      subtitle="PORTFOLIO CURATION"
      refreshing={listQuery.isRefetching}
      onRefresh={() => void listQuery.refetch()}
      rightSlot={
        <CmsButton
          label="New"
          compact
          icon={<Plus size={16} color={md.onPrimary} />}
          onPress={() => router.push(`${tabMeta.routePrefix}/new` as never)}
        />
      }
    >
      {/* Horizontal Collection Pill Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -space[4] }}
        contentContainerStyle={{ paddingHorizontal: space[4], gap: space[2] }}
      >
        {PORTFOLIO_TABS.map((t) => {
          const selected = t.value === activeTab;
          const TabIcon = t.icon;
          return (
            <Chip
              key={t.value}
              label={t.label}
              selected={selected}
              icon={
                <TabIcon
                  size={15}
                  color={selected ? md.onSecondaryContainer : md.onSurfaceVariant}
                />
              }
              onPress={() => setActiveTab(t.value)}
            />
          );
        })}
      </ScrollView>

      {/* Material 3 Search Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[3],
          paddingHorizontal: space[4],
          minHeight: 52,
          borderRadius: shape.full,
          backgroundColor: md.surfaceContainerHigh,
        }}
      >
        <Search size={18} color={md.onSurfaceVariant} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={`Search ${tabMeta.label.toLowerCase()}…`}
          placeholderTextColor={md.onSurfaceVariant}
          autoCapitalize="none"
          selectionColor={md.primary}
          cursorColor={md.primary}
          style={{
            flex: 1,
            color: md.onSurface,
            ...type.bodyLg,
            paddingVertical: space[2],
          }}
        />
        {search.length > 0 ? (
          <Pressable
            onPress={() => setSearch('')}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            hitSlop={8}
          >
            <X size={18} color={md.onSurfaceVariant} />
          </Pressable>
        ) : null}
      </View>

      {/* Status Filter Row & Reorder Action */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: space[2],
          flexWrap: 'wrap',
        }}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2], flex: 1 }}>
          {STATUS_OPTIONS.map((opt) => (
            <Chip
              key={opt.value}
              label={opt.label}
              selected={statusFilter === opt.value}
              onPress={() => setStatusFilter(opt.value)}
            />
          ))}
        </View>

        {items.length > 1 && statusFilter === 'all' && !search.trim() ? (
          <CmsButton
            label="Reorder"
            variant="tonal"
            compact
            icon={<ArrowUpDown size={15} color={md.onSecondaryContainer} />}
            onPress={() => setReorderOpen(true)}
          />
        ) : null}
      </View>

      {/* Compact Context Strip */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: space[1],
        }}
      >
        <MonoLabel color={md.primary}>Appears on {tabMeta.pageBadge}</MonoLabel>
        <MonoLabel>{items.length} item(s)</MonoLabel>
      </View>

      {/* Collection List */}
      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow={tabMeta.label}
          title={listQuery.isPending ? 'Loading items…' : `No ${tabMeta.label} yet`}
          description={tabMeta.summary}
          actionLabel={`Create ${tabMeta.label}`}
          onAction={() => router.push(`${tabMeta.routePrefix}/new` as never)}
        />
      ) : (
        <View style={{ gap: space[3] }}>
          {items.map((doc) => {
            const display = extractItemDisplay(activeTab, doc as PublishableDocument<unknown>);
            return (
              <SurfaceCard
                key={doc.id}
                onPress={() => router.push(`${tabMeta.routePrefix}/${doc.id}` as never)}
                style={{ padding: space[3] }}
              >
                <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
                  {display.thumbUrl ? (
                    <Image
                      source={{ uri: display.thumbUrl }}
                      style={{
                        width: 68,
                        height: 68,
                        borderRadius: shape.md,
                        backgroundColor: md.surfaceContainerHighest,
                      }}
                      resizeMode="cover"
                    />
                  ) : (
                    <IconTile icon={tabMeta.icon} tone="secondary" size={56} />
                  )}

                  <View style={{ flex: 1, gap: 4 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: space[2],
                      }}
                    >
                      <StatusPill
                        status={doc.status}
                        hasUnpublishedChanges={doc.hasUnpublishedChanges}
                      />
                      <Text style={{ ...type.labelSm, color: md.onSurfaceVariant }}>
                        {formatRelativeTimestamp(doc.updatedAt)}
                      </Text>
                    </View>
                    <Text numberOfLines={1} style={{ ...type.titleMd, color: md.onSurface }}>
                      {display.title}
                    </Text>
                    <Text numberOfLines={2} style={{ ...type.bodyMd, color: md.onSurfaceVariant }}>
                      {display.subtitle}
                    </Text>
                  </View>

                  <ChevronRight size={20} color={md.onSurfaceVariant} />
                </View>
              </SurfaceCard>
            );
          })}
        </View>
      )}

      <ReorderModal
        visible={reorderOpen}
        title={`Order ${tabMeta.label}`}
        items={reorderableItems}
        saving={mutations.reorder.isPending}
        onClose={() => setReorderOpen(false)}
        onSaveOrder={(orderedIds) => {
          void mutations.reorder.mutateAsync({ orderedIds }).then(() => setReorderOpen(false));
        }}
      />
    </ScreenScaffold>
  );
}
