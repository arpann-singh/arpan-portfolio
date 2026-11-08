import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCmsTheme } from '@/hooks/use-cms-theme';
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
  SlugField,
  SwitchRow,
  ValidationBanner,
} from '@/components/ui/FormControls';

export default function ProjectCategoryEditorScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const docId = id ?? 'new';
  const router = useRouter();
  const { colors, chrome, space } = useCmsTheme();

  const editor = useCollectionDocumentEditor({
    collection: 'project_categories',
    id: docId,
    onCreated: (createdId) => router.replace(`/(tabs)/portfolio/categories/${createdId}`),
    onDeleted: () => router.back(),
  });

  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading category…" />;
  }

  const { draft, updateField } = editor;

  return (
    <ScreenScaffold
      title={editor.isNew ? 'New Category' : draft.name || 'Untitled Category'}
      subtitle="PAGE: /work CATEGORY FILTER TABS"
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
          onPreview={() => void editor.previewPath('/work')}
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
        <MonoLabel color={colors.accent}>CONTROLS: /work FILTER TABS (e.g. ALL, WEB, MOBILE, 3D)</MonoLabel>
        <BodyText small muted>
          Controls the interactive category filter buttons rendered at the top of the Works page (/work) that let visitors switch between project genres.
        </BodyText>
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Category Details</SectionTitle>
        <FormField
          label="Category Name *"
          value={draft.name}
          onChangeText={(name) => updateField((d) => ({ ...d, name }))}
          placeholder="e.g. UI/UX Design"
        />
        <SlugField
          value={draft.slug}
          sourceTitle={draft.name}
          onChangeSlug={(slug) => updateField((d) => ({ ...d, slug }))}
        />
        <FormField
          label="Description (Optional)"
          value={draft.description ?? ''}
          onChangeText={(description) =>
            updateField((d) => ({ ...d, description: description || null }))
          }
          multiline
          minLines={3}
        />
        <SwitchRow
          label="Visible in Filter Bar"
          description="Controls whether visitors can filter Selected Works by this category."
          value={draft.visible}
          onValueChange={(visible) => updateField((d) => ({ ...d, visible }))}
        />
      </SurfaceCard>
    </ScreenScaffold>
  );
}
