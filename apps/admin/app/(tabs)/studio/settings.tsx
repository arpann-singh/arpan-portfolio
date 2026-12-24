import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDown, ArrowUp, Plus, RefreshCw, Trash2 } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { usePinLock } from '@/hooks/use-pin-lock';
import { useAdminSession } from '@/hooks/use-admin-session';
import { useSingletonDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import { moveItemInArray } from '@/services/cms-helpers';
import {
  ANIMATION_INTENSITIES,
  HERO_ANIMATION_PRESETS,
  HERO_VISUALS,
  PAGE_TRANSITION_PRESETS,
  REDUCED_MOTION_FALLBACKS,
  SITE_ROUTES,
  type AnimationIntensity,
  type HeroAnimationPreset,
  type HeroVisual,
  type PageTransitionPreset,
  type ReducedMotionFallback,
  type SiteRoute,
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
  FormField,
  ScreenScaffold,
  SegmentPicker,
  SwitchRow,
  ValidationBanner,
} from '@/components/ui/FormControls';
import { ImageFieldPicker } from '@/components/ui/ImageFieldPicker';

export default function WebsiteSettingsEditorScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, chrome, space } = useCmsTheme();
  const session = useAdminSession();
  const isOwner = session.status === 'authorized' && session.isOwner;

  const [syncing, setSyncing] = React.useState(false);
  const [syncReport, setSyncReport] = React.useState<any>(null);
  const [syncMessage, setSyncMessage] = React.useState<string | null>(null);
  const { pinEnabled, setPinEnabled, updatePin, lockNow } = usePinLock();
  const [nextPin, setNextPin] = React.useState('');
  const [pinStatus, setPinStatus] = React.useState<string | null>(null);

  const editor = useSingletonDocumentEditor('website_settings');
  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());

  if (editor.isLoading) {
    return <LoadingScreen label="Loading website settings…" />;
  }

  const { draft, updateField } = editor;

  const handleCloudSync = async () => {
    setSyncing(true);
    setSyncMessage('Synchronizing data with ImgBB, Firestore & Auth…');
    try {
      const res = await fetch('http://localhost:3000/api/visual-edit/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-admin-token',
        },
      });
      const data = await res.json();
      if (data.ok) {
        setSyncReport(data.data);
        setSyncMessage('✅ All portfolio collections and media synced live!');
        void editor.refetch();
      } else {
        setSyncMessage(`Sync failed: ${data.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      setSyncMessage(`Sync error: ${err.message || 'Network error'}`);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <ScreenScaffold
      title="Website & Motion"
      subtitle="CONTROLS: / (HOMEPAGE), 3D SCULPTURE, CONTINUOUS GRID & FOOTER"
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
          Every field on this screen directly modifies the live landing page (`/`), the interactive
          3D sculpture, continuous animated grid in CSS, section sequence, or the global site footer.
        </BodyText>
      </SurfaceCard>

      {/* Security & Studio PIN Lock */}
      <SurfaceCard style={{ gap: space[3] }}>
        <MonoLabel color={colors.accent}>SECURITY &amp; STUDIO PIN</MonoLabel>
        <SectionTitle>Admin PIN Authentication</SectionTitle>
        <SwitchRow
          label="Require 4-digit PIN on launch"
          description="Protects the CMS workspace on both web and Android."
          value={pinEnabled}
          onValueChange={setPinEnabled}
        />
        <FormField
          label="Change Studio PIN (4 digits)"
          value={nextPin}
          onChangeText={(text) => {
            setPinStatus(null);
            setNextPin(text.replace(/\D/g, '').slice(0, 4));
          }}
          placeholder="Enter new 4-digit PIN (e.g. 2026)"
          keyboardType="number-pad"
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          <CmsButton
            label="Save New PIN"
            onPress={() => {
              if (updatePin(nextPin)) {
                setNextPin('');
                setPinStatus('Studio PIN updated.');
              } else {
                setPinStatus('PIN must be exactly 4 digits.');
              }
            }}
          />
          {pinEnabled ? (
            <CmsButton label="Lock Studio Now" variant="outline" onPress={lockNow} />
          ) : null}
        </View>
        {pinStatus ? (
          <BodyText small muted>
            {pinStatus}
          </BodyText>
        ) : null}
      </SurfaceCard>

      {/* Cloud Firestore & ImgBB Data Synchronization Card */}
      <SurfaceCard
        style={{
          gap: space[3],
          borderColor: colors.accent,
          borderWidth: 1,
        }}
      >
        <View style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <MonoLabel color={colors.accent}>CLOUD FIRESTORE & IMGBB SYNC</MonoLabel>
            <StatusPill status="published" />
          </View>
          <SectionTitle>Sync Existing Data to ImgBB & Firestore</SectionTitle>
          <BodyText small muted>
            Upload and publish all 4 singletons, 9 content collections (projects, skills, experience,
            artworks, photos, journal), register specimen images with ImgBB CDN, and verify Firebase
            Auth owner permissions with one tap.
          </BodyText>
        </View>

        {syncReport ? (
          <SurfaceCard elevated style={{ gap: space[2], padding: space[3] }}>
            <MonoLabel color={colors.accent}>SYNC STATUS REPORT</MonoLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
              <MonoLabel>Singletons: {syncReport.firestoreSingletons}</MonoLabel>
              <MonoLabel>Projects: {syncReport.firestoreProjects}</MonoLabel>
              <MonoLabel>Categories: {syncReport.firestoreCategories}</MonoLabel>
              <MonoLabel>Skills: {syncReport.firestoreSkills}</MonoLabel>
              <MonoLabel>Artworks: {syncReport.firestoreGraphicDesign}</MonoLabel>
              <MonoLabel>Photos: {syncReport.firestorePhotos}</MonoLabel>
              <MonoLabel>Journal: {syncReport.firestoreBlogPosts}</MonoLabel>
              <MonoLabel>ImgBB: {syncReport.imgbbMediaUploaded}</MonoLabel>
              <MonoLabel>Auth: {syncReport.firebaseAuthSynced ? 'Verified Owner' : 'Active'}</MonoLabel>
            </View>
          </SurfaceCard>
        ) : null}

        {syncMessage ? (
          <BodyText small style={{ color: colors.accent }}>
            {syncMessage}
          </BodyText>
        ) : null}

        <CmsButton
          label={syncing ? 'Synchronizing…' : syncReport ? 'Re-Sync Cloud Data' : 'Sync Existing Data to Cloud'}
          variant="solid"
          disabled={syncing || !isOwner}
          icon={<RefreshCw size={15} color={colors.textPrimary} />}
          onPress={handleCloudSync}
        />
      </SurfaceCard>

      {editor.lastError && editor.lastError.issues.length > 0 ? (
        <ValidationBanner
          title={editor.lastError.title}
          message={editor.lastError.message}
          issues={editor.lastError.issues}
        />
      ) : null}

      {/* Hero Composition */}
      <SurfaceCard style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accentSecondary}>PAGE: / (HOMEPAGE)</MonoLabel>
          <SectionTitle>Homepage Hero Section</SectionTitle>
          <BodyText small muted>
            Controls the primary display typography, intro paragraph, and main call-to-action button
          </BodyText>
        </View>
        <FormField
          label="Hero Eyebrow (Small tag above headline) *"
          value={draft.hero.eyebrow}
          editable={isOwner}
          onChangeText={(eyebrow) => updateField((d) => ({ ...d, hero: { ...d.hero, eyebrow } }))}
        />
        <FormField
          label="Hero Display Headline *"
          value={draft.hero.headline}
          editable={isOwner}
          onChangeText={(headline) => updateField((d) => ({ ...d, hero: { ...d.hero, headline } }))}
          multiline
          minLines={3}
        />
        <FormField
          label="Editorial Serif Emphasis Substring (Must occur inside headline)"
          value={draft.hero.emphasis ?? ''}
          editable={isOwner}
          onChangeText={(emphasis) =>
            updateField((d) => ({ ...d, hero: { ...d.hero, emphasis: emphasis || null } }))
          }
          placeholder="e.g. DIGITAL EXPERIENCES."
        />
        <FormField
          label="Personal Statement *"
          value={draft.hero.statement}
          editable={isOwner}
          onChangeText={(statement) =>
            updateField((d) => ({ ...d, hero: { ...d.hero, statement } }))
          }
          multiline
          minLines={3}
        />

        <SegmentPicker<HeroVisual>
          label="Hero Visual Mode"
          disabled={!isOwner}
          options={HERO_VISUALS.map((v) => ({ value: v, label: v }))}
          value={draft.hero.visual}
          onChange={(visual) => updateField((d) => ({ ...d, hero: { ...d.hero, visual } }))}
        />

        <ImageFieldPicker
          label="Hero Fallback / Artwork Composition"
          value={draft.hero.artwork}
          onChange={(artwork) => updateField((d) => ({ ...d, hero: { ...d.hero, artwork } }))}
          category="site"
        />

        <FormField
          label="Primary CTA Label *"
          value={draft.hero.primaryCta.label}
          editable={isOwner}
          onChangeText={(label) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, primaryCta: { ...d.hero.primaryCta, label } },
            }))
          }
        />
        <SegmentPicker<SiteRoute>
          label="Primary CTA Route"
          disabled={!isOwner}
          options={SITE_ROUTES.map((r) => ({ value: r, label: r }))}
          value={draft.hero.primaryCta.route}
          onChange={(route) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, primaryCta: { ...d.hero.primaryCta, route } },
            }))
          }
        />

        <FormField
          label="Secondary CTA Label (Optional)"
          value={draft.hero.secondaryCta?.label ?? ''}
          editable={isOwner}
          placeholder="e.g. Start a Conversation"
          onChangeText={(label) =>
            updateField((d) => ({
              ...d,
              hero: {
                ...d.hero,
                secondaryCta: label.trim()
                  ? { label: label.trim(), route: d.hero.secondaryCta?.route ?? '/about' }
                  : null,
              },
            }))
          }
        />
        {draft.hero.secondaryCta ? (
          <SegmentPicker<SiteRoute>
            label="Secondary CTA Route"
            disabled={!isOwner}
            options={SITE_ROUTES.map((r) => ({ value: r, label: r }))}
            value={draft.hero.secondaryCta.route}
            onChange={(route) =>
              updateField((d) => ({
                ...d,
                hero: {
                  ...d.hero,
                  secondaryCta: d.hero.secondaryCta
                    ? { ...d.hero.secondaryCta, route }
                    : { label: 'Start a Conversation', route },
                },
              }))
            }
          />
        ) : null}
      </SurfaceCard>

      {/* Polaroid & Studio Badge Elements */}
      <SurfaceCard style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accentSecondary}>POLAROID & CREATIVE BADGES</MonoLabel>
          <SectionTitle>Hero Polaroid Card & Badges</SectionTitle>
          <BodyText small muted>
            Controls the interactive Polaroid card, archival stamp, film tag, and editorial status pills.
          </BodyText>
        </View>

        <FormField
          label="Polaroid Card Top Badge"
          value={draft.hero.polaroidBadge ?? ''}
          editable={isOwner}
          placeholder="e.g. POLAROID"
          onChangeText={(val) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, polaroidBadge: val.trim() || null },
            }))
          }
        />

        <FormField
          label="Archival Date Stamp"
          value={draft.hero.dateStamp ?? ''}
          editable={isOwner}
          placeholder="e.g. ED. 2026"
          onChangeText={(val) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, dateStamp: val.trim() || null },
            }))
          }
        />

        <FormField
          label="Film Aperture Label"
          value={draft.hero.subcaption ?? ''}
          editable={isOwner}
          placeholder="e.g. SX-70 · 600 FILM"
          onChangeText={(val) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, subcaption: val.trim() || null },
            }))
          }
        />

        <FormField
          label="Commission Availability Tag"
          value={draft.hero.availabilityText ?? ''}
          editable={isOwner}
          placeholder="e.g. AVAILABLE FOR COMMISSIONS"
          onChangeText={(val) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, availabilityText: val.trim() || null },
            }))
          }
        />

        <FormField
          label="Atelier Edition Badge"
          value={draft.hero.atelierEdition ?? ''}
          editable={isOwner}
          placeholder="e.g. ATELIER ED. 2026"
          onChangeText={(val) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, atelierEdition: val.trim() || null },
            }))
          }
        />

        <FormField
          label="Grid Design Style Badge"
          value={draft.hero.gridBadge ?? ''}
          editable={isOwner}
          placeholder="e.g. 12-COL SWISS"
          onChangeText={(val) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, gridBadge: val.trim() || null },
            }))
          }
        />

        <FormField
          label="Top Header Right Availability Badge"
          value={draft.hero.headerAvailabilityBadge ?? ''}
          editable={isOwner}
          placeholder="e.g. Available"
          onChangeText={(val) =>
            updateField((d) => ({
              ...d,
              hero: { ...d.hero, headerAvailabilityBadge: val.trim() || null },
            }))
          }
        />
      </SurfaceCard>

      {/* Animation & 3D Engine Controls */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Animation & WebGL Engine</SectionTitle>
        <SwitchRow
          label="3D Interactive Hero Sculpture"
          description="Gracefully falls back to editorial artwork on low-power or reduced-motion devices."
          disabled={!isOwner}
          value={draft.animation.threeDHero}
          onValueChange={(threeDHero) =>
            updateField((d) => ({ ...d, animation: { ...d.animation, threeDHero } }))
          }
        />
        <SegmentPicker<AnimationIntensity>
          label="Motion Intensity"
          disabled={!isOwner}
          options={ANIMATION_INTENSITIES.map((i) => ({ value: i, label: i.toUpperCase() }))}
          value={draft.animation.intensity}
          onChange={(intensity) =>
            updateField((d) => ({ ...d, animation: { ...d.animation, intensity } }))
          }
        />
        <SegmentPicker<HeroAnimationPreset>
          label="Hero Typography Entrance"
          disabled={!isOwner}
          options={HERO_ANIMATION_PRESETS.map((p) => ({ value: p, label: p }))}
          value={draft.animation.heroAnimation}
          onChange={(heroAnimation) =>
            updateField((d) => ({ ...d, animation: { ...d.animation, heroAnimation } }))
          }
        />
        <SegmentPicker<PageTransitionPreset>
          label="Route Transition Preset"
          disabled={!isOwner}
          options={PAGE_TRANSITION_PRESETS.map((p) => ({ value: p, label: p }))}
          value={draft.animation.pageTransition}
          onChange={(pageTransition) =>
            updateField((d) => ({ ...d, animation: { ...d.animation, pageTransition } }))
          }
        />
        <SwitchRow
          label="Custom Desktop Cursor"
          disabled={!isOwner}
          value={draft.animation.customCursor}
          onValueChange={(customCursor) =>
            updateField((d) => ({ ...d, animation: { ...d.animation, customCursor } }))
          }
        />
        <SwitchRow
          label="Scroll Parallax Depth"
          disabled={!isOwner}
          value={draft.animation.parallax}
          onValueChange={(parallax) =>
            updateField((d) => ({ ...d, animation: { ...d.animation, parallax } }))
          }
        />
        <SegmentPicker<ReducedMotionFallback>
          label="Reduced-Motion Fallback"
          disabled={!isOwner}
          options={REDUCED_MOTION_FALLBACKS.map((f) => ({ value: f, label: f }))}
          value={draft.animation.reducedMotionFallback}
          onChange={(reducedMotionFallback) =>
            updateField((d) => ({
              ...d,
              animation: { ...d.animation, reducedMotionFallback },
            }))
          }
        />
      </SurfaceCard>

      {/* Homepage Section Sequence & Visibility */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Homepage Section Sequence</SectionTitle>
        <BodyText small muted>
          Toggle visibility or reorder sections on the public homepage without touching code.
        </BodyText>
        {draft.homeSections.map((sec, idx) => (
          <SurfaceCard key={sec.id} elevated style={{ gap: space[2] }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <MonoLabel color={colors.accent}>
                #{idx + 1} • {sec.id}
              </MonoLabel>
              {isOwner ? (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    disabled={idx === 0}
                    onPress={() =>
                      updateField((d) => ({
                        ...d,
                        homeSections: moveItemInArray(d.homeSections, idx, idx - 1),
                      }))
                    }
                    style={{ padding: 6, opacity: idx === 0 ? 0.35 : 1 }}
                  >
                    <ArrowUp size={16} color={colors.textPrimary} />
                  </Pressable>
                  <Pressable
                    disabled={idx === draft.homeSections.length - 1}
                    onPress={() =>
                      updateField((d) => ({
                        ...d,
                        homeSections: moveItemInArray(d.homeSections, idx, idx + 1),
                      }))
                    }
                    style={{
                      padding: 6,
                      opacity: idx === draft.homeSections.length - 1 ? 0.35 : 1,
                    }}
                  >
                    <ArrowDown size={16} color={colors.textPrimary} />
                  </Pressable>
                </View>
              ) : null}
            </View>
            <SwitchRow
              label={`Show ${sec.id.replace(/-/g, ' ')}`}
              disabled={!isOwner}
              value={sec.visible}
              onValueChange={(visible) =>
                updateField((d) => ({
                  ...d,
                  homeSections: d.homeSections.map((s, i) => (i === idx ? { ...s, visible } : s)),
                }))
              }
            />
            {sec.visible ? (
              <View style={{ gap: space[2], paddingTop: 4 }}>
                <FormField
                  label="Section Eyebrow (Optional override)"
                  value={sec.eyebrow ?? ''}
                  editable={isOwner}
                  placeholder="Leave blank for built-in default"
                  onChangeText={(val) =>
                    updateField((d) => ({
                      ...d,
                      homeSections: d.homeSections.map((s, i) =>
                        i === idx ? { ...s, eyebrow: val.trim() || null } : s,
                      ),
                    }))
                  }
                />
                <FormField
                  label="Section Title (Optional override)"
                  value={sec.title ?? ''}
                  editable={isOwner}
                  placeholder="Leave blank for built-in default"
                  onChangeText={(val) =>
                    updateField((d) => ({
                      ...d,
                      homeSections: d.homeSections.map((s, i) =>
                        i === idx ? { ...s, title: val.trim() || null } : s,
                      ),
                    }))
                  }
                />
                <FormField
                  label="Section Description (Optional override)"
                  value={sec.description ?? ''}
                  editable={isOwner}
                  multiline
                  minLines={2}
                  placeholder="Leave blank for built-in default"
                  onChangeText={(val) =>
                    updateField((d) => ({
                      ...d,
                      homeSections: d.homeSections.map((s, i) =>
                        i === idx ? { ...s, description: val.trim() || null } : s,
                      ),
                    }))
                  }
                />
              </View>
            ) : null}
          </SurfaceCard>
        ))}
      </SurfaceCard>

      {/* Creative Disciplines */}
      <SurfaceCard style={{ gap: space[3] }}>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <SectionTitle>Creative Disciplines</SectionTitle>
          {isOwner ? (
            <CmsButton
              label="Add"
              compact
              variant="outline"
              icon={<Plus size={15} color={colors.textPrimary} />}
              onPress={() =>
                updateField((d) => ({
                  ...d,
                  disciplines: [
                    ...d.disciplines,
                    { id: `disc-${Date.now().toString(36)}`, title: '', description: '' },
                  ],
                }))
              }
            />
          ) : null}
        </View>
        {draft.disciplines.map((disc, idx) => (
          <SurfaceCard key={disc.id} elevated style={{ gap: space[2] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <MonoLabel>Discipline #{idx + 1}</MonoLabel>
              {isOwner && draft.disciplines.length > 1 ? (
                <Pressable
                  onPress={() =>
                    updateField((d) => ({
                      ...d,
                      disciplines: d.disciplines.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <Trash2 size={16} color={chrome.statusDanger} />
                </Pressable>
              ) : null}
            </View>
            <FormField
              label="Title"
              value={disc.title}
              editable={isOwner}
              onChangeText={(title) =>
                updateField((d) => ({
                  ...d,
                  disciplines: d.disciplines.map((x, i) => (i === idx ? { ...x, title } : x)),
                }))
              }
            />
            <FormField
              label="Description"
              value={disc.description}
              editable={isOwner}
              multiline
              minLines={2}
              onChangeText={(description) =>
                updateField((d) => ({
                  ...d,
                  disciplines: d.disciplines.map((x, i) => (i === idx ? { ...x, description } : x)),
                }))
              }
            />
          </SurfaceCard>
        ))}
      </SurfaceCard>

      {/* Contact, Footer & Global SEO */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Contact, Footer & Global SEO</SectionTitle>
        <SwitchRow
          label="Enable Public Contact Form"
          disabled={!isOwner}
          value={draft.contact.formEnabled}
          onValueChange={(formEnabled) =>
            updateField((d) => ({ ...d, contact: { ...d.contact, formEnabled } }))
          }
        />
        <FormField
          label="Contact Headline *"
          value={draft.contact.headline}
          editable={isOwner}
          onChangeText={(headline) =>
            updateField((d) => ({ ...d, contact: { ...d.contact, headline } }))
          }
        />
        <FormField
          label="Collaboration Note *"
          value={draft.contact.collaborationCta}
          editable={isOwner}
          multiline
          minLines={2}
          onChangeText={(collaborationCta) =>
            updateField((d) => ({ ...d, contact: { ...d.contact, collaborationCta } }))
          }
        />
        <FormField
          label="Response Time Note (Optional)"
          value={draft.contact.responseTimeNote ?? ''}
          editable={isOwner}
          placeholder="e.g. Inquiries typically receive a response within 24–48 hours."
          onChangeText={(note) =>
            updateField((d) => ({
              ...d,
              contact: { ...d.contact, responseTimeNote: note.trim() || null },
            }))
          }
        />
        <FormField
          label="Footer Statement *"
          value={draft.footer.statement}
          editable={isOwner}
          onChangeText={(statement) =>
            updateField((d) => ({ ...d, footer: { ...d.footer, statement } }))
          }
        />
        <FormField
          label="Copyright Name *"
          value={draft.footer.copyrightName}
          editable={isOwner}
          onChangeText={(copyrightName) =>
            updateField((d) => ({ ...d, footer: { ...d.footer, copyrightName } }))
          }
        />
        <FormField
          label="Footer Colophon Note (Optional)"
          value={draft.footer.colophon ?? ''}
          editable={isOwner}
          placeholder="e.g. Typeset in Syne & Instrument Serif. Designed in New Delhi."
          onChangeText={(colophon) =>
            updateField((d) => ({
              ...d,
              footer: { ...d.footer, colophon: colophon.trim() || null },
            }))
          }
        />
        <SwitchRow
          label="Show Social Links in Footer"
          disabled={!isOwner}
          value={draft.footer.showSocialLinks}
          onValueChange={(showSocialLinks) =>
            updateField((d) => ({ ...d, footer: { ...d.footer, showSocialLinks } }))
          }
        />
        <FormField
          label="SEO Site Name *"
          value={draft.seo.siteName}
          editable={isOwner}
          onChangeText={(siteName) => updateField((d) => ({ ...d, seo: { ...d.seo, siteName } }))}
        />
        <FormField
          label="SEO Title Template (Must include %s) *"
          value={draft.seo.titleTemplate}
          editable={isOwner}
          onChangeText={(titleTemplate) =>
            updateField((d) => ({ ...d, seo: { ...d.seo, titleTemplate } }))
          }
        />
        <FormField
          label="Default Meta Description *"
          value={draft.seo.description}
          editable={isOwner}
          multiline
          minLines={3}
          onChangeText={(description) =>
            updateField((d) => ({ ...d, seo: { ...d.seo, description } }))
          }
        />
        <ImageFieldPicker
          label="Default Open Graph Image"
          value={draft.seo.ogImage}
          onChange={(ogImage) => updateField((d) => ({ ...d, seo: { ...d.seo, ogImage } }))}
          category="site"
        />
      </SurfaceCard>

      {/* Arhym Download Links */}
      <SurfaceCard style={{ gap: space[4] }}>
        <View style={{ gap: space[1] }}>
          <MonoLabel color={colors.accent}>ARHYM SHOWCASE</MonoLabel>
          <SectionTitle>Arhym App Download Links</SectionTitle>
          <BodyText muted small>
            Edit the Google Drive or release links used by the Download for Android and Download
            for Windows buttons on /arhym.
          </BodyText>
        </View>
        <FormField
          label="Android APK Drive / Download URL"
          value={
            draft.arhym?.androidUrl ??
            'https://drive.google.com/file/d/1Gb95z5AOB7QqdwHlLiqiaZir34NkfrNV/view?usp=sharing'
          }
          editable={isOwner}
          placeholder="https://drive.google.com/file/d/..."
          onChangeText={(androidUrl) =>
            updateField((d) => ({
              ...d,
              arhym: {
                windowsUrl:
                  d.arhym?.windowsUrl ??
                  'https://drive.google.com/file/d/1RdR0o4uZvFK8C1k1el9AZkGrRKEBKwfj/view?usp=drive_link',
                androidVersion: d.arhym?.androidVersion ?? 'v2.4 · Android 8.0+',
                windowsVersion: d.arhym?.windowsVersion ?? 'v2.1 · Windows 10/11',
                androidUrl,
              },
            }))
          }
        />
        <FormField
          label="Windows Setup (.exe) Drive / Download URL"
          value={
            draft.arhym?.windowsUrl ??
            'https://drive.google.com/file/d/1RdR0o4uZvFK8C1k1el9AZkGrRKEBKwfj/view?usp=drive_link'
          }
          editable={isOwner}
          placeholder="https://drive.google.com/file/d/..."
          onChangeText={(windowsUrl) =>
            updateField((d) => ({
              ...d,
              arhym: {
                androidUrl:
                  d.arhym?.androidUrl ??
                  'https://drive.google.com/file/d/1Gb95z5AOB7QqdwHlLiqiaZir34NkfrNV/view?usp=sharing',
                androidVersion: d.arhym?.androidVersion ?? 'v2.4 · Android 8.0+',
                windowsVersion: d.arhym?.windowsVersion ?? 'v2.1 · Windows 10/11',
                windowsUrl,
              },
            }))
          }
        />
      </SurfaceCard>
    </ScreenScaffold>
  );
}
