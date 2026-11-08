import React, { useState } from 'react';
import { Alert, FlatList, Modal, View } from 'react-native';
import {
  Archive,
  Eye,
  History,
  MoreHorizontal,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { formatRelativeTimestamp, type PublishReadiness } from '@/services/cms-helpers';
import type { ContentStatus, RevisionDocument } from '@/services/contracts';
import { BodyText, CmsButton, MonoLabel, SectionTitle, SurfaceCard } from './CmsPrimitives';
import { FormField, ValidationBanner } from './FormControls';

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
  const { colors, chrome, radius, space } = useCmsTheme();
  const [publishSheetOpen, setPublishSheetOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [publishNote, setPublishNote] = useState('');

  if (readOnly) {
    return (
      <View
        style={{
          padding: space[3],
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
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
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[2],
        }}
      >
        <CmsButton
          label={isNew ? 'Create Draft' : isDirty ? 'Save Draft *' : 'Saved'}
          variant={isDirty || isNew ? 'solid' : 'outline'}
          loading={savingDraft}
          onPress={onSaveDraft}
          style={{ flex: 1 }}
        />

        {!isNew && onPreview ? (
          <CmsButton
            label="Preview"
            variant="outline"
            compact
            onPress={onPreview}
            icon={<Eye size={16} color={colors.textPrimary} />}
          />
        ) : null}

        {!isNew && onPublish ? (
          <CmsButton
            label="Publish"
            variant="solid"
            loading={publishing}
            onPress={() => setPublishSheetOpen(true)}
            icon={<Send size={15} color={colors.background} />}
          />
        ) : null}

        {!isNew && (onUnpublish || onArchive || onRestore || onDelete || onRevertToRevision) ? (
          <CmsButton
            label=""
            variant="outline"
            compact
            onPress={() => setMoreSheetOpen(true)}
            icon={<MoreHorizontal size={18} color={colors.textPrimary} />}
          />
        ) : null}
      </View>

      {/* Publish Confirmation & Readiness Modal */}
      <Modal
        visible={publishSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPublishSheetOpen(false)}
      >
        <View
          style={{ flex: 1, backgroundColor: chrome.backdropScrim, justifyContent: 'flex-end' }}
        >
          <View
            style={{
              backgroundColor: colors.background,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              padding: space[4],
              gap: space[3],
              borderTopWidth: 1,
              borderColor: colors.border,
            }}
          >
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

            <View style={{ flexDirection: 'row', gap: space[2] }}>
              <CmsButton
                label="Cancel"
                variant="outline"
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

      {/* More Lifecycle Actions Modal */}
      <Modal
        visible={moreSheetOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setMoreSheetOpen(false)}
      >
        <View
          style={{ flex: 1, backgroundColor: chrome.backdropScrim, justifyContent: 'flex-end' }}
        >
          <View
            style={{
              backgroundColor: colors.background,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              padding: space[4],
              gap: space[2],
              borderTopWidth: 1,
              borderColor: colors.border,
            }}
          >
            <SectionTitle>Document Lifecycle</SectionTitle>

            {onRevertToRevision ? (
              <CmsButton
                label="Revision History & Revert"
                variant="outline"
                icon={<History size={16} color={colors.textPrimary} />}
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
                icon={<RotateCcw size={16} color={colors.textPrimary} />}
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
                icon={<Archive size={16} color={colors.textPrimary} />}
                onPress={() => {
                  setMoreSheetOpen(false);
                  onArchive();
                }}
              />
            ) : null}

            {status === 'archived' && onRestore ? (
              <CmsButton
                label="Restore to Draft"
                variant="outline"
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
                icon={<Trash2 size={16} color={colors.background} />}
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
        <View style={{ flex: 1, backgroundColor: colors.background, padding: space[4], gap: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: space[4],
            }}
          >
            <SectionTitle>Published Revisions</SectionTitle>
            <CmsButton
              label="Close"
              compact
              variant="outline"
              onPress={() => setRevisionsOpen(false)}
            />
          </View>
          <FlatList
            data={revisions as RevisionDocument<unknown>[]}
            keyExtractor={(item) => String(item.revision)}
            contentContainerStyle={{ gap: space[3], paddingBottom: space[8] }}
            ListEmptyComponent={
              <BodyText muted>No published revisions have been recorded yet.</BodyText>
            }
            renderItem={({ item }) => (
              <SurfaceCard style={{ gap: space[2] }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <MonoLabel color={colors.accent}>Revision #{item.revision}</MonoLabel>
                  <MonoLabel>{formatRelativeTimestamp(item.publishedAt)}</MonoLabel>
                </View>
                <BodyText small muted>
                  {item.note ?? 'Published without revision note'}
                </BodyText>
                <CmsButton
                  label={`Restore Rev #${item.revision} into Draft`}
                  compact
                  variant="outline"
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
