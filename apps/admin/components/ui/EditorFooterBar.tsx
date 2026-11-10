import React, { useState } from 'react';
import { Alert, FlatList, Modal, Text, View } from 'react-native';
import {
  Archive,
  Eye,
  History,
  MoreHorizontal,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { formatRelativeTimestamp, type PublishReadiness } from '@/services/cms-helpers';
import type { ContentStatus, RevisionDocument } from '@/services/contracts';
import {
  BodyText,
  CmsButton,
  IconButton,
  MonoLabel,
  SectionTitle,
  SurfaceCard,
} from './CmsPrimitives';
import { FormField, ValidationBanner } from './FormControls';

function BottomSheetHandle(): React.JSX.Element {
  const { md } = useCmsTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 6 }}>
      <View
        style={{
          width: 36,
          height: 4,
          borderRadius: 2,
          backgroundColor: md.outlineVariant,
        }}
      />
    </View>
  );
}

export function EditorFooterBar({
  isNew = false,
  isDirty,
  status = 'draft',
  savingDraft = false,
  publishing = false,
  readOnly = false,
  publishReadiness,
  revisions = [],
  onSaveDraft,
  onPublish,
  onPreview,
  onUnpublish,
  onArchive,
  onRestore,
  onDelete,
  onRevertToRevision,
  onOpenRevisions,
}: {
  isNew?: boolean | undefined;
  isDirty: boolean;
  status?: ContentStatus | undefined;
  savingDraft?: boolean | undefined;
  publishing?: boolean | undefined;
  readOnly?: boolean | undefined;
  publishReadiness?: PublishReadiness | undefined;
  revisions?: readonly RevisionDocument<unknown>[] | undefined;
  onSaveDraft: () => void;
  onPublish?: ((note: string | null) => void) | undefined;
  onPreview?: (() => void) | undefined;
  onUnpublish?: (() => void) | undefined;
  onArchive?: (() => void) | undefined;
  onRestore?: (() => void) | undefined;
  onDelete?: (() => void) | undefined;
  onRevertToRevision?: ((revision: number) => void) | undefined;
  onOpenRevisions?: (() => void) | undefined;
}): React.JSX.Element {
  const { md, shape, space, type } = useCmsTheme();
  const [publishSheetOpen, setPublishSheetOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [publishNote, setPublishNote] = useState('');

  if (readOnly) {
    return (
      <View
        style={{
          padding: space[3],
          backgroundColor: md.surfaceContainer,
          borderTopWidth: 1,
          borderTopColor: md.outlineVariant,
        }}
      >
        <MonoLabel>Read-Only View — Owner role is required to modify global settings.</MonoLabel>
      </View>
    );
  }

  return (
    <>
      <View
        style={{
          paddingHorizontal: space[4],
          paddingVertical: space[3],
          backgroundColor: md.surfaceContainer,
          borderTopWidth: 1,
          borderTopColor: md.outlineVariant,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[2],
        }}
      >
        <CmsButton
          label={isNew ? 'Create Draft' : isDirty ? 'Save Draft •' : 'Saved'}
          variant={isDirty || isNew ? 'tonal' : 'outline'}
          loading={savingDraft}
          onPress={onSaveDraft}
          style={{ flex: 1 }}
        />

        {!isNew && onPreview ? (
          <IconButton
            icon={<Eye size={20} color={md.onSecondaryContainer} />}
            variant="tonal"
            size={48}
            accessibilityLabel="Preview draft"
            onPress={onPreview}
          />
        ) : null}

        {!isNew && onPublish ? (
          <CmsButton
            label="Publish"
            variant="solid"
            loading={publishing}
            onPress={() => setPublishSheetOpen(true)}
            icon={<Send size={15} color={md.onPrimary} />}
          />
        ) : null}

        {!isNew && (onUnpublish || onArchive || onRestore || onDelete || onRevertToRevision) ? (
          <IconButton
            icon={<MoreHorizontal size={20} color={md.onSurfaceVariant} />}
            variant="outlined"
            size={48}
            accessibilityLabel="More lifecycle actions"
            onPress={() => setMoreSheetOpen(true)}
          />
        ) : null}
      </View>

      {/* Publish Confirmation & Readiness Sheet */}
      <Modal
        visible={publishSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPublishSheetOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: md.scrim, justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: md.surfaceContainerLow,
              borderTopLeftRadius: shape.xl,
              borderTopRightRadius: shape.xl,
              paddingHorizontal: space[4],
              paddingTop: space[2],
              paddingBottom: space[6],
              gap: space[3],
            }}
          >
            <BottomSheetHandle />
            <SectionTitle>Publish to Live Portfolio</SectionTitle>
            {isDirty ? (
              <BodyText small muted>
                Tip: Unsaved local edits will be saved automatically before publishing.
              </BodyText>
            ) : null}

            {publishReadiness && !publishReadiness.ready ? (
              <ValidationBanner
                title="Publish Requirements Missing"
                message="Resolve these fields before publishing publicly:"
                issues={publishReadiness.issues}
              />
            ) : (
              <FormField
                label="Revision Note (Optional)"
                value={publishNote}
                onChangeText={setPublishNote}
                placeholder="e.g. Updated case study metrics and hero cover"
              />
            )}

            <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[1] }}>
              <CmsButton
                label="Cancel"
                variant="tonal"
                onPress={() => setPublishSheetOpen(false)}
                style={{ flex: 1 }}
              />
              <CmsButton
                label="Confirm Publish"
                disabled={Boolean(publishReadiness && !publishReadiness.ready)}
                loading={publishing}
                onPress={() => {
                  const note = publishNote.trim() || null;
                  setPublishSheetOpen(false);
                  setPublishNote('');
                  onPublish?.(note);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* More Lifecycle Actions Sheet */}
      <Modal
        visible={moreSheetOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setMoreSheetOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: md.scrim, justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: md.surfaceContainerLow,
              borderTopLeftRadius: shape.xl,
              borderTopRightRadius: shape.xl,
              paddingHorizontal: space[4],
              paddingTop: space[2],
              paddingBottom: space[6],
              gap: space[2],
            }}
          >
            <BottomSheetHandle />
            <Text style={{ ...type.titleLg, color: md.onSurface, marginBottom: space[1] }}>
              Document Lifecycle
            </Text>

            {onRevertToRevision ? (
              <CmsButton
                label="Revision History & Revert"
                variant="tonal"
                icon={<History size={16} color={md.onSecondaryContainer} />}
                onPress={() => {
                  setMoreSheetOpen(false);
                  onOpenRevisions?.();
                  setRevisionsOpen(true);
                }}
              />
            ) : null}

            {status === 'published' && onUnpublish ? (
              <CmsButton
                label="Unpublish (Hide from Public Site)"
                variant="outline"
                icon={<RotateCcw size={16} color={md.primary} />}
                onPress={() => {
                  setMoreSheetOpen(false);
                  Alert.alert(
                    'Unpublish from website?',
                    'Your working draft is preserved, and the public website cache will immediately remove this item.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Unpublish', style: 'destructive', onPress: onUnpublish },
                    ],
                  );
                }}
              />
            ) : null}

            {status !== 'archived' && onArchive ? (
              <CmsButton
                label="Archive Item"
                variant="outline"
                icon={<Archive size={16} color={md.primary} />}
                onPress={() => {
                  setMoreSheetOpen(false);
                  onArchive();
                }}
              />
            ) : null}

            {status === 'archived' && onRestore ? (
              <CmsButton
                label="Restore to Draft"
                variant="tonal"
                onPress={() => {
                  setMoreSheetOpen(false);
                  onRestore();
                }}
              />
            ) : null}

            {onDelete ? (
              <CmsButton
                label="Delete Permanently"
                variant="danger"
                icon={<Trash2 size={16} color={md.onError} />}
                onPress={() => {
                  setMoreSheetOpen(false);
                  Alert.alert(
                    'Delete permanently?',
                    'This removes the document and all revision snapshots from Cloud Firestore. This cannot be undone.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete Forever', style: 'destructive', onPress: onDelete },
                    ],
                  );
                }}
              />
            ) : null}

            <CmsButton
              label="Close"
              variant="ghost"
              onPress={() => setMoreSheetOpen(false)}
              style={{ marginTop: space[1] }}
            />
          </View>
        </View>
      </Modal>

      {/* Revisions History Modal */}
      <Modal
        visible={revisionsOpen}
        animationType="slide"
        onRequestClose={() => setRevisionsOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: md.surface }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: space[4],
              paddingTop: space[6],
              paddingBottom: space[3],
              backgroundColor: md.surfaceContainer,
            }}
          >
            <SectionTitle>Published Revisions</SectionTitle>
            <IconButton
              icon={<X size={20} color={md.onSurface} />}
              accessibilityLabel="Close revision history"
              onPress={() => setRevisionsOpen(false)}
            />
          </View>
          <FlatList
            data={revisions as RevisionDocument<unknown>[]}
            keyExtractor={(item) => String(item.revision)}
            contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: space[8] }}
            ListEmptyComponent={
              <BodyText muted>No published revisions have been recorded yet.</BodyText>
            }
            renderItem={({ item }) => (
              <SurfaceCard style={{ gap: space[2] }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <MonoLabel color={md.primary}>Revision #{item.revision}</MonoLabel>
                  <MonoLabel>{formatRelativeTimestamp(item.publishedAt)}</MonoLabel>
                </View>
                <BodyText small muted>
                  {item.note ?? 'Published without revision note'}
                </BodyText>
                <CmsButton
                  label={`Restore Rev #${item.revision} into Draft`}
                  compact
                  variant="tonal"
                  onPress={() => {
                    Alert.alert(
                      `Restore Revision #${item.revision}?`,
                      'This copies the snapshot back into your working draft. Your live published version remains unchanged until you publish again.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Restore Draft',
                          onPress: () => {
                            setRevisionsOpen(false);
                            onRevertToRevision?.(item.revision);
                          },
                        },
                      ],
                    );
                  }}
                />
              </SurfaceCard>
            )}
          />
        </View>
      </Modal>
    </>
  );
}
