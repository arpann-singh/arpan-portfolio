import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminSession } from '@/hooks/use-admin-session';
import { useSingletonDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import { moveItemInArray } from '@/services/cms-helpers';
import { SITE_ROUTES, type SiteRoute } from '@/services/contracts';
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
  FormField,
  ScreenScaffold,
  SegmentPicker,
  SwitchRow,
  ValidationBanner,
} from '@/components/ui/FormControls';

export default function NavigationEditorScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, chrome, space } = useCmsTheme();
  const session = useAdminSession();
  const isOwner = session.status === 'authorized' && session.isOwner;

  const editor = useSingletonDocumentEditor('navigation');
  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading navigation…" />;
  }

  const { draft, updateField } = editor;

  return (
    <ScreenScaffold
      title="Header Navigation"
      subtitle="CONTROLS: TOP HEADER NAVBAR, LOGO, MENU LINKS & CTA BUTTON"
      onBack={requestLeave}
      refreshing={editor.isRefetching}
      onRefresh={editor.refetch}
      rightSlot={
        <StatusPill status={editor.status} hasUnpublishedChanges={editor.hasUnpublishedChanges} />
      }
      footerSlot={
        <EditorFooterBar
          isDirty={editor.isDirty}
          status={editor.status}
          readOnly={!isOwner}
          savingDraft={editor.savingDraft}
          publishing={editor.publishing}
          publishReadiness={editor.publishReadiness}
          revisions={editor.revisions}
          onOpenRevisions={editor.requestRevisions}
          onSaveDraft={() => void editor.saveDraft()}
          onPublish={(note) => void editor.publish(note)}
          onPreview={() => void editor.previewPath('/')}
          onRevertToRevision={(rev) => void editor.revertToRevision(rev)}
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
          Controls the sticky/floating top navigation bar, text brand logo, menu routes (Work,
          About, Journal, Contact), and primary "Let’s Talk" CTA button displayed on every public page.
        </BodyText>
      </SurfaceCard>

      {editor.lastError && editor.lastError.issues.length > 0 ? (
        <ValidationBanner
          title={editor.lastError.title}
          message={editor.lastError.message}
          issues={editor.lastError.issues}
        />
      ) : null}

      <SurfaceCard style={{ gap: space[3] }}>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <SectionTitle>Menu Items</SectionTitle>
          {isOwner ? (
            <CmsButton
              label="Add Item"
              compact
              variant="outline"
              icon={<Plus size={15} color={colors.textPrimary} />}
              onPress={() =>
                updateField((d) => ({
                  ...d,
                  items: [
                    ...d.items,
                    {
                      id: `nav-${Date.now().toString(36)}`,
                      label: 'New Link',
                      target: { kind: 'route', route: '/work' },
                      visible: true,
                    },
                  ],
                }))
              }
            />
          ) : null}
        </View>

        {draft.items.map((item, idx) => (
          <SurfaceCard key={item.id} elevated style={{ gap: space[2] }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <MonoLabel color={colors.accent}>#{idx + 1}</MonoLabel>
              {isOwner ? (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    disabled={idx === 0}
                    onPress={() =>
                      updateField((d) => ({
                        ...d,
                        items: moveItemInArray(d.items, idx, idx - 1),
                      }))
                    }
                    style={{ padding: 6, opacity: idx === 0 ? 0.35 : 1 }}
                  >
                    <ArrowUp size={16} color={colors.textPrimary} />
                  </Pressable>
                  <Pressable
                    disabled={idx === draft.items.length - 1}
                    onPress={() =>
                      updateField((d) => ({
                        ...d,
                        items: moveItemInArray(d.items, idx, idx + 1),
                      }))
                    }
                    style={{ padding: 6, opacity: idx === draft.items.length - 1 ? 0.35 : 1 }}
                  >
                    <ArrowDown size={16} color={colors.textPrimary} />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      updateField((d) => ({
                        ...d,
                        items: d.items.filter((_, i) => i !== idx),
                      }))
                    }
                    style={{ padding: 6 }}
                  >
                    <Trash2 size={16} color={chrome.statusDanger} />
                  </Pressable>
                </View>
              ) : null}
            </View>

            <FormField
              label="Label"
              value={item.label}
              editable={isOwner}
              onChangeText={(label) =>
                updateField((d) => ({
                  ...d,
                  items: d.items.map((x, i) => (i === idx ? { ...x, label } : x)),
                }))
              }
            />

            <SegmentPicker<'route' | 'external'>
              label="Destination Type"
              disabled={!isOwner}
              options={[
                { value: 'route', label: 'Internal Route' },
                { value: 'external', label: 'External URL' },
              ]}
              value={item.target.kind}
              onChange={(kind) =>
                updateField((d) => ({
                  ...d,
                  items: d.items.map((x, i) =>
                    i === idx
                      ? {
                          ...x,
                          target:
                            kind === 'route'
                              ? { kind: 'route', route: '/work' }
                              : { kind: 'external', url: 'https://' },
                        }
                      : x,
                  ),
                }))
              }
            />

            {item.target.kind === 'route' ? (
              <SegmentPicker<SiteRoute>
                label="Site Route"
                disabled={!isOwner}
                options={SITE_ROUTES.map((r) => ({ value: r, label: r }))}
                value={item.target.route}
                onChange={(route) =>
                  updateField((d) => ({
                    ...d,
                    items: d.items.map((x, i) =>
                      i === idx ? { ...x, target: { kind: 'route', route } } : x,
                    ),
                  }))
                }
              />
            ) : (
              <FormField
                label="External HTTPS URL"
                value={item.target.url}
                editable={isOwner}
                autoCapitalize="none"
                keyboardType="url"
                onChangeText={(url) =>
                  updateField((d) => ({
                    ...d,
                    items: d.items.map((x, i) =>
                      i === idx ? { ...x, target: { kind: 'external', url } } : x,
                    ),
                  }))
                }
              />
            )}

            <SwitchRow
              label="Visible in Header"
              disabled={!isOwner}
              value={item.visible}
              onValueChange={(visible) =>
                updateField((d) => ({
                  ...d,
                  items: d.items.map((x, i) => (i === idx ? { ...x, visible } : x)),
                }))
              }
            />
          </SurfaceCard>
        ))}
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Header Call-to-Action</SectionTitle>
        <SwitchRow
          label="Show Primary Header CTA"
          disabled={!isOwner}
          value={draft.cta !== null}
          onValueChange={(enabled) =>
            updateField((d) => ({
              ...d,
              cta: enabled ? { label: 'Contact', route: '/contact' } : null,
            }))
          }
        />
        {draft.cta ? (
          <>
            <FormField
              label="CTA Label"
              value={draft.cta.label}
              editable={isOwner}
              onChangeText={(label) =>
                updateField((d) => ({
                  ...d,
                  cta: d.cta ? { ...d.cta, label } : null,
                }))
              }
            />
            <SegmentPicker<SiteRoute>
              label="CTA Route"
              disabled={!isOwner}
              options={SITE_ROUTES.map((r) => ({ value: r, label: r }))}
              value={draft.cta.route}
              onChange={(route) =>
                updateField((d) => ({
                  ...d,
                  cta: d.cta ? { ...d.cta, route } : null,
                }))
              }
            />
          </>
        ) : null}
      </SurfaceCard>
    </ScreenScaffold>
  );
}
