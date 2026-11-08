import React, { useState } from 'react';
import { Alert, Modal, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUpDown, Plus } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionListQuery, useCollectionMutations } from '@/hooks/use-admin-queries';
import { checkContentPublishReadiness, classifyApiError } from '@/services/cms-helpers';
import {
  createEmptyContentDraft,
  SKILL_GROUPS,
  type PublishableDocument,
  type SkillContent,
  type SkillGroup,
} from '@/services/contracts';
import {
  BodyText,
  CmsButton,
  EmptyStateCard,
  MonoLabel,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import {
  FormField,
  ScreenScaffold,
  SegmentPicker,
  ValidationBanner,
} from '@/components/ui/FormControls';
import { ReorderModal } from '@/components/ui/ReorderModal';

export default function SkillsManagerScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, space } = useCmsTheme();
  const listQuery = useCollectionListQuery('skills', {
    limit: 80,
    sort: 'sortOrder',
    direction: 'asc',
  });
  const mutations = useCollectionMutations('skills');

  const [editingDoc, setEditingDoc] = useState<PublishableDocument<SkillContent> | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState<SkillContent>(() => createEmptyContentDraft('skills'));
  const [reorderOpen, setReorderOpen] = useState(false);

  const items = listQuery.data?.items ?? [];
  const readiness = checkContentPublishReadiness('skills', draft);

  const closeModal = () => {
    setIsCreating(false);
    setEditingDoc(null);
  };

  const handleSaveAndPublish = async (publishNow: boolean) => {
    try {
      if (isCreating) {
        const created = await mutations.create.mutateAsync({ draft });
        if (publishNow) {
          await mutations.publish.mutateAsync({
            id: created.id,
            payload: { expectedUpdatedAt: created.updatedAt, note: null },
          });
        }
      } else if (editingDoc) {
        const updated = await mutations.updateDraft.mutateAsync({
          id: editingDoc.id,
          payload: { draft, expectedUpdatedAt: editingDoc.updatedAt },
        });
        if (publishNow) {
          await mutations.publish.mutateAsync({
            id: editingDoc.id,
            payload: { expectedUpdatedAt: updated.updatedAt, note: null },
          });
        }
      }
      closeModal();
    } catch (error) {
      const info = classifyApiError(error);
      Alert.alert(info.title, info.message);
    }
  };

  return (
    <ScreenScaffold
      title="Skills & Tools"
      subtitle="CONTROLS: / & /about TOOL PILLS WITH 1-5 LEVEL DOTS"
      onBack={() => router.back()}
      refreshing={listQuery.isRefetching}
      onRefresh={() => void listQuery.refetch()}
      rightSlot={
        <CmsButton
          label="Add Skill"
          compact
          icon={<Plus size={15} color={colors.background} />}
          onPress={() => {
            setEditingDoc(null);
            setDraft(createEmptyContentDraft('skills'));
            setIsCreating(true);
          }}
        />
      }
    >
      {/* Element Mapping Banner */}
      <SurfaceCard
        style={{
          gap: space[2],
          borderLeftWidth: 3,
          borderLeftColor: colors.accent,
        }}
      >
        <MonoLabel color={colors.accent}>PUBLIC ELEMENT MAPPING</MonoLabel>
        <BodyText small muted>
          Controls the interactive tool pills (e.g. Figma, Next.js, Blender, TypeScript) with dot
          proficiency levels (1 to 5 dots) shown on the homepage hero and `/about` page.
        </BodyText>
      </SurfaceCard>
      {items.length > 1 ? (
        <CmsButton
          label="Reorder Capabilities"
          variant="outline"
          compact
          icon={<ArrowUpDown size={15} color={colors.textPrimary} />}
          onPress={() => setReorderOpen(true)}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow="Skills & Tools"
          title="No Capabilities Added"
          description="List design disciplines, engineering skills, and creative software grouped cleanly by domain."
          actionLabel="Add First Capability"
          onAction={() => {
            setEditingDoc(null);
            setDraft(createEmptyContentDraft('skills'));
            setIsCreating(true);
          }}
        />
      ) : (
        items.map((doc) => (
          <SurfaceCard
            key={doc.id}
            onPress={() => {
              setIsCreating(false);
              setEditingDoc(doc);
              setDraft(doc.draft);
            }}
            style={{ gap: 6 }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <StatusPill status={doc.status} hasUnpublishedChanges={doc.hasUnpublishedChanges} />
              <MonoLabel color={colors.accent}>
                {doc.draft.group} • {doc.draft.kind}
              </MonoLabel>
            </View>
            <SectionTitle>{doc.draft.name || 'Capability'}</SectionTitle>
            {doc.draft.description ? (
              <BodyText small muted>
                {doc.draft.description}
              </BodyText>
            ) : null}
          </SurfaceCard>
        ))
      )}

      <Modal
        visible={isCreating || editingDoc !== null}
        animationType="slide"
        onRequestClose={closeModal}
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
            <SectionTitle>{isCreating ? 'Add Capability' : 'Edit Capability'}</SectionTitle>
            <CmsButton label="Close" compact variant="outline" onPress={closeModal} />
          </View>

          <ScrollView
            contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: space[10] }}
          >
            {!readiness.ready ? (
              <ValidationBanner title="Publish Checklist" issues={readiness.issues} />
            ) : null}

            <FormField
              label="Skill or Tool Name *"
              value={draft.name}
              onChangeText={(name) => setDraft((d) => ({ ...d, name }))}
              placeholder="e.g. Design Systems, Figma, Three.js"
            />
            <SegmentPicker<SkillGroup>
              label="Domain Group"
              options={SKILL_GROUPS.map((g) => ({ value: g, label: g.toUpperCase() }))}
              value={draft.group}
              onChange={(group) => setDraft((d) => ({ ...d, group }))}
            />
            <SegmentPicker<'skill' | 'tool'>
              label="Classification"
              options={[
                { value: 'skill', label: 'Discipline / Skill' },
                { value: 'tool', label: 'Software / Tool' },
              ]}
              value={draft.kind}
              onChange={(kind) => setDraft((d) => ({ ...d, kind }))}
            />
            <FormField
              label="Context Note (Optional)"
              value={draft.description ?? ''}
              onChangeText={(description) =>
                setDraft((d) => ({ ...d, description: description || null }))
              }
              multiline
              minLines={2}
            />

            <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[2] }}>
              <CmsButton
                label="Save Draft"
                variant="outline"
                loading={mutations.create.isPending || mutations.updateDraft.isPending}
                onPress={() => void handleSaveAndPublish(false)}
                style={{ flex: 1 }}
              />
              <CmsButton
                label="Save & Publish"
                disabled={!readiness.ready}
                loading={mutations.publish.isPending}
                onPress={() => void handleSaveAndPublish(true)}
                style={{ flex: 1 }}
              />
            </View>

            {editingDoc ? (
              <CmsButton
                label="Delete Entry"
                variant="danger"
                onPress={() => {
                  Alert.alert('Delete Skill Entry?', 'This cannot be undone.', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => {
                        void mutations.remove.mutateAsync(editingDoc.id).then(closeModal);
                      },
                    },
                  ]);
                }}
              />
            ) : null}
          </ScrollView>
        </View>
      </Modal>

      <ReorderModal
        visible={reorderOpen}
        title="Order Skills & Tools"
        items={items.map((d) => ({
          id: d.id,
          title: d.draft.name || 'Capability',
          subtitle: `${d.draft.group} • ${d.draft.kind}`,
        }))}
        saving={mutations.reorder.isPending}
        onClose={() => setReorderOpen(false)}
        onSaveOrder={(orderedIds) => {
          void mutations.reorder.mutateAsync({ orderedIds }).then(() => setReorderOpen(false));
        }}
      />
    </ScreenScaffold>
  );
}
