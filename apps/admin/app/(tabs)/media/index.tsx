import React, { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { Camera, ImagePlus, RefreshCw, Trash2 } from 'lucide-react-native';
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
  CmsButton,
  EmptyStateCard,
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
  const { colors, chrome, radius, space } = useCmsTheme();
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
      setUploadAlt(replaceAsset?.alt ?? '');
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
    if (!uploadAlt.trim()) {
      Alert.alert('Alt Text Required', 'Provide accessible alt text before uploading.');
      return;
    }
    try {
      const uploaded = await mutations.upload.mutateAsync({
        prepared: pendingUpload.prepared,
        meta: {
          alt: uploadAlt.trim(),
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
      subtitle="IMGBB STUDIO STORAGE"
      refreshing={mediaQuery.isRefetching}
      onRefresh={() => void mediaQuery.refetch()}
      rightSlot={
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <CmsButton
            label="Upload"
            compact
            icon={<ImagePlus size={15} color={colors.background} />}
            onPress={() => void startDevicePick('library', null)}
          />
          <CmsButton
            label=""
            compact
            variant="outline"
            icon={<Camera size={16} color={colors.textPrimary} />}
            onPress={() => void startDevicePick('camera', null)}
          />
        </View>
      }
    >
      {capabilities ? (
        <MonoLabel>
          Provider: {capabilities.provider.toUpperCase()} • Max{' '}
          {formatByteSize(capabilities.maxUploadBytes)} • Remote delete:{' '}
          {capabilities.supportsRemoteDelete ? 'Supported' : 'Library-only'}
        </MonoLabel>
      ) : null}

      <FormField
        label="Search Alt Text or Filename"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        placeholder="Search studio assets…"
      />

      <SegmentPicker<CategoryFilter>
        label="Asset Category"
        options={[
          { value: 'all', label: 'All' },
          ...MEDIA_CATEGORIES.map((c) => ({ value: c, label: c })),
        ]}
        value={categoryFilter}
        onChange={setCategoryFilter}
      />

      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow="Media Library"
          title={mediaQuery.isPending ? 'Loading assets…' : 'No Media Assets Found'}
          description="Upload project mockups, posters, or photographs directly from your Android gallery or camera."
          actionLabel="Upload from Gallery"
          onAction={() => void startDevicePick('library', null)}
        />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => openAssetDetail(item)}
              style={{
                width: '47%',
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
                overflow: 'hidden',
              }}
            >
              <Image
                source={{ uri: item.thumbUrl ?? item.displayUrl }}
                style={{
                  width: '100%',
                  height: 132,
                  backgroundColor: colors.surfaceElevated,
                }}
                resizeMode="cover"
              />
              <View style={{ padding: space[2], gap: 2 }}>
                <BodyText small numberOfLines={1} style={{ fontWeight: '600' }}>
                  {item.alt}
                </BodyText>
                <MonoLabel>
                  {item.width}×{item.height} • {item.usage.length} ref(s)
                </MonoLabel>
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
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <View
            style={{
              paddingHorizontal: space[4],
              paddingTop: space[6],
              paddingBottom: space[3],
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <SectionTitle>
              {pendingUpload?.replaceAsset ? 'Replace Studio Asset' : 'Upload New Asset'}
            </SectionTitle>
            <CmsButton
              label="Cancel"
              compact
              variant="outline"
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
                  style={{ width: '100%', height: 220, borderRadius: radius.sm }}
                  resizeMode="cover"
                />
                <MonoLabel>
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
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <View
            style={{
              paddingHorizontal: space[4],
              paddingTop: space[6],
              paddingBottom: space[3],
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <SectionTitle>Asset Inspector</SectionTitle>
            <CmsButton label="Done" compact variant="outline" onPress={() => setSelected(null)} />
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
                  borderRadius: radius.sm,
                  backgroundColor: colors.surfaceElevated,
                }}
                resizeMode="contain"
              />

              <SurfaceCard elevated style={{ gap: 4 }}>
                <MonoLabel color={colors.accent}>
                  {selected.width}×{selected.height}px • {formatByteSize(selected.sizeBytes)} •{' '}
                  {selected.mimeType}
                </MonoLabel>
                <BodyText small muted>
                  Uploaded {formatRelativeTimestamp(selected.createdAt)} • Original:{' '}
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
                variant="outline"
                icon={<RefreshCw size={15} color={colors.textPrimary} />}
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
                icon={<Trash2 size={15} color={colors.background} />}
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
