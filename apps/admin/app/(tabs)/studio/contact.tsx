import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Mail, MessageSquare, ShieldCheck } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminSession } from '@/hooks/use-admin-session';
import { useSingletonDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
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
  SwitchRow,
  ValidationBanner,
} from '@/components/ui/FormControls';

export default function ContactAndFooterEditorScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, space } = useCmsTheme();
  const session = useAdminSession();
  const isOwner = session.status === 'authorized' && session.isOwner;

  const settingsEditor = useSingletonDocumentEditor('website_settings');
  const profileEditor = useSingletonDocumentEditor('profile');

  const isDirty = settingsEditor.isDirty || profileEditor.isDirty;
  const { requestLeave } = useUnsavedChangesGuard(isDirty, () => router.back());

  if (settingsEditor.isLoading || profileEditor.isLoading) {
    return <LoadingScreen label="Loading contact & footer configuration…" />;
  }

  const { draft: settingsDraft, updateField: updateSettings } = settingsEditor;
  const { draft: profileDraft, updateField: updateProfile } = profileEditor;

  const handleSaveDraft = async () => {
    if (settingsEditor.isDirty) await settingsEditor.saveDraft();
    if (profileEditor.isDirty) await profileEditor.saveDraft();
  };

  const handlePublish = async (note: string | null) => {
    if (settingsEditor.isDirty || settingsEditor.hasUnpublishedChanges) {
      await settingsEditor.publish(note);
    }
    if (profileEditor.isDirty || profileEditor.hasUnpublishedChanges) {
      await profileEditor.publish(note);
    }
  };

  return (
    <ScreenScaffold
      title="Contact & Footer"
      subtitle="CONTROLS: /contact FORM, INQUIRIES & GLOBAL FOOTER COLOPHON"
      onBack={requestLeave}
      refreshing={settingsEditor.isRefetching || profileEditor.isRefetching}
      onRefresh={() => {
        void settingsEditor.refetch();
        void profileEditor.refetch();
      }}
      rightSlot={
        <StatusPill
          status={settingsEditor.status}
          hasUnpublishedChanges={settingsEditor.hasUnpublishedChanges || profileEditor.hasUnpublishedChanges}
        />
      }
      footerSlot={
        <EditorFooterBar
          isDirty={isDirty}
          status={settingsEditor.status}
          readOnly={!isOwner}
          savingDraft={settingsEditor.savingDraft || profileEditor.savingDraft}
          publishing={settingsEditor.publishing || profileEditor.publishing}
          publishReadiness={settingsEditor.publishReadiness}
          revisions={settingsEditor.revisions}
          onOpenRevisions={settingsEditor.requestRevisions}
          onSaveDraft={() => void handleSaveDraft()}
          onPublish={(note) => void handlePublish(note)}
          onPreview={() => void settingsEditor.previewPath('/contact')}
          onRevertToRevision={(rev) => void settingsEditor.revertToRevision(rev)}
        />
      }
    >
      {/* Scope Guide Banner */}
      <SurfaceCard
        style={{
          gap: space[2],
          borderLeftWidth: 3,
          borderLeftColor: colors.accent,
        }}
      >
        <MonoLabel color={colors.accent}>PUBLIC ELEMENT MAPPING</MonoLabel>
        <BodyText small muted>
          Every field on this screen directly manages what visitors see on the Contact page (`/contact`),
          the contact form availability, and the global colophon at the bottom of every page.
        </BodyText>
      </SurfaceCard>

      {settingsEditor.lastError && settingsEditor.lastError.issues.length > 0 ? (
        <ValidationBanner
          title={settingsEditor.lastError.title}
          message={settingsEditor.lastError.message}
          issues={settingsEditor.lastError.issues}
        />
      ) : null}

      {/* Quick Jump to Inbound Messages */}
      <SurfaceCard
        elevated
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: space[3],
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <MonoLabel color={colors.accent}>INBOX TELEMETRY</MonoLabel>
          <SectionTitle>Inbound Client Inquiries</SectionTitle>
          <BodyText small muted>
            Review and respond to client messages submitted through the website contact form.
          </BodyText>
        </View>
        <CmsButton
          label="Open Inbox"
          variant="outline"
          compact
          icon={<MessageSquare size={15} color={colors.textPrimary} />}
          onPress={() => router.push('/(tabs)/inbox')}
        />
      </SurfaceCard>

      {/* Contact Form Settings */}
      <SurfaceCard style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accentSecondary}>PAGE: /contact</MonoLabel>
          <SectionTitle>Public Contact Form</SectionTitle>
          <BodyText small muted>
            Configure headline, collaboration invitation, and expected response time.
          </BodyText>
        </View>

        <SwitchRow
          label="Enable Public Contact Form"
          description="When disabled, visitors are guided to reach out directly via your email address."
          disabled={!isOwner}
          value={settingsDraft.contact.formEnabled}
          onValueChange={(formEnabled) =>
            updateSettings((d) => ({ ...d, contact: { ...d.contact, formEnabled } }))
          }
        />

        <FormField
          label="Contact Display Headline *"
          value={settingsDraft.contact.headline}
          editable={isOwner}
          onChangeText={(headline) =>
            updateSettings((d) => ({ ...d, contact: { ...d.contact, headline } }))
          }
          placeholder="e.g. Let's initiate a new project together."
        />

        <FormField
          label="Collaboration Invitation Note *"
          value={settingsDraft.contact.collaborationCta}
          editable={isOwner}
          multiline
          minLines={3}
          onChangeText={(collaborationCta) =>
            updateSettings((d) => ({ ...d, contact: { ...d.contact, collaborationCta } }))
          }
          placeholder="e.g. Available for brand design, interactive systems & design direction worldwide."
        />

        <FormField
          label="Response Time Guarantee (Optional)"
          value={settingsDraft.contact.responseTimeNote ?? ''}
          editable={isOwner}
          onChangeText={(note) =>
            updateSettings((d) => ({
              ...d,
              contact: { ...d.contact, responseTimeNote: note.trim() || null },
            }))
          }
          placeholder="e.g. Inquiries typically receive a response within 24–48 hours."
        />
      </SurfaceCard>

      {/* Direct Contact & Studio Location */}
      <SurfaceCard style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accentSecondary}>DIRECT CHANNELS</MonoLabel>
          <SectionTitle>Direct Email & Studio Base</SectionTitle>
          <BodyText small muted>
            Surfaced in the header, footer colophon, and contact page side panel.
          </BodyText>
        </View>

        <FormField
          label="Studio Public Email *"
          value={profileDraft.publicEmail ?? ''}
          editable={isOwner}
          keyboardType="email-address"
          autoCapitalize="none"
          onChangeText={(email) =>
            updateProfile((d) => ({ ...d, publicEmail: email.trim() || null }))
          }
          placeholder="e.g. studio@example.com"
        />

        <FormField
          label="Studio Base & Location *"
          value={profileDraft.location ?? ''}
          editable={isOwner}
          onChangeText={(loc) =>
            updateProfile((d) => ({ ...d, location: loc.trim() || null }))
          }
          placeholder="e.g. NEW DELHI · GLOBAL"
        />
      </SurfaceCard>

      {/* Global Footer & Colophon */}
      <SurfaceCard style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accentSecondary}>GLOBAL: ALL PAGES</MonoLabel>
          <SectionTitle>Site Footer & Colophon</SectionTitle>
          <BodyText small muted>
            Controls the bottom signature bar rendered on every page of your public portfolio.
          </BodyText>
        </View>

        <FormField
          label="Footer Studio Philosophy Statement *"
          value={settingsDraft.footer.statement}
          editable={isOwner}
          multiline
          minLines={2}
          onChangeText={(statement) =>
            updateSettings((d) => ({ ...d, footer: { ...d.footer, statement } }))
          }
          placeholder="e.g. Dedicated to timeless typography, architectural rigor & digital craft."
        />

        <FormField
          label="Copyright Owner / Studio Moniker *"
          value={settingsDraft.footer.copyrightName}
          editable={isOwner}
          onChangeText={(copyrightName) =>
            updateSettings((d) => ({ ...d, footer: { ...d.footer, copyrightName } }))
          }
          placeholder="e.g. Digital Creative Studio"
        />

        <FormField
          label="Colophon & Typeset Note (Optional)"
          value={settingsDraft.footer.colophon ?? ''}
          editable={isOwner}
          onChangeText={(colophon) =>
            updateSettings((d) => ({
              ...d,
              footer: { ...d.footer, colophon: colophon.trim() || null },
            }))
          }
          placeholder="e.g. Typeset in Syne & Instrument Serif. Built with Next.js & React Native."
        />

        <SwitchRow
          label="Show Social Links in Footer"
          description="Displays your configured social media icons in the bottom footer row."
          disabled={!isOwner}
          value={settingsDraft.footer.showSocialLinks}
          onValueChange={(showSocialLinks) =>
            updateSettings((d) => ({ ...d, footer: { ...d.footer, showSocialLinks } }))
          }
        />
      </SurfaceCard>
    </ScreenScaffold>
  );
}
