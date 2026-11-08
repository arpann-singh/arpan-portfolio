import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import {
  LoadingScreen,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { EditorFooterBar } from '@/components/ui/EditorFooterBar';
import {
  FormField,
  ScreenScaffold,
  SlugField,
  SwitchRow,
  ValidationBanner,
} from '@/components/ui/FormControls';
import { ImageFieldPicker } from '@/components/ui/ImageFieldPicker';

export default function PhotoCollectionEditorScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const docId = id ?? 'new';
  const router = useRouter();
  const { space } = useCmsTheme();

  const editor = useCollectionDocumentEditor({
    collection: 'photography_collections',
    id: docId,
    onCreated: (createdId) => router.replace(`/(tabs)/portfolio/photo-collections/${createdId}`),
    onDeleted: () => router.back(),
  });

  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading photo series…" />;
  }

  const { draft, updateField } = editor;

  return (
    <ScreenScaffold
      title={editor.isNew ? 'New Photo Series' : draft.title || 'Untitled Series'}
      subtitle="PHOTOGRAPHY COLLECTIONS"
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

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Curated Series</SectionTitle>
        <FormField
          label="Series Title *"
          value={draft.title}
          onChangeText={(title) => updateField((d) => ({ ...d, title }))}
          placeholder="e.g. Monsoon Geometry"
        />
        <SlugField
          value={draft.slug}
          sourceTitle={draft.title}
          onChangeSlug={(slug) => updateField((d) => ({ ...d, slug }))}
        />
        <FormField
          label="Curatorial Note (Optional)"
          value={draft.description ?? ''}
          onChangeText={(description) =>
            updateField((d) => ({ ...d, description: description || null }))
          }
          multiline
          minLines={4}
        />
        <ImageFieldPicker
          label="Series Cover Photograph"
          value={draft.coverImage}
          onChange={(coverImage) => updateField((d) => ({ ...d, coverImage }))}
          category="photography"
        />
        <SwitchRow
          label="Featured Series"
          description="Highlights this curated series at the top of the Photography gallery."
          value={draft.featured}
          onValueChange={(featured) => updateField((d) => ({ ...d, featured }))}
        />
      </SurfaceCard>
    </ScreenScaffold>
  );
}
