import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionListQuery } from '@/hooks/use-admin-queries';
import { useCollectionDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import { ARTWORK_KINDS, type ArtworkKind } from '@/services/contracts';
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
  ChipsInputField,
  FormField,
  ScreenScaffold,
  SegmentPicker,
  SlugField,
  SwitchRow,
  ValidationBanner,
} from '@/components/ui/FormControls';
import { ImageFieldPicker } from '@/components/ui/ImageFieldPicker';
import { ImageGalleryField } from '@/components/ui/ImageGalleryField';

export default function GraphicDesignEditorScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const docId = id ?? 'new';
  const router = useRouter();
  const { colors, chrome, space } = useCmsTheme();

  const projectsQuery = useCollectionListQuery('projects', { limit: 50 });

  const editor = useCollectionDocumentEditor({
    collection: 'graphic_design',
    id: docId,
    onCreated: (createdId) => router.replace(`/(tabs)/portfolio/graphic-design/${createdId}`),
    onDeleted: () => router.back(),
  });

  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading graphic design work…" />;
  }

  const { draft, updateField } = editor;
  const projects = projectsQuery.data?.items ?? [];

  return (
    <ScreenScaffold
      title={editor.isNew ? 'New Artwork' : draft.title || 'Untitled Artwork'}
      subtitle="PAGE: /work GRAPHIC DESIGN & POSTERS"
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
          onPreview={() => void editor.previewPath('/graphic-design')}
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
        <MonoLabel color={colors.accent}>CONTROLS: /work GRAPHIC DESIGN & POSTERS SHOWCASE</MonoLabel>
        <BodyText small muted>
          Controls posters, branding, packaging, 3D renders, and editorial layouts shown in the Graphic Design tab of the Works page (/work).
        </BodyText>
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Artwork Details</SectionTitle>
        <FormField
          label="Title *"
          value={draft.title}
          onChangeText={(title) => updateField((d) => ({ ...d, title }))}
          placeholder="e.g.Bauhaus Night Poster Series"
        />
        <SlugField
          value={draft.slug}
          sourceTitle={draft.title}
          onChangeSlug={(slug) => updateField((d) => ({ ...d, slug }))}
        />
        <SegmentPicker<ArtworkKind>
          label="Artwork Format"
          options={ARTWORK_KINDS.map((k) => ({ value: k, label: k.replace(/-/g, ' ') }))}
          value={draft.kind}
          onChange={(kind) => updateField((d) => ({ ...d, kind }))}
        />
        <SwitchRow
          label="Featured Highlight"
          description="Prioritizes this piece in homepage Graphic Design highlights."
          value={draft.featured}
          onValueChange={(featured) => updateField((d) => ({ ...d, featured }))}
        />
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Visual Plates (Original Aspect Ratio Preserved)</SectionTitle>
        <ImageFieldPicker
          label="Primary Artwork Image *"
          value={draft.image}
          onChange={(image) => updateField((d) => ({ ...d, image }))}
          category="graphic-design"
        />
        <ImageGalleryField
          label="Additional Plates / Detail Crops"
          images={draft.additionalImages}
          onChange={(additionalImages) => updateField((d) => ({ ...d, additionalImages }))}
          category="graphic-design"
        />
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Context & Tools</SectionTitle>
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <View style={{ flex: 1 }}>
            <FormField
              label="Year"
              value={draft.year !== null ? String(draft.year) : ''}
              onChangeText={(txt) => {
                const parsed = Number.parseInt(txt.replace(/[^0-9]/g, ''), 10);
                updateField((d) => ({ ...d, year: Number.isNaN(parsed) ? null : parsed }));
              }}
              keyboardType="number-pad"
              placeholder="2026"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Client / Event (Optional)"
              value={draft.client ?? ''}
              onChangeText={(client) => updateField((d) => ({ ...d, client: client || null }))}
            />
          </View>
        </View>

        <FormField
          label="Design Notes / Description"
          value={draft.description ?? ''}
          onChangeText={(description) =>
            updateField((d) => ({ ...d, description: description || null }))
          }
          multiline
          minLines={4}
        />

        <ChipsInputField
          label="Tools Used"
          items={draft.tools}
          onChange={(tools) => updateField((d) => ({ ...d, tools }))}
          placeholder="Illustrator, InDesign, Blender…"
        />

        {projects.length > 0 ? (
          <SegmentPicker<string>
            label="Related Case Study (Optional)"
            options={[
              { value: '__none__', label: 'Standalone Piece' },
              ...projects.map((p) => ({
                value: p.id,
                label: p.draft.title || p.draft.slug || p.id,
              })),
            ]}
            value={draft.projectId ?? '__none__'}
            onChange={(val) =>
              updateField((d) => ({ ...d, projectId: val === '__none__' ? null : val }))
            }
          />
        ) : null}
      </SurfaceCard>
    </ScreenScaffold>
  );
}
