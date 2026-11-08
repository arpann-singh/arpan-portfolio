import React, { useState } from 'react';
import { Alert, Modal, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUpDown, Plus } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useCollectionListQuery, useCollectionMutations } from '@/hooks/use-admin-queries';
import { checkContentPublishReadiness, classifyApiError } from '@/services/cms-helpers';
import {
  createEmptyContentDraft,
  EMPLOYMENT_TYPES,
  type EmploymentType,
  type ExperienceContent,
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
import {
  ChipsInputField,
  FormField,
  ScreenScaffold,
  SegmentPicker,
  ValidationBanner,
} from '@/components/ui/FormControls';
import { ReorderModal } from '@/components/ui/ReorderModal';

export default function ExperienceManagerScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, space } = useCmsTheme();
  const listQuery = useCollectionListQuery('experience', {
    limit: 50,
    sort: 'sortOrder',
    direction: 'asc',
  });
  const mutations = useCollectionMutations('experience');

  const [editingDoc, setEditingDoc] = useState<PublishableDocument<ExperienceContent> | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState<ExperienceContent>(() =>
    createEmptyContentDraft('experience'),
  );
  const [reorderOpen, setReorderOpen] = useState(false);

  const items = listQuery.data?.items ?? [];

  const openCreate = () => {
    setEditingDoc(null);
    setDraft(createEmptyContentDraft('experience'));
    setIsCreating(true);
  };

  const openEdit = (doc: PublishableDocument<ExperienceContent>) => {
    setIsCreating(false);
    setEditingDoc(doc);
    setDraft(doc.draft);
  };

  const closeModal = () => {
    setIsCreating(false);
    setEditingDoc(null);
  };

  const readiness = checkContentPublishReadiness('experience', draft);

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
      title="Career Experience"
      subtitle="CONTROLS: /about CAREER & WORK HISTORY TIMELINE"
      onBack={() => router.back()}
      refreshing={listQuery.isRefetching}
      onRefresh={() => void listQuery.refetch()}
      rightSlot={
        <CmsButton
          label="Add Role"
          compact
          icon={<Plus size={15} color={colors.background} />}
          onPress={openCreate}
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
          Controls the work history timeline cards on `/about` (company name, role title, dates,
          responsibilities, and key project deliverables).
        </BodyText>
      </SurfaceCard>
      {items.length > 1 ? (
        <CmsButton
          label="Reorder Timeline"
          variant="outline"
          compact
          icon={<ArrowUpDown size={15} color={colors.textPrimary} />}
          onPress={() => setReorderOpen(true)}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow="Experience"
          title="No Roles Added Yet"
          description="Add studio positions, freelance engagements, or internships with accurate dates."
          actionLabel="Add First Role"
          onAction={openCreate}
        />
      ) : (
        items.map((doc) => (
          <SurfaceCard key={doc.id} onPress={() => openEdit(doc)} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <StatusPill status={doc.status} hasUnpublishedChanges={doc.hasUnpublishedChanges} />
              <MonoLabel>
                {doc.draft.startDate} — {doc.draft.endDate ?? 'Present'}
              </MonoLabel>
            </View>
            <SectionTitle>{doc.draft.role || 'Untitled Role'}</SectionTitle>
            <BodyText small muted>
              {doc.draft.organization || 'Organization'}
              {doc.draft.location ? ` • ${doc.draft.location}` : ''}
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
            <SectionTitle>{isCreating ? 'Add Experience' : 'Edit Experience'}</SectionTitle>
            <CmsButton label="Close" compact variant="outline" onPress={closeModal} />
          </View>

          <ScrollView
            contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: space[10] }}
          >
            {!readiness.ready ? (
              <ValidationBanner title="Publish Checklist" issues={readiness.issues} />
            ) : null}

            <FormField
              label="Role Title *"
              value={draft.role}
              onChangeText={(role) => setDraft((d) => ({ ...d, role }))}
              placeholder="Senior Product Designer"
            />
            <FormField
              label="Organization / Studio *"
              value={draft.organization}
              onChangeText={(organization) => setDraft((d) => ({ ...d, organization }))}
            />
            <FormField
              label="Organization HTTPS URL (Optional)"
              value={draft.organizationUrl ?? ''}
              onChangeText={(organizationUrl) =>
                setDraft((d) => ({ ...d, organizationUrl: organizationUrl || null }))
              }
              autoCapitalize="none"
              keyboardType="url"
            />
            <FormField
              label="Location (Optional)"
              value={draft.location ?? ''}
              onChangeText={(location) => setDraft((d) => ({ ...d, location: location || null }))}
            />
            <SegmentPicker<string>
              label="Employment Type"
              options={[
                { value: '__none__', label: 'Unspecified' },
                ...EMPLOYMENT_TYPES.map((t) => ({ value: t, label: t })),
              ]}
              value={draft.employmentType ?? '__none__'}
              onChange={(val) =>
                setDraft((d) => ({
                  ...d,
                  employmentType: val === '__none__' ? null : (val as EmploymentType),
                }))
              }
            />
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              <View style={{ flex: 1 }}>
                <FormField
                  label="Start (YYYY-MM) *"
                  value={draft.startDate}
                  onChangeText={(startDate) => setDraft((d) => ({ ...d, startDate }))}
                  autoCapitalize="none"
                  placeholder="2024-06"
                />
              </View>
              <View style={{ flex: 1 }}>
                <FormField
                  label="End (Blank = Present)"
                  value={draft.endDate ?? ''}
                  onChangeText={(endDate) => setDraft((d) => ({ ...d, endDate: endDate || null }))}
                  autoCapitalize="none"
                  placeholder="2026-02"
                />
              </View>
            </View>
            <FormField
              label="Summary"
              value={draft.summary ?? ''}
              onChangeText={(summary) => setDraft((d) => ({ ...d, summary: summary || null }))}
              multiline
              minLines={3}
            />
            <ChipsInputField
              label="Highlights"
              items={draft.highlights}
              onChange={(highlights) => setDraft((d) => ({ ...d, highlights }))}
              placeholder="Add concise factual contribution…"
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
                  Alert.alert('Delete Experience Entry?', 'This cannot be undone.', [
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
        title="Order Experience"
        items={items.map((d) => ({
          id: d.id,
          title: d.draft.role || 'Untitled Role',
          subtitle: d.draft.organization,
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
