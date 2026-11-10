import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Camera, ImagePlus, RefreshCw, Search, Trash2, X } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import {
  useMediaCapabilitiesQuery,
  useMediaListQuery,
  useMediaMutations,
} from '@/hooks/use-admin-queries';
import { classifyApiError, formatByteSize, formatRelativeTimestamp } from '@/services/cms-helpers';
import { MEDIA_CATEGORIES, type MediaAsset, type MediaCategory } from '@/services/contracts';
import {
  pickDeviceImage,
  prepareImageForUpload,
  type PreparedLocalImage,
} from '@/services/media-upload';
import {
  BodyText,
  Chip,
  CmsButton,
  EmptyStateCard,
  IconButton,
  MonoLabel,
  SectionTitle,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import {
  ChipsInputField,
  FormField,
  ScreenScaffold,
  SegmentPicker,
} from '@/components/ui/FormControls';

type CategoryFilter = 'all' | MediaCategory;

export default function MediaLibraryScreen(): React.JSX.Element {
  const { md, shape, space, type } = useCmsTheme();
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [search, setSearch] = useState('');

  const capabilitiesQuery = useMediaCapabilitiesQuery();
  const mediaQuery = useMediaListQuery({
    limit: 60,
    category: categoryFilter === 'all' ? undefined : categoryFilter,
    search: search.trim() || undefined,
  });
  const mutations = useMediaMutations();

  // New upload or Replace upload modal state
  const [pendingUpload, setPendingUpload] = useState<{
    prepared: PreparedLocalImage;
    replaceAsset: MediaAsset | null;
  } | null>(null);
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('project');
  const [uploadTags, setUploadTags] = useState<string[]>([]);

  // Detail modal state
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editCategory, setEditCategory] = useState<MediaCategory>('project');
  const [editTags, setEditTags] = useState<string[]>([]);

  const items = mediaQuery.data?.items ?? [];
  const capabilities = capabilitiesQuery.data;

  const startDevicePick = async (source: 'library' | 'camera', replaceAsset: MediaAsset | null) => {
    try {
      const picked = await pickDeviceImage(source);
      if (!picked) {
        return;
      }
      const prepared = await prepareImageForUpload(picked);
      const fallbackAlt =
        replaceAsset?.alt?.trim() ||
        prepared.filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
        'Studio media asset';
      setUploadAlt(fallbackAlt);
      setUploadCaption(replaceAsset?.caption ?? '');
      setUploadCategory(
        replaceAsset?.category ?? (categoryFilter === 'all' ? 'project' : categoryFilter),
      );
      setUploadTags(replaceAsset?.tags ?? []);
      setPendingUpload({ prepared, replaceAsset });
    } catch (error) {
      Alert.alert(
        'Image Preparation Failed',
        error instanceof Error ? error.message : 'Unable to prepare image.',
      );
    }
  };

  const confirmUpload = async () => {
    if (!pendingUpload) return;
    const cleanAlt =
      uploadAlt.trim() ||
      pendingUpload.replaceAsset?.alt?.trim() ||
      pendingUpload.prepared.filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
      'Studio media asset';
    try {
      const uploaded = await mutations.upload.mutateAsync({
        prepared: pendingUpload.prepared,
        meta: {
          alt: cleanAlt,
          caption: uploadCaption.trim() || null,
          category: uploadCategory,
          tags: uploadTags,
          replaceMediaId: pendingUpload.replaceAsset?.id ?? null,
        },
      });
      setPendingUpload(null);
      if (selected && pendingUpload.replaceAsset?.id === selected.id) {
        setSelected(uploaded);
        setEditAlt(uploaded.alt);
        setEditCaption(uploaded.caption ?? '');
        setEditCategory(uploaded.category);
        setEditTags(uploaded.tags);
      }
    } catch (error) {
      const info = classifyApiError(error);
      Alert.alert(info.title, info.message);
    }
  };

  const openAssetDetail = (asset: MediaAsset) => {
    setSelected(asset);
    setEditAlt(asset.alt);
    setEditCaption(asset.caption ?? '');
    setEditCategory(asset.category);
    setEditTags(asset.tags);
  };

  const saveMetadata = async () => {
    if (!selected) return;
    try {
      const updated = await mutations.updateMetadata.mutateAsync({
        id: selected.id,
        payload: {
          alt: editAlt.trim(),
          caption: editCaption.trim() || null,
          category: editCategory,
          tags: editTags,
        },
      });
      setSelected(updated);
      Alert.alert('Saved', 'Media metadata updated.');
    } catch (error) {
      const info = classifyApiError(error);
      Alert.alert(info.title, info.message);
    }
  };

  return (
    <ScreenScaffold
      title="Media Library"
      subtitle="HOSTED STUDIO ASSETS"
      refreshing={mediaQuery.isRefetching}
      onRefresh={() => void mediaQuery.refetch()}
      rightSlot={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <IconButton
            icon={<Camera size={20} color={md.onSecondaryContainer} />}
            variant="tonal"
            accessibilityLabel="Take photo with camera"
            onPress={() => void startDevicePick('camera', null)}
          />
          <CmsButton
            label="Upload"
            compact
            icon={<ImagePlus size={16} color={md.onPrimary} />}
            onPress={() => void startDevicePick('library', null)}
          />
        </View>
      }
    >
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
          placeholder="Search alt text or filename…"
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

      {/* Horizontal Category Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -space[4] }}
        contentContainerStyle={{ paddingHorizontal: space[4], gap: space[2] }}
      >
        <Chip
          label="All"
          selected={categoryFilter === 'all'}
          onPress={() => setCategoryFilter('all')}
        />
        {MEDIA_CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c.charAt(0).toUpperCase() + c.slice(1)}
            selected={categoryFilter === c}
            onPress={() => setCategoryFilter(c)}
          />
        ))}
      </ScrollView>

      {capabilities ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: space[1],
          }}
        >
          <MonoLabel color={md.primary}>
            {capabilities.provider.toUpperCase()} · Max {formatByteSize(capabilities.maxUploadBytes)}
          </MonoLabel>
          <MonoLabel>{items.length} asset(s)</MonoLabel>
        </View>
      ) : null}

      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow="Media Library"
          title={mediaQuery.isPending ? 'Loading assets…' : 'No media assets found'}
          description="Upload project mockups, posters, or photographs directly from your gallery or camera."
          actionLabel="Upload from Gallery"
          onAction={() => void startDevicePick('library', null)}
        />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => openAssetDetail(item)}
              android_ripple={{ color: md.ripple }}
              style={({ pressed }) => ({
                width: '47.5%',
                borderRadius: shape.lg + 4,
                backgroundColor: md.surfaceContainerLow,
                overflow: 'hidden',
                opacity: pressed ? 0.92 : 1,
              })}
            >
              <View>
                <Image
                  source={{ uri: item.thumbUrl ?? item.displayUrl }}
                  style={{
                    width: '100%',
                    height: 144,
                    backgroundColor: md.surfaceContainerHighest,
                  }}
                  resizeMode="cover"
                />
                {item.usage.length > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: shape.full,
                      backgroundColor: md.primaryContainer,
                    }}
                  >
                    <Text style={{ ...type.labelSm, color: md.onPrimaryContainer }}>
                      {item.usage.length} in use
                    </Text>
                  </View>
                ) : null}
              </View>
              <View style={{ padding: space[3], gap: 2 }}>
                <Text numberOfLines={1} style={{ ...type.titleSm, color: md.onSurface }}>
                  {item.alt}
                </Text>
                <Text style={{ ...type.bodySm, color: md.onSurfaceVariant }}>
                  {item.width}×{item.height} · {item.category}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* Upload / Replace Modal */}
      <Modal
        visible={pendingUpload !== null}
        animationType="slide"
        onRequestClose={() => setPendingUpload(null)}
      >
        <View style={{ flex: 1, backgroundColor: md.surface }}>
          <View
            style={{
              paddingHorizontal: space[4],
              paddingTop: space[6],
              paddingBottom: space[3],
              backgroundColor: md.surfaceContainer,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <SectionTitle>
              {pendingUpload?.replaceAsset ? 'Replace Asset' : 'Upload New Asset'}
            </SectionTitle>
            <IconButton
              icon={<X size={20} color={md.onSurface} />}
              accessibilityLabel="Cancel upload"
              onPress={() => setPendingUpload(null)}
            />
          </View>

          <ScrollView
            contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: space[10] }}
          >
            {pendingUpload ? (
              <>
                <Image
                  source={{ uri: pendingUpload.prepared.uri }}
                  style={{ width: '100%', height: 220, borderRadius: shape.lg }}
                  resizeMode="cover"
                />
                <MonoLabel color={md.primary}>
                  Prepared: {pendingUpload.prepared.width}×{pendingUpload.prepared.height}px
                </MonoLabel>
                {pendingUpload.replaceAsset ? (
                  <BodyText small muted>
                    All {pendingUpload.replaceAsset.usage.length} document reference(s) will be
                    updated automatically to the new image URL.
                  </BodyText>
                ) : null}
              </>
            ) : null}

            <FormField
              label="Accessible Alt Text *"
              value={uploadAlt}
              onChangeText={setUploadAlt}
            />
            <FormField
              label="Caption (Optional)"
              value={uploadCaption}
              onChangeText={setUploadCaption}
            />
            <SegmentPicker<MediaCategory>
              label="Category"
              options={MEDIA_CATEGORIES.map((c) => ({ value: c, label: c }))}
              value={uploadCategory}
              onChange={setUploadCategory}
            />
            <ChipsInputField label="Tags" items={uploadTags} onChange={setUploadTags} />

            <CmsButton
              label={
                pendingUpload?.replaceAsset ? 'Upload & Propagate Replacement' : 'Upload Asset'
              }
              loading={mutations.upload.isPending}
              onPress={() => void confirmUpload()}
            />
          </ScrollView>
        </View>
      </Modal>

      {/* Asset Detail, Replace & Delete Modal */}
      <Modal
        visible={selected !== null}
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={{ flex: 1, backgroundColor: md.surface }}>
          <View
            style={{
              paddingHorizontal: space[4],
              paddingTop: space[6],
              paddingBottom: space[3],
              backgroundColor: md.surfaceContainer,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <SectionTitle>Asset Inspector</SectionTitle>
            <IconButton
              icon={<X size={20} color={md.onSurface} />}
              accessibilityLabel="Close asset inspector"
              onPress={() => setSelected(null)}
            />
          </View>

          {selected ? (
            <ScrollView
              contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: space[10] }}
            >
              <Image
                source={{ uri: selected.displayUrl }}
                style={{
                  width: '100%',
                  height: 240,
                  borderRadius: shape.lg,
                  backgroundColor: md.surfaceContainerHighest,
                }}
                resizeMode="contain"
              />

              <SurfaceCard tone="container" style={{ gap: 4 }}>
                <MonoLabel color={md.primary}>
                  {selected.width}×{selected.height}px · {formatByteSize(selected.sizeBytes)} ·{' '}
                  {selected.mimeType}
                </MonoLabel>
                <BodyText small muted>
                  Uploaded {formatRelativeTimestamp(selected.createdAt)} · Original:{' '}
                  {selected.originalFilename}
                </BodyText>
                <BodyText small muted>
                  Referenced by {selected.usage.length} document(s)
                  {selected.usage.length > 0
                    ? `: ${selected.usage.map((u) => `${u.collection}/${u.documentId}`).join(', ')}`
                    : ''}
                </BodyText>
              </SurfaceCard>

              <CmsButton
                label="Replace Image File (Re-point All References)"
                variant="tonal"
                icon={<RefreshCw size={15} color={md.onSecondaryContainer} />}
                onPress={() => void startDevicePick('library', selected)}
              />

              <FormField label="Alt Text *" value={editAlt} onChangeText={setEditAlt} />
              <FormField label="Caption" value={editCaption} onChangeText={setEditCaption} />
              <SegmentPicker<MediaCategory>
                label="Category"
                options={MEDIA_CATEGORIES.map((c) => ({ value: c, label: c }))}
                value={editCategory}
                onChange={setEditCategory}
              />
              <ChipsInputField label="Tags" items={editTags} onChange={setEditTags} />

              <CmsButton
                label="Save Metadata"
                loading={mutations.updateMetadata.isPending}
                onPress={() => void saveMetadata()}
              />

              <CmsButton
                label="Remove from Studio Library"
                variant="danger"
                icon={<Trash2 size={15} color={md.onError} />}
                onPress={() => {
                  const remoteNote =
                    capabilities && !capabilities.supportsRemoteDelete
                      ? '\n\nNote: ImgBB does not provide a programmatic delete API, so this removes the asset record from the studio library while the remote CDN object may remain cached.'
                      : '';
                  Alert.alert(
                    'Remove Media Asset?',
                    selected.usage.length > 0
                      ? `This asset is currently referenced in ${selected.usage.length} document(s). Remove references or use "Replace Image File" first.${remoteNote}`
                      : `Remove this asset from the studio media library?${remoteNote}`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Remove',
                        style: 'destructive',
                        onPress: () => {
                          void mutations.remove
                            .mutateAsync(selected.id)
                            .then(() => setSelected(null))
                            .catch((err: unknown) => {
                              const info = classifyApiError(err);
                              Alert.alert(info.title, info.message);
                            });
                        },
                      },
                    ],
                  );
                }}
              />
            </ScrollView>
          ) : null}
        </View>
      </Modal>
    </ScreenScaffold>
  );
}
