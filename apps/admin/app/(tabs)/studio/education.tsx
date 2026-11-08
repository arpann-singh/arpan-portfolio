import React, { useState } from 'react';
import { Alert, Modal, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUpDown, Plus } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionListQuery, useCollectionMutations } from '@/hooks/use-admin-queries';
import { checkContentPublishReadiness, classifyApiError } from '@/services/cms-helpers';
import {
  createEmptyContentDraft,
  type EducationContent,
  type PublishableDocument,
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
import { FormField, ScreenScaffold, ValidationBanner } from '@/components/ui/FormControls';
import { ReorderModal } from '@/components/ui/ReorderModal';

export default function EducationManagerScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, space } = useCmsTheme();
  const listQuery = useCollectionListQuery('education', {
    limit: 50,
    sort: 'sortOrder',
    direction: 'asc',
  });
  const mutations = useCollectionMutations('education');

  const [editingDoc, setEditingDoc] = useState<PublishableDocument<EducationContent> | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState<EducationContent>(() => createEmptyContentDraft('education'));
  const [reorderOpen, setReorderOpen] = useState(false);

  const items = listQuery.data?.items ?? [];
  const readiness = checkContentPublishReadiness('education', draft);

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
      title="Education & Degrees"
      subtitle="CONTROLS: /about ACADEMIC DEGREES & CREDENTIALS"
      onBack={() => router.back()}
      refreshing={listQuery.isRefetching}
      onRefresh={() => void listQuery.refetch()}
      rightSlot={
        <CmsButton
          label="Add Degree"
          compact
          icon={<Plus size={15} color={colors.background} />}
          onPress={() => {
            setEditingDoc(null);
            setDraft(createEmptyContentDraft('education'));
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
          Controls the education history cards on `/about` (degree title, university or institution
          name, graduation years, and honors).
        </BodyText>
      </SurfaceCard>
      {items.length > 1 ? (
        <CmsButton
          label="Reorder Education"
          variant="outline"
          compact
          icon={<ArrowUpDown size={15} color={colors.textPrimary} />}
          onPress={() => setReorderOpen(true)}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow="Education"
          title="No Education Entries"
          description="Add degrees, design programs, or certifications."
          actionLabel="Add Education"
          onAction={() => {
            setEditingDoc(null);
            setDraft(createEmptyContentDraft('education'));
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
              <MonoLabel>
                {doc.draft.startDate} — {doc.draft.endDate ?? 'Present'}
              </MonoLabel>
            </View>
            <SectionTitle>{doc.draft.qualification || 'Qualification'}</SectionTitle>
            <BodyText small muted>
              {doc.draft.institution}
              {doc.draft.field ? ` • ${doc.draft.field}` : ''}
            </BodyText>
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
            <SectionTitle>{isCreating ? 'Add Education' : 'Edit Education'}</SectionTitle>
            <CmsButton label="Close" compact variant="outline" onPress={closeModal} />
          </View>

          <ScrollView
            contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: space[10] }}
          >
            {!readiness.ready ? (
              <ValidationBanner title="Publish Checklist" issues={readiness.issues} />
            ) : null}

            <FormField
              label="Institution *"
              value={draft.institution}
              onChangeText={(institution) => setDraft((d) => ({ ...d, institution }))}
            />
            <FormField
              label="Qualification / Degree *"
              value={draft.qualification}
              onChangeText={(qualification) => setDraft((d) => ({ ...d, qualification }))}
              placeholder="B.Des in Interaction Design"
            />
            <FormField
              label="Field / Specialization (Optional)"
              value={draft.field ?? ''}
              onChangeText={(field) => setDraft((d) => ({ ...d, field: field || null }))}
            />
            <FormField
              label="Location (Optional)"
              value={draft.location ?? ''}
              onChangeText={(location) => setDraft((d) => ({ ...d, location: location || null }))}
            />
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              <View style={{ flex: 1 }}>
                <FormField
                  label="Start (YYYY-MM) *"
                  value={draft.startDate}
                  onChangeText={(startDate) => setDraft((d) => ({ ...d, startDate }))}
                  autoCapitalize="none"
                  placeholder="2020-08"
                />
              </View>
              <View style={{ flex: 1 }}>
                <FormField
                  label="End (YYYY-MM or Blank)"
                  value={draft.endDate ?? ''}
                  onChangeText={(endDate) => setDraft((d) => ({ ...d, endDate: endDate || null }))}
                  autoCapitalize="none"
                  placeholder="2024-05"
                />
              </View>
            </View>
            <FormField
              label="Notes / Coursework (Optional)"
              value={draft.summary ?? ''}
              onChangeText={(summary) => setDraft((d) => ({ ...d, summary: summary || null }))}
              multiline
              minLines={3}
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
                  Alert.alert('Delete Education Entry?', 'This cannot be undone.', [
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
        title="Order Education"
        items={items.map((d) => ({
          id: d.id,
          title: d.draft.qualification || 'Qualification',
          subtitle: d.draft.institution,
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
