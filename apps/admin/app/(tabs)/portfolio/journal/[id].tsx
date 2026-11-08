import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import { ContentBlockListEditor } from '@/components/blocks/ContentBlockEditor';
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
  SlugField,
  ValidationBanner,
} from '@/components/ui/FormControls';
import { ImageFieldPicker } from '@/components/ui/ImageFieldPicker';
import { SeoOverridesCard } from '@/components/ui/SeoOverridesCard';

export default function JournalPostEditorScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const docId = id ?? 'new';
  const router = useRouter();
  const { colors, chrome, space } = useCmsTheme();

  const editor = useCollectionDocumentEditor({
    collection: 'blog_posts',
    id: docId,
    onCreated: (createdId) => router.replace(`/(tabs)/portfolio/journal/${createdId}`),
    onDeleted: () => router.back(),
  });

  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading journal post…" />;
  }

  const { draft, updateField } = editor;

  return (
    <ScreenScaffold
      title={editor.isNew ? 'New Journal Entry' : draft.title || 'Untitled Essay'}
      subtitle="PAGE: /journal ESSAYS & /journal/[slug] ARTICLES"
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
          onPreview={
            draft.slug ? () => void editor.previewPath(`/journal/${draft.slug}`) : undefined
          }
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
        <MonoLabel color={colors.accent}>CONTROLS: /journal ARTICLES & INDIVIDUAL /journal/[slug] POSTS</MonoLabel>
        <BodyText small muted>
          Controls the journal list cards on the Journal page (/journal) and the full long-form editorial article rendered at /journal/{draft.slug || '[slug]'}.
        </BodyText>
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Essay Header</SectionTitle>
        <FormField
          label="Title *"
          value={draft.title}
          onChangeText={(title) => updateField((d) => ({ ...d, title }))}
          placeholder="e.g. Designing Motion Systems with Restraint"
        />
        <SlugField
          value={draft.slug}
          sourceTitle={draft.title}
          onChangeSlug={(slug) => updateField((d) => ({ ...d, slug }))}
        />
        <FormField
          label="Excerpt *"
          value={draft.excerpt}
          onChangeText={(excerpt) => updateField((d) => ({ ...d, excerpt }))}
          multiline
          minLines={3}
          placeholder="Editorial summary displayed on the Journal index…"
        />
        <ImageFieldPicker
          label="Cover Image (Optional)"
          value={draft.coverImage}
          onChange={(coverImage) => updateField((d) => ({ ...d, coverImage }))}
          category="blog"
        />
        <ChipsInputField
          label="Topics / Tags"
          items={draft.tags}
          onChange={(tags) => updateField((d) => ({ ...d, tags }))}
          placeholder="Typography, Interaction…"
        />
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Article Body</SectionTitle>
        <ContentBlockListEditor
          label="Essay Blocks"
          blocks={draft.body}
          onChange={(body) => updateField((d) => ({ ...d, body }))}
          mediaCategory="blog"
        />
      </SurfaceCard>

      <SeoOverridesCard
        value={draft.seo}
        onChange={(seo) => updateField((d) => ({ ...d, seo }))}
        mediaCategory="blog"
      />
    </ScreenScaffold>
  );
}
