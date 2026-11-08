import React from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionListQuery } from '@/hooks/use-admin-queries';
import { useCollectionDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import {
  PROJECT_ACCENTS,
  PROJECT_LAYOUTS,
  type ProjectAccent,
  type ProjectLayout,
} from '@/services/contracts';
import { CaseStudySectionsEditor } from '@/components/blocks/ContentBlockEditor';
import {
  BodyText,
  CmsButton,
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
import { SeoOverridesCard } from '@/components/ui/SeoOverridesCard';

export default function ProjectEditorScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const docId = id ?? 'new';
  const router = useRouter();
  const { colors, chrome, space } = useCmsTheme();

  const categoriesQuery = useCollectionListQuery('project_categories', { limit: 50 });
  const projectsQuery = useCollectionListQuery('projects', { limit: 50 });

  const editor = useCollectionDocumentEditor({
    collection: 'projects',
    id: docId,
    onCreated: (createdId) => router.replace(`/(tabs)/portfolio/projects/${createdId}`),
    onDeleted: () => router.back(),
  });

  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading case study…" />;
  }

  const { draft, updateField } = editor;
  const categories = categoriesQuery.data?.items ?? [];
  const otherProjects = (projectsQuery.data?.items ?? []).filter((p) => p.id !== docId);

  return (
    <ScreenScaffold
      title={editor.isNew ? 'New Case Study' : draft.title || 'Untitled Case Study'}
      subtitle="PAGE: /work CASE STUDIES & /work/[slug] ARTICLES"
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
          onPreview={draft.slug ? () => void editor.previewPath(`/work/${draft.slug}`) : undefined}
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
        <MonoLabel color={colors.accent}>CONTROLS: /work GRID CARDS & FULL /work/[slug] DETAIL PAGE</MonoLabel>
        <BodyText small muted>
          Edits here control the case study teaser card on the Works page (/work), the featured showcase on the Homepage (/), and the full interactive case study article at /work/{draft.slug || '[slug]'}.
        </BodyText>
      </SurfaceCard>

      {/* Core Identity */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Core Case Study Identity</SectionTitle>
        <FormField
          label="Project Title *"
          value={draft.title}
          onChangeText={(title) => updateField((d) => ({ ...d, title }))}
          placeholder="e.g. Kinetic Type Atlas"
        />
        <SlugField
          value={draft.slug}
          sourceTitle={draft.title}
          onChangeSlug={(slug) => updateField((d) => ({ ...d, slug }))}
        />
        <FormField
          label="Subtitle (Optional)"
          value={draft.subtitle ?? ''}
          onChangeText={(subtitle) => updateField((d) => ({ ...d, subtitle: subtitle || null }))}
          placeholder="Editorial subtitle or tagline"
        />
        <FormField
          label="Short Summary *"
          value={draft.summary}
          onChangeText={(summary) => updateField((d) => ({ ...d, summary }))}
          multiline
          minLines={4}
          placeholder="Concise introduction shown on Selected Works cards and the case-study header…"
        />

        <SegmentPicker<string>
          label="Category"
          options={[
            { value: '__none__', label: 'Uncategorized' },
            ...categories.map((cat) => ({
              value: cat.id,
              label: cat.draft.name || cat.draft.slug,
            })),
          ]}
          value={draft.categoryId ?? '__none__'}
          onChange={(val) =>
            updateField((d) => ({ ...d, categoryId: val === '__none__' ? null : val }))
          }
        />

        <SwitchRow
          label="Featured on Homepage & Works Grid"
          description="Highlights this project in featured showcase positions."
          value={draft.featured}
          onValueChange={(featured) => updateField((d) => ({ ...d, featured }))}
        />
      </SurfaceCard>

      {/* Presentation & Art Direction */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Presentation & Visual Media</SectionTitle>

        <SegmentPicker<ProjectLayout>
          label="Case Study Layout Preset"
          options={PROJECT_LAYOUTS.map((l) => ({ value: l, label: l.toUpperCase() }))}
          value={draft.layout}
          onChange={(layout) => updateField((d) => ({ ...d, layout }))}
        />

        <SegmentPicker<ProjectAccent>
          label="Accent Tone"
          options={PROJECT_ACCENTS.map((a) => ({ value: a, label: a.toUpperCase() }))}
          value={draft.accent}
          onChange={(accent) => updateField((d) => ({ ...d, accent }))}
        />

        <ImageFieldPicker
          label="Cover Image (Required on Publish)"
          value={draft.coverImage}
          onChange={(coverImage) => updateField((d) => ({ ...d, coverImage }))}
          category="project"
        />

        <ImageFieldPicker
          label="Grid Hover Reveal Image (Optional)"
          value={draft.hoverImage}
          onChange={(hoverImage) => updateField((d) => ({ ...d, hoverImage }))}
          category="project"
        />

        <ImageGalleryField
          label="Project Gallery Frames"
          images={draft.gallery}
          onChange={(gallery) => updateField((d) => ({ ...d, gallery }))}
          category="project"
        />
      </SurfaceCard>

      {/* Project Metadata */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Role, Tools & Credits</SectionTitle>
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
              label="Duration"
              value={draft.duration ?? ''}
              onChangeText={(duration) =>
                updateField((d) => ({ ...d, duration: duration || null }))
              }
              placeholder="e.g. 6 Weeks"
            />
          </View>
        </View>

        <FormField
          label="Role"
          value={draft.role ?? ''}
          onChangeText={(role) => updateField((d) => ({ ...d, role: role || null }))}
          placeholder="e.g. Lead Product Designer & Creative Developer"
        />

        <FormField
          label="Client or Context (Optional)"
          value={draft.client ?? ''}
          onChangeText={(client) => updateField((d) => ({ ...d, client: client || null }))}
          placeholder="Leave blank for independent studio experiments"
        />

        <ChipsInputField
          label="Tools & Technologies"
          items={draft.tools}
          onChange={(tools) => updateField((d) => ({ ...d, tools }))}
          placeholder="Figma, Next.js, Three.js…"
        />

        <ChipsInputField
          label="Tags"
          items={draft.tags}
          onChange={(tags) => updateField((d) => ({ ...d, tags }))}
          placeholder="Design System, Motion…"
        />
      </SurfaceCard>

      {/* External Project Links */}
      <SurfaceCard style={{ gap: space[3] }}>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <SectionTitle>External Links</SectionTitle>
          <CmsButton
            label="Add Link"
            compact
            variant="outline"
            icon={<Plus size={15} color={colors.textPrimary} />}
            onPress={() =>
              updateField((d) => ({
                ...d,
                links: [
                  ...d.links,
                  { id: `lnk-${Date.now().toString(36)}`, label: 'Live Experience', url: '' },
                ],
              }))
            }
          />
        </View>

        {draft.links.map((link, idx) => (
          <SurfaceCard key={link.id} elevated style={{ gap: space[2] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <MonoLabel>Link #{idx + 1}</MonoLabel>
              <Pressable
                onPress={() =>
                  updateField((d) => ({
                    ...d,
                    links: d.links.filter((_, i) => i !== idx),
                  }))
                }
              >
                <Trash2 size={16} color={chrome.statusDanger} />
              </Pressable>
            </View>
            <FormField
              label="Label"
              value={link.label}
              onChangeText={(label) =>
                updateField((d) => ({
                  ...d,
                  links: d.links.map((l, i) => (i === idx ? { ...l, label } : l)),
                }))
              }
            />
            <FormField
              label="HTTPS URL"
              value={link.url}
              onChangeText={(url) =>
                updateField((d) => ({
                  ...d,
                  links: d.links.map((l, i) => (i === idx ? { ...l, url } : l)),
                }))
              }
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://…"
            />
          </SurfaceCard>
        ))}

        {otherProjects.length > 0 ? (
          <SegmentPicker<string>
            label="Explicit Next Case Study"
            options={[
              { value: '__auto__', label: 'Follow Collection Order' },
              ...otherProjects.map((p) => ({
                value: p.id,
                label: p.draft.title || p.draft.slug || p.id,
              })),
            ]}
            value={draft.nextProjectId ?? '__auto__'}
            onChange={(val) =>
              updateField((d) => ({ ...d, nextProjectId: val === '__auto__' ? null : val }))
            }
          />
        ) : null}
      </SurfaceCard>

      {/* Modular Case Study Sections & Flexible Content Blocks */}
      <CaseStudySectionsEditor
        sections={draft.sections}
        onChange={(sections) => updateField((d) => ({ ...d, sections }))}
      />

      <SeoOverridesCard
        value={draft.seo}
        onChange={(seo) => updateField((d) => ({ ...d, seo }))}
        mediaCategory="project"
      />
    </ScreenScaffold>
  );
}
