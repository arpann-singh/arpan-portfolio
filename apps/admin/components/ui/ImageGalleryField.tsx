import React, { useState } from 'react';
import { Alert, FlatList, Image, Modal, Pressable, View } from 'react-native';
import { ArrowDown, ArrowUp, Camera, FolderOpen, ImagePlus, Trash2 } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useMediaListQuery, useMediaMutations } from '@/hooks/use-admin-queries';
import { classifyApiError, moveItemInArray } from '@/services/cms-helpers';
import type { ImageRef, MediaCategory } from '@/services/contracts';
import {
  mediaAssetToImageRef,
  pickDeviceImage,
  prepareImageForUpload,
  type PreparedLocalImage,
} from '@/services/media-upload';
import { BodyText, CmsButton, MonoLabel, SectionTitle, SurfaceCard } from './CmsPrimitives';
import { FormField } from './FormControls';

export function ImageGalleryField({
  label,
  images,
  onChange,
  category = 'project',
}: {
  label: string;
  images: ImageRef[];
  onChange: (next: ImageRef[]) => void;
  category?: MediaCategory | undefined;
}): React.JSX.Element {
  const { colors, chrome, radius, space } = useCmsTheme();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [pendingLocal, setPendingLocal] = useState<PreparedLocalImage | null>(null);
  const [altDraft, setAltDraft] = useState('');
  const mediaQuery = useMediaListQuery(libraryOpen ? { limit: 48 } : {});
  const mediaMutations = useMediaMutations();

  const handlePickDevice = async (source: 'library' | 'camera') => {
    try {
      const picked = await pickDeviceImage(source);
      if (!picked) {
        return;
      }
      const prepared = await prepareImageForUpload(picked);
      const defaultAlt =
        label.replace(/\s*\*.*/, '').replace(/\s*\(Optional\)/i, '').trim() ||
        'Gallery frame';
      setAltDraft(defaultAlt);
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
      label.replace(/\s*\*.*/, '').replace(/\s*\(Optional\)/i, '').trim() ||
      'Gallery frame';

    try {
      const asset = await mediaMutations.upload.mutateAsync({
        prepared: pendingLocal,
        meta: {
          alt: cleanAlt,
          caption: null,
          category,
          tags: [],
          replaceMediaId: null,
        },
      });
      onChange([...images, mediaAssetToImageRef(asset)]);
      setPendingLocal(null);
    } catch (error) {
      const info = classifyApiError(error);
      Alert.alert(info.title, info.message);
    }
  };

  return (
    <View style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <MonoLabel>{label}</MonoLabel>
        <MonoLabel color={colors.accent}>{images.length} item(s)</MonoLabel>
      </View>

      {images.map((item, idx) => (
        <SurfaceCard key={`${item.mediaId}-${idx}`} style={{ gap: space[2] }}>
          <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
            <Image
              source={{ uri: item.thumbUrl ?? item.url }}
              style={{
                width: 84,
                height: 84,
                borderRadius: radius.sm,
                backgroundColor: colors.surfaceElevated,
              }}
              resizeMode="cover"
            />
            <View style={{ flex: 1, gap: space[2] }}>
              <MonoLabel>
                #{idx + 1} • {item.width}×{item.height}px
              </MonoLabel>
              <View style={{ flexDirection: 'row', gap: space[2] }}>
                <Pressable
                  disabled={idx === 0}
                  onPress={() => onChange(moveItemInArray(images, idx, idx - 1))}
                  accessibilityRole="button"
                  accessibilityLabel="Move image earlier"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: idx === 0 ? 0.35 : 1,
                  }}
                >
                  <ArrowUp size={16} color={colors.textPrimary} />
                </Pressable>
                <Pressable
                  disabled={idx === images.length - 1}
                  onPress={() => onChange(moveItemInArray(images, idx, idx + 1))}
                  accessibilityRole="button"
                  accessibilityLabel="Move image later"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: idx === images.length - 1 ? 0.35 : 1,
                  }}
                >
                  <ArrowDown size={16} color={colors.textPrimary} />
                </Pressable>
                <Pressable
                  onPress={() => onChange(images.filter((_, i) => i !== idx))}
                  accessibilityRole="button"
                  accessibilityLabel="Remove image from gallery"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: chrome.statusDanger,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={16} color={chrome.statusDanger} />
                </Pressable>
              </View>
            </View>
          </View>
          <FormField
            label="Alt Text"
            value={item.alt}
            onChangeText={(alt) =>
              onChange(images.map((entry, i) => (i === idx ? { ...entry, alt } : entry)))
            }
            placeholder="Accessible description of this gallery frame…"
          />
        </SurfaceCard>
      ))}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        <CmsButton
          label="Add Photo"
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
          label="From Library"
          compact
          variant="outline"
          onPress={() => setLibraryOpen(true)}
          icon={<FolderOpen size={15} color={colors.textPrimary} />}
        />
      </View>

      <Modal
        visible={pendingLocal !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setPendingLocal(null)}
      >
        <View
          style={{ flex: 1, backgroundColor: chrome.backdropScrim, justifyContent: 'flex-end' }}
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
            <SectionTitle>Add Gallery Image</SectionTitle>
            {pendingLocal ? (
              <Image
                source={{ uri: pendingLocal.uri }}
                style={{ width: '100%', height: 170, borderRadius: radius.sm }}
                resizeMode="cover"
              />
            ) : null}
            <FormField
              label="Accessible Alt Text *"
              value={altDraft}
              onChangeText={setAltDraft}
              placeholder="Describe the frame…"
            />
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              <CmsButton
                label="Cancel"
                variant="outline"
                onPress={() => setPendingLocal(null)}
                style={{ flex: 1 }}
              />
              <CmsButton
                label="Upload & Append"
                loading={mediaMutations.upload.isPending}
                onPress={() => void handleConfirmUpload()}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={libraryOpen}
        animationType="slide"
        onRequestClose={() => setLibraryOpen(false)}
      >
        <View
          style={{ flex: 1, backgroundColor: colors.background, padding: space[4], gap: space[3] }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: space[4],
            }}
          >
            <SectionTitle>Select Gallery Image</SectionTitle>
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
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChange([...images, mediaAssetToImageRef(item)]);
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
                <View style={{ padding: space[2] }}>
                  <BodyText small numberOfLines={1}>
                    {item.alt}
                  </BodyText>
                </View>
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}
