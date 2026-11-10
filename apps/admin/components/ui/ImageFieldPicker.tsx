import React, { useState } from 'react';
import { Alert, FlatList, Image, Modal, Pressable, View } from 'react-native';
import { Camera, FolderOpen, ImagePlus, Trash2 } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useMediaListQuery, useMediaMutations } from '@/hooks/use-admin-queries';
import { classifyApiError } from '@/services/cms-helpers';
import type { ImageRef, MediaCategory } from '@/services/contracts';
import {
  mediaAssetToImageRef,
  pickDeviceImage,
  prepareImageForUpload,
  type PreparedLocalImage,
} from '@/services/media-upload';
import { BodyText, CmsButton, MonoLabel, SectionTitle, SurfaceCard } from './CmsPrimitives';
import { FormField } from './FormControls';

export function ImageFieldPicker({
  label,
  value,
  onChange,
  category = 'project',
  allowClear = true,
}: {
  label: string;
  value: ImageRef | null;
  onChange: (next: ImageRef | null) => void;
  category?: MediaCategory | undefined;
  allowClear?: boolean | undefined;
}): React.JSX.Element {
  const { colors, chrome, radius, space } = useCmsTheme();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [pendingLocal, setPendingLocal] = useState<PreparedLocalImage | null>(null);
  const [altDraft, setAltDraft] = useState('');
  const [captionDraft, setCaptionDraft] = useState('');
  const mediaQuery = useMediaListQuery(libraryOpen ? { limit: 48 } : {});
  const mediaMutations = useMediaMutations();

  const handlePickDevice = async (source: 'library' | 'camera') => {
    try {
      const picked = await pickDeviceImage(source);
      if (!picked) {
        return;
      }
      const prepared = await prepareImageForUpload(picked);
      const fallbackAlt =
        value?.alt?.trim() ||
        label.replace(/\s*\*.*/, '').replace(/\s*\(Optional\)/i, '').trim() ||
        'Studio visual asset';
      setAltDraft(fallbackAlt);
      setCaptionDraft('');
      setPendingLocal(prepared);
    } catch (error) {
      Alert.alert(
        'Image Selection Failed',
        error instanceof Error ? error.message : 'Unable to prepare image.',
      );
    }
  };

  const handleConfirmUpload = async () => {
    if (!pendingLocal) {
      return;
    }
    const cleanAlt =
      altDraft.trim() ||
      value?.alt?.trim() ||
      label.replace(/\s*\*.*/, '').replace(/\s*\(Optional\)/i, '').trim() ||
      'Studio visual asset';

    try {
      const asset = await mediaMutations.upload.mutateAsync({
        prepared: pendingLocal,
        meta: {
          alt: cleanAlt,
          caption: captionDraft.trim() || null,
          category,
          tags: [],
          replaceMediaId: value?.mediaId ?? null,
        },
      });
      onChange(mediaAssetToImageRef(asset));
      setPendingLocal(null);
    } catch (error) {
      const info = classifyApiError(error);
      Alert.alert(info.title, info.message);
    }
  };

  return (
    <View style={{ gap: space[2] }}>
      <MonoLabel>{label}</MonoLabel>

      {value && value.mediaId ? (
        <SurfaceCard style={{ gap: space[3] }}>
          <Image
            source={{ uri: value.thumbUrl ?? value.url }}
            style={{
              width: '100%',
              height: 180,
              borderRadius: radius.sm,
              backgroundColor: colors.surfaceElevated,
            }}
            resizeMode="cover"
          />
          <FormField
            label="Image Alt Text (Required on Publish)"
            value={value.alt}
            onChangeText={(alt) => onChange({ ...value, alt })}
            placeholder="Describe the artwork or interface composition…"
          />
          <MonoLabel>
            {value.width}×{value.height}px • ID: {value.mediaId.slice(0, 12)}
          </MonoLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            <CmsButton
              label="Replace (Gallery)"
              compact
              variant="outline"
              onPress={() => void handlePickDevice('library')}
              icon={<ImagePlus size={15} color={colors.textPrimary} />}
            />
            <CmsButton
              label="Media Library"
              compact
              variant="outline"
              onPress={() => setLibraryOpen(true)}
              icon={<FolderOpen size={15} color={colors.textPrimary} />}
            />
            {allowClear ? (
              <CmsButton
                label="Remove"
                compact
                variant="danger"
                onPress={() => onChange(null)}
                icon={<Trash2 size={15} color={colors.background} />}
              />
            ) : null}
          </View>
        </SurfaceCard>
      ) : (
        <SurfaceCard style={{ gap: space[3] }}>
          <BodyText small muted>
            No image attached. Images are resized to ≤3200px and uploaded securely via Cloud
            Functions.
          </BodyText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            <CmsButton
              label="Photo Library"
              compact
              variant="outline"
              onPress={() => void handlePickDevice('library')}
              icon={<ImagePlus size={15} color={colors.textPrimary} />}
            />
            <CmsButton
              label="Camera"
              compact
              variant="outline"
              onPress={() => void handlePickDevice('camera')}
              icon={<Camera size={15} color={colors.textPrimary} />}
            />
            <CmsButton
              label="Browse Library"
              compact
              variant="outline"
              onPress={() => setLibraryOpen(true)}
              icon={<FolderOpen size={15} color={colors.textPrimary} />}
            />
          </View>
        </SurfaceCard>
      )}

      {/* Upload Metadata Confirmation Modal */}
      <Modal
        visible={pendingLocal !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setPendingLocal(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: chrome.backdropScrim,
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: colors.background,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              padding: space[4],
              gap: space[3],
              borderTopWidth: 1,
              borderColor: colors.border,
            }}
          >
            <SectionTitle>Upload Artwork to Studio</SectionTitle>
            {pendingLocal ? (
              <>
                <Image
                  source={{ uri: pendingLocal.uri }}
                  style={{ width: '100%', height: 180, borderRadius: radius.sm }}
                  resizeMode="cover"
                />
                <MonoLabel>
                  Prepared: {pendingLocal.width}×{pendingLocal.height}px • {pendingLocal.mimeType}
                </MonoLabel>
              </>
            ) : null}
            <FormField
              label="Accessible Alt Text *"
              value={altDraft}
              onChangeText={setAltDraft}
              placeholder="e.g. Dark-mode typography poster with purple grid accents"
            />
            <FormField
              label="Caption (Optional)"
              value={captionDraft}
              onChangeText={setCaptionDraft}
              placeholder="Optional credit or caption"
            />
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              <CmsButton
                label="Cancel"
                variant="outline"
                onPress={() => setPendingLocal(null)}
                style={{ flex: 1 }}
              />
              <CmsButton
                label="Upload Now"
                loading={mediaMutations.upload.isPending}
                onPress={() => void handleConfirmUpload()}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Media Library Picker Modal */}
      <Modal
        visible={libraryOpen}
        animationType="slide"
        onRequestClose={() => setLibraryOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: colors.background, padding: space[4], gap: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: space[4],
            }}
          >
            <SectionTitle>Select Studio Media</SectionTitle>
            <CmsButton
              label="Close"
              compact
              variant="outline"
              onPress={() => setLibraryOpen(false)}
            />
          </View>

          <FlatList
            data={mediaQuery.data?.items ?? []}
            numColumns={2}
            keyExtractor={(item) => item.id}
            columnWrapperStyle={{ gap: space[3] }}
            contentContainerStyle={{ gap: space[3], paddingBottom: space[8] }}
            ListEmptyComponent={
              <BodyText muted style={{ paddingVertical: space[6] }}>
                {mediaQuery.isPending
                  ? 'Loading media library…'
                  : 'No assets uploaded yet. Upload from Photo Library or Camera first.'}
              </BodyText>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChange(mediaAssetToImageRef(item));
                  setLibraryOpen(false);
                }}
                style={{
                  flex: 1,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  overflow: 'hidden',
                }}
              >
                <Image
                  source={{ uri: item.thumbUrl ?? item.displayUrl }}
                  style={{ width: '100%', height: 120 }}
                  resizeMode="cover"
                />
                <View style={{ padding: space[2], gap: 2 }}>
                  <BodyText small numberOfLines={1}>
                    {item.alt}
                  </BodyText>
                  <MonoLabel>
                    {item.width}×{item.height}
                  </MonoLabel>
                </View>
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}
