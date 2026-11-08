import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useSingletonDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import {
  AVAILABILITY_STATUSES,
  SOCIAL_PLATFORMS,
  type AvailabilityStatus,
  type SocialPlatform,
} from '@/services/contracts';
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
  SwitchRow,
  ValidationBanner,
} from '@/components/ui/FormControls';
import { ImageFieldPicker } from '@/components/ui/ImageFieldPicker';

export default function ProfileEditorScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, chrome, space } = useCmsTheme();
  const editor = useSingletonDocumentEditor('profile');
  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading studio profile…" />;
  }

  const { draft, updateField } = editor;

  return (
    <ScreenScaffold
      title="Personal Bio & Profile"
      subtitle="CONTROLS: /about BIO, PORTRAIT, PHILOSOPHY QUOTE & SOCIAL LINKS"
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
          savingDraft={editor.savingDraft}
          publishing={editor.publishing}
          publishReadiness={editor.publishReadiness}
          revisions={editor.revisions}
          onOpenRevisions={editor.requestRevisions}
          onSaveDraft={() => void editor.saveDraft()}
          onPublish={(note) => void editor.publish(note)}
          onPreview={() => void editor.previewPath('/about')}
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
          Controls the personal bio on `/about`, your hero avatar portrait, philosophy statement, availability status, and social link buttons.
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
        <SectionTitle>Core Identity</SectionTitle>
        <FormField
          label="Display Name *"
          value={draft.displayName}
          onChangeText={(displayName) => updateField((d) => ({ ...d, displayName }))}
          placeholder="Your full name or studio moniker"
        />
        <FormField
          label="Role / Multidisciplinary Title *"
          value={draft.roleTitle}
          onChangeText={(roleTitle) => updateField((d) => ({ ...d, roleTitle }))}
          placeholder="UI/UX Designer, Graphic Designer & Creative Developer"
        />
        <FormField
          label="Location (Optional)"
          value={draft.location ?? ''}
          onChangeText={(location) => updateField((d) => ({ ...d, location: location || null }))}
          placeholder="e.g. Bengaluru / Remote"
        />
        <ImageFieldPicker
          label="Studio Portrait (Optional)"
          value={draft.portrait}
          onChange={(portrait) => updateField((d) => ({ ...d, portrait }))}
          category="profile"
        />
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Biography & Philosophy</SectionTitle>
        <FormField
          label="Short Bio (Homepage & Cards) *"
          value={draft.shortBio}
          onChangeText={(shortBio) => updateField((d) => ({ ...d, shortBio }))}
          multiline
          minLines={3}
        />
        <FormField
          label="Extended Introduction (About Page) *"
          value={draft.introduction}
          onChangeText={(introduction) => updateField((d) => ({ ...d, introduction }))}
          multiline
          minLines={5}
        />
        <FormField
          label="Design Philosophy (Optional)"
          value={draft.philosophy ?? ''}
          onChangeText={(philosophy) =>
            updateField((d) => ({ ...d, philosophy: philosophy || null }))
          }
          multiline
          minLines={4}
        />
        <FormField
          label="Professional Identity Statement (Optional)"
          value={draft.professionalIdentity ?? ''}
          onChangeText={(professionalIdentity) =>
            updateField((d) => ({ ...d, professionalIdentity: professionalIdentity || null }))
          }
          multiline
          minLines={3}
        />
        <ChipsInputField
          label="Creative Interests"
          items={draft.interests}
          onChange={(interests) => updateField((d) => ({ ...d, interests }))}
          placeholder="Swiss Typography, Generative Shaders…"
        />
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Availability, Contact & Resume</SectionTitle>
        <SegmentPicker<AvailabilityStatus>
          label="Availability Status"
          options={AVAILABILITY_STATUSES.map((s) => ({ value: s, label: s.toUpperCase() }))}
          value={draft.availability.status}
          onChange={(status) =>
            updateField((d) => ({ ...d, availability: { ...d.availability, status } }))
          }
        />
        <FormField
          label="Availability Note (Optional)"
          value={draft.availability.message ?? ''}
          onChangeText={(message) =>
            updateField((d) => ({
              ...d,
              availability: { ...d.availability, message: message || null },
            }))
          }
          placeholder="e.g. Booking select Q3 collaborations"
        />
        <FormField
          label="Public Contact Email (Optional)"
          value={draft.publicEmail ?? ''}
          onChangeText={(publicEmail) =>
            updateField((d) => ({ ...d, publicEmail: publicEmail || null }))
          }
          keyboardType="email-address"
          autoCapitalize="none"
          helperText="Leave empty if you prefer visitors to use the protected Contact Form only."
        />
        <FormField
          label="Resume / CV HTTPS URL (Optional)"
          value={draft.resumeUrl ?? ''}
          onChangeText={(resumeUrl) => updateField((d) => ({ ...d, resumeUrl: resumeUrl || null }))}
          keyboardType="url"
          autoCapitalize="none"
          placeholder="https://…"
        />
      </SurfaceCard>

      <SurfaceCard style={{ gap: space[3] }}>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <SectionTitle>Social & Portfolio Links</SectionTitle>
          <CmsButton
            label="Add Link"
            compact
            variant="outline"
            icon={<Plus size={15} color={colors.textPrimary} />}
            onPress={() =>
              updateField((d) => ({
                ...d,
                socialLinks: [
                  ...d.socialLinks,
                  {
                    id: `soc-${Date.now().toString(36)}`,
                    platform: 'github',
                    label: 'GitHub',
                    url: '',
                    visible: true,
                  },
                ],
              }))
            }
          />
        </View>

        {draft.socialLinks.map((link, idx) => (
          <SurfaceCard key={link.id} elevated style={{ gap: space[2] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <MonoLabel>Social #{idx + 1}</MonoLabel>
              <Pressable
                onPress={() =>
                  updateField((d) => ({
                    ...d,
                    socialLinks: d.socialLinks.filter((_, i) => i !== idx),
                  }))
                }
              >
                <Trash2 size={16} color={chrome.statusDanger} />
              </Pressable>
            </View>
            <SegmentPicker<SocialPlatform>
              label="Platform"
              options={SOCIAL_PLATFORMS.map((p) => ({ value: p, label: p }))}
              value={link.platform}
              onChange={(platform) =>
                updateField((d) => ({
                  ...d,
                  socialLinks: d.socialLinks.map((l, i) => (i === idx ? { ...l, platform } : l)),
                }))
              }
            />
            <FormField
              label="Display Label"
              value={link.label}
              onChangeText={(label) =>
                updateField((d) => ({
                  ...d,
                  socialLinks: d.socialLinks.map((l, i) => (i === idx ? { ...l, label } : l)),
                }))
              }
            />
            <FormField
              label="HTTPS URL"
              value={link.url}
              onChangeText={(url) =>
                updateField((d) => ({
                  ...d,
                  socialLinks: d.socialLinks.map((l, i) => (i === idx ? { ...l, url } : l)),
                }))
              }
              autoCapitalize="none"
              keyboardType="url"
            />
            <SwitchRow
              label="Visible Publicly"
              value={link.visible}
              onValueChange={(visible) =>
                updateField((d) => ({
                  ...d,
                  socialLinks: d.socialLinks.map((l, i) => (i === idx ? { ...l, visible } : l)),
                }))
              }
            />
          </SurfaceCard>
        ))}
      </SurfaceCard>
    </ScreenScaffold>
  );
}
