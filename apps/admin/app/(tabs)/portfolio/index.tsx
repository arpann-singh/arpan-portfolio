import React, { useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUpDown, Plus } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionListQuery, useCollectionMutations } from '@/hooks/use-admin-queries';
import { formatRelativeTimestamp } from '@/services/cms-helpers';
import type { ContentCollection, ContentStatus, PublishableDocument } from '@/services/contracts';
import {
  BodyText,
  CmsButton,
  EmptyStateCard,
  MonoLabel,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { FormField, ScreenScaffold, SegmentPicker } from '@/components/ui/FormControls';
import { ReorderModal } from '@/components/ui/ReorderModal';

type PortfolioCollectionTab =
  | 'projects'
  | 'project_categories'
  | 'graphic_design'
  | 'photography'
  | 'photography_collections'
  | 'blog_posts';

const PORTFOLIO_TABS: readonly {
  value: PortfolioCollectionTab;
  label: string;
  routePrefix: string;
}[] = [
  { value: 'projects', label: 'Projects', routePrefix: '/(tabs)/portfolio/projects' },
  { value: 'project_categories', label: 'Categories', routePrefix: '/(tabs)/portfolio/categories' },
  {
    value: 'graphic_design',
    label: 'Graphic Design',
    routePrefix: '/(tabs)/portfolio/graphic-design',
  },
  { value: 'photography', label: 'Photography', routePrefix: '/(tabs)/portfolio/photography' },
  {
    value: 'photography_collections',
    label: 'Photo Series',
    routePrefix: '/(tabs)/portfolio/photo-collections',
  },
  { value: 'blog_posts', label: 'Journal', routePrefix: '/(tabs)/portfolio/journal' },
];

const TAB_GUIDES: Record<
  PortfolioCollectionTab,
  { pageLocation: string; componentRole: string; description: string }
> = {
  projects: {
    pageLocation: 'CONTROLS: /work GRID & / FEATURED SHOWCASE',
    componentRole: 'Interactive Case Studies',
    description:
      'Full multi-section case studies with deliverables, role, tools used, metrics, and media gallery.',
  },
  project_categories: {
    pageLocation: 'CONTROLS: /work CATEGORY FILTER BAR',
    componentRole: 'Category Filter Tabs',
    description:
      'Filter buttons (UI/UX Design, Web Design, Branding, 3D & Experiments) shown on the works page.',
  },
  graphic_design: {
    pageLocation: 'CONTROLS: /work GRAPHIC DESIGN & ARTWORKS GRID',
    componentRole: 'Visual Posters & Artworks',
    description:
      'High-resolution artwork, typography compositions, branding identities, and editorial print designs.',
  },
  photography: {
    pageLocation: 'CONTROLS: /work PHOTOGRAPHY SHOWCASE',
    componentRole: 'Curated Photo Captures',
    description:
      'Individual photography works with preserved aspect ratios, categories, and descriptive captions.',
  },
  photography_collections: {
    pageLocation: 'CONTROLS: /work PHOTO SERIES LOOKBOOKS',
    componentRole: 'Photo Collections',
    description:
      'Themed series and lookbooks (e.g. Urban Geometry, Nocturne, Architectural Lines).',
  },
  blog_posts: {
    pageLocation: 'CONTROLS: /journal ARTICLES & ESSAYS',
    componentRole: 'Editorial Posts',
    description:
      'Longform articles, design perspectives, creative development notes, and studio essays.',
  },
};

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
  const { colors, radius, space } = useCmsTheme();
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
      title="Portfolio Works"
      subtitle="CURATION & CASE STUDIES"
      refreshing={listQuery.isRefetching}
      onRefresh={() => void listQuery.refetch()}
      rightSlot={
        <CmsButton
          label="New"
          compact
          icon={<Plus size={15} color={colors.background} />}
          onPress={() => router.push(`${tabMeta.routePrefix}/new` as never)}
        />
      }
    >
      <SegmentPicker<PortfolioCollectionTab>
        label="Collection"
        options={PORTFOLIO_TABS.map((t) => ({ value: t.value, label: t.label }))}
        value={activeTab}
        onChange={setActiveTab}
      />

      {/* Element Mapping Guide */}
      <SurfaceCard
        style={{
          gap: space[2],
          borderLeftWidth: 3,
          borderLeftColor: colors.accent,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <MonoLabel color={colors.accent}>{TAB_GUIDES[activeTab].pageLocation}</MonoLabel>
          <MonoLabel color={colors.textSecondary}>{TAB_GUIDES[activeTab].componentRole}</MonoLabel>
        </View>
        <BodyText small muted>
          {TAB_GUIDES[activeTab].description}
        </BodyText>
      </SurfaceCard>

      <FormField
        label="Filter by Title"
        value={search}
        onChangeText={setSearch}
        placeholder="Search items…"
        autoCapitalize="none"
      />

      <View
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}
      >
        <View style={{ flex: 1 }}>
          <SegmentPicker<StatusFilter>
            label="Lifecycle State"
            options={[
              { value: 'all', label: 'All' },
              { value: 'published', label: 'Published' },
              { value: 'draft', label: 'Draft' },
              { value: 'archived', label: 'Archived' },
            ]}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </View>
      </View>

      {items.length > 1 && statusFilter === 'all' && !search.trim() ? (
        <CmsButton
          label={`Reorder ${tabMeta.label} (${items.length})`}
          variant="outline"
          compact
          icon={<ArrowUpDown size={15} color={colors.textPrimary} />}
          onPress={() => setReorderOpen(true)}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow={tabMeta.label}
          title={listQuery.isPending ? 'Loading items…' : `No ${tabMeta.label} Found`}
          description="Create a working draft, attach visual assets, preview on your mobile screen, and publish when ready."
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
                style={{ gap: space[2] }}
              >
                <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
                  {display.thumbUrl ? (
                    <Image
                      source={{ uri: display.thumbUrl }}
                      style={{
                        width: 68,
                        height: 68,
                        borderRadius: radius.sm,
                        backgroundColor: colors.surfaceElevated,
                      }}
                      resizeMode="cover"
                    />
                  ) : null}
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
                      <MonoLabel>{formatRelativeTimestamp(doc.updatedAt)}</MonoLabel>
                    </View>
                    <BodyText style={{ fontWeight: '700' }} numberOfLines={1}>
                      {display.title}
                    </BodyText>
                    <BodyText small muted numberOfLines={2}>
                      {display.subtitle}
                    </BodyText>
                  </View>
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
