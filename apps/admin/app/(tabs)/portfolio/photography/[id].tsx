import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionListQuery } from '@/hooks/use-admin-queries';
import { useCollectionDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import {
  BodyText,
  LoadingScreen,
  MonoLabel,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { EditorFooterBar } from '@/components/ui/EditorFooterBar';
import {
  FormField,
  ScreenScaffold,
  SegmentPicker,
  SwitchRow,
  ValidationBanner,
} from '@/components/ui/FormControls';
import { ImageFieldPicker } from '@/components/ui/ImageFieldPicker';

export default function PhotographyEditorScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const docId = id ?? 'new';
  const router = useRouter();
  const { colors, chrome, space } = useCmsTheme();

  const seriesQuery = useCollectionListQuery('photography_collections', { limit: 50 });

  const editor = useCollectionDocumentEditor({
    collection: 'photography',
    id: docId,
    onCreated: (createdId) => router.replace(`/(tabs)/portfolio/photography/${createdId}`),
    onDeleted: () => router.back(),
  });

  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading photograph…" />;
  }

  const { draft, updateField } = editor;
  const collections = seriesQuery.data?.items ?? [];

  return (
    <ScreenScaffold
      title={editor.isNew ? 'New Photograph' : draft.title || 'Photograph'}
      subtitle="PAGE: /work PHOTOGRAPHY GRID & LIGHTBOX"
      onBack={requestLeave}
      refreshing={editor.isRefetching}
      onRefresh={editor.refetch}
      rightSlot={
        !editor.isNew ? (
          <StatusPill status={editor.status} hasUnpublishedChanges={editor.hasUnpublishedChanges} />
        ) : undefined
      }
      footerSlot={
        <EditorFooterBar
          isNew={editor.isNew}
          isDirty={editor.isDirty}
          status={editor.status}
          savingDraft={editor.savingDraft}
          publishing={editor.publishing}
          publishReadiness={editor.publishReadiness}
          revisions={editor.revisions}
          onOpenRevisions={editor.requestRevisions}
          onSaveDraft={() => void editor.saveDraft()}
          onPublish={(note) => void editor.publish(note)}
          onPreview={() => void editor.previewPath('/photography')}
          onUnpublish={() => void editor.unpublish()}
          onArchive={() => void editor.archive()}
          onRestore={() => void editor.restore()}
          onDelete={() => void editor.remove()}
          onRevertToRevision={(rev) => void editor.revertToRevision(rev)}
        />
      }
    >
      {editor.lastError && editor.lastError.issues.length > 0 ? (
        <ValidationBanner
          title={editor.lastError.title}
          message={editor.lastError.message}
          issues={editor.lastError.issues}
        />
      ) : null}

      {/* Visual Element Mapping Guide */}
      <SurfaceCard
        style={{
          gap: space[2],
          borderLeftWidth: 3,
          borderLeftColor: colors.accent,
        }}
      >
        <MonoLabel color={colors.accent}>CONTROLS: /work PHOTOGRAPHY SHOWCASE & LIGHTBOX</MonoLabel>
        <BodyText small muted>
          Controls high-resolution photos, series groupings, camera EXIF tags, and aspect ratio layouts shown in the Photography tab of the Works page (/work).
        </BodyText>
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Photograph & Curation</SectionTitle>
        <ImageFieldPicker
          label="Photograph *"
          value={draft.image}
          onChange={(image) => updateField((d) => ({ ...d, image }))}
          category="photography"
        />
        <FormField
          label="Title (Optional)"
          value={draft.title ?? ''}
          onChangeText={(title) => updateField((d) => ({ ...d, title: title || null }))}
          placeholder="e.g. Brutalist Dusk, Chandigarh"
        />
        <FormField
          label="Caption / Story (Optional)"
          value={draft.caption ?? ''}
          onChangeText={(caption) => updateField((d) => ({ ...d, caption: caption || null }))}
          multiline
          minLines={3}
        />
        <FormField
          label="Category Label (Optional)"
          value={draft.category ?? ''}
          onChangeText={(category) => updateField((d) => ({ ...d, category: category || null }))}
          placeholder="e.g. Architecture, Street, Portrait"
        />

        {collections.length > 0 ? (
          <SegmentPicker<string>
            label="Photo Series / Collection"
            options={[
              { value: '__none__', label: 'Standalone Frame' },
              ...collections.map((c) => ({
                value: c.id,
                label: c.draft.title || c.draft.slug || c.id,
              })),
            ]}
            value={draft.collectionId ?? '__none__'}
            onChange={(val) =>
              updateField((d) => ({ ...d, collectionId: val === '__none__' ? null : val }))
            }
          />
        ) : null}

        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Location"
              value={draft.location ?? ''}
              onChangeText={(location) =>
                updateField((d) => ({ ...d, location: location || null }))
              }
              placeholder="Tokyo, JP"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Date (YYYY-MM-DD)"
              value={draft.takenOn ?? ''}
              onChangeText={(takenOn) => updateField((d) => ({ ...d, takenOn: takenOn || null }))}
              autoCapitalize="none"
              placeholder="2026-04-18"
            />
          </View>
        </View>

        <SwitchRow
          label="Featured Frame"
          description="Includes this frame in homepage Photography previews."
          value={draft.featured}
          onValueChange={(featured) => updateField((d) => ({ ...d, featured }))}
        />
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Camera & EXIF Metadata (Optional)</SectionTitle>
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Camera Body"
              value={draft.exif.camera ?? ''}
              onChangeText={(camera) =>
                updateField((d) => ({ ...d, exif: { ...d.exif, camera: camera || null } }))
              }
              placeholder="Fujifilm X-T5"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Lens"
              value={draft.exif.lens ?? ''}
              onChangeText={(lens) =>
                updateField((d) => ({ ...d, exif: { ...d.exif, lens: lens || null } }))
              }
              placeholder="35mm f/1.4"
            />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Focal Length"
              value={draft.exif.focalLength ?? ''}
              onChangeText={(focalLength) =>
                updateField((d) => ({
                  ...d,
                  exif: { ...d.exif, focalLength: focalLength || null },
                }))
              }
              placeholder="35mm"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Aperture"
              value={draft.exif.aperture ?? ''}
              onChangeText={(aperture) =>
                updateField((d) => ({ ...d, exif: { ...d.exif, aperture: aperture || null } }))
              }
              placeholder="f/2.0"
            />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Shutter Speed"
              value={draft.exif.shutterSpeed ?? ''}
              onChangeText={(shutterSpeed) =>
                updateField((d) => ({
                  ...d,
                  exif: { ...d.exif, shutterSpeed: shutterSpeed || null },
                }))
              }
              placeholder="1/250s"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="ISO"
              value={draft.exif.iso !== null ? String(draft.exif.iso) : ''}
              onChangeText={(txt) => {
                const parsed = Number.parseInt(txt.replace(/[^0-9]/g, ''), 10);
                updateField((d) => ({
                  ...d,
                  exif: { ...d.exif, iso: Number.isNaN(parsed) ? null : parsed },
                }));
              }}
              keyboardType="number-pad"
              placeholder="400"
            />
          </View>
        </View>
      </SurfaceCard>
    </ScreenScaffold>
  );
}
