import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  Crosshair,
  Layers,
  Monitor,
  RefreshCw,
  Save,
  Smartphone,
  Tablet,
  Upload,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useSingletonDocumentEditor } from '@/hooks/use-document-editor';
import {
  BodyText,
  CmsButton,
  MonoLabel,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold } from '@/components/ui/FormControls';

type DeviceMode = 'desktop' | 'tablet' | 'mobile';

interface SelectedElement {
  field: string;
  type: 'text' | 'textarea' | 'image' | 'color' | 'radius';
  title: string;
  value: string;
  targetTag?: string | undefined;
}

const QUICK_INSPECT_TARGETS = [
  {
    title: 'Hero Headline',
    field: 'settings.hero.headline',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Main display headline at top of homepage',
  },
  {
    title: 'Hero Statement',
    field: 'settings.hero.statement',
    type: 'textarea' as const,
    singleton: 'website_settings' as const,
    description: 'Introduction paragraph under hero headline',
  },
  {
    title: 'Primary CTA Button',
    field: 'settings.hero.primaryCta.label',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Action button label ("Let’s Talk")',
  },
  {
    title: 'Secondary CTA Button',
    field: 'settings.hero.secondaryCta.label',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Secondary button ("Start a Conversation")',
  },
  {
    title: 'Polaroid Photo',
    field: 'profile.portrait',
    type: 'image' as const,
    singleton: 'profile' as const,
    description: 'High-res headshot / avatar photograph',
  },
  {
    title: 'Creator Signature / Name',
    field: 'profile.displayName',
    type: 'text' as const,
    singleton: 'profile' as const,
    description: 'Chin signature & top navigation wordmark',
  },
  {
    title: 'Archival Date Stamp',
    field: 'settings.hero.dateStamp',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Polaroid date stamp (e.g. "ED. 2026")',
  },
  {
    title: 'Film Aperture Label',
    field: 'settings.hero.subcaption',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Polaroid film tag ("SX-70 · 600 FILM")',
  },
  {
    title: 'Polaroid Header Badge',
    field: 'settings.hero.polaroidBadge',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Card top badge ("POLAROID")',
  },
  {
    title: 'Commission Availability Tag',
    field: 'settings.hero.availabilityText',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Status badge ("AVAILABLE FOR COMMISSIONS")',
  },
  {
    title: 'Atelier Edition Badge',
    field: 'settings.hero.atelierEdition',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Editorial pill ("ATELIER ED. 2026")',
  },
  {
    title: 'Grid Design Style Badge',
    field: 'settings.hero.gridBadge',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Style pill ("12-COL SWISS")',
  },
  {
    title: 'Header Availability Badge',
    field: 'settings.hero.headerAvailabilityBadge',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Top header right badge ("Available")',
  },
  {
    title: 'Role & Studio Title',
    field: 'profile.roleTitle',
    type: 'text' as const,
    singleton: 'profile' as const,
    description: 'Professional subtitle on homepage & about',
  },
  {
    title: 'Short Bio',
    field: 'profile.shortBio',
    type: 'textarea' as const,
    singleton: 'profile' as const,
    description: 'Short profile statement across website',
  },
  {
    title: 'Studio Public Email',
    field: 'profile.publicEmail',
    type: 'text' as const,
    singleton: 'profile' as const,
    description: 'Direct contact email in footer & header',
  },
  {
    title: 'Location & Region',
    field: 'profile.location',
    type: 'text' as const,
    singleton: 'profile' as const,
    description: 'Studio base (e.g. "NEW DELHI · GLOBAL")',
  },
  {
    title: 'Footer Philosophy Statement',
    field: 'settings.footer.statement',
    type: 'textarea' as const,
    singleton: 'website_settings' as const,
    description: 'Footer studio signature statement',
  },
  {
    title: 'Copyright Owner Name',
    field: 'settings.footer.copyrightName',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Copyright signature in footer',
  },
  {
    title: 'Colophon / Studio Note',
    field: 'settings.footer.colophon',
    type: 'text' as const,
    singleton: 'website_settings' as const,
    description: 'Colophon note in bottom footer bar',
  },
  {
    title: 'Theme Accent Color',
    field: 'designTokens.colors.dark.accent',
    type: 'color' as const,
    singleton: 'design_tokens' as const,
    description: 'Gradients, focus rings & interactive highlights',
  },
  {
    title: 'Canvas Background',
    field: 'designTokens.colors.dark.background',
    type: 'color' as const,
    singleton: 'design_tokens' as const,
    description: 'Dark mode main page background',
  },
  {
    title: 'Corner Shapes & Radius',
    field: 'designTokens.radius',
    type: 'radius' as const,
    singleton: 'design_tokens' as const,
    description: 'Sharp (0px), Soft (16px), or Rounded pills',
  },
] as const;

export default function VisualStudioInspectorScreen(): React.JSX.Element {
  const { colors, chrome, radius, space, typeScale } = useCmsTheme();

  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [inspectActive, setInspectActive] = useState(true);
  const [selectedEl, setSelectedEl] = useState<SelectedElement | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const iframeRef = useRef<any>(null);

  const websiteUrl =
    process.env.EXPO_PUBLIC_WEBSITE_URL ?? 'http://localhost:3000';
  const iframeSrc = `${websiteUrl}?visual_edit=true&embed=true`;

  const settingsEditor = useSingletonDocumentEditor('website_settings');
  const profileEditor = useSingletonDocumentEditor('profile');
  const tokensEditor = useSingletonDocumentEditor('design_tokens');

  // PostMessage listener for iframe communication
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof globalThis === 'undefined') {
      return;
    }

    const win = (globalThis as any).window;
    if (!win) {
      return;
    }

    const handleMessage = (event: any) => {
      const data = event.data;
      if (!data || typeof data !== 'object') {
        return;
      }

      if (data.type === 'CMS_ELEMENT_CLICKED' && data.payload) {
        const payload = data.payload as SelectedElement;
        setSelectedEl(payload);
        setEditValue(payload.value ?? '');
        setSaveStatus(null);
      }
    };

    win.addEventListener('message', handleMessage);
    return () => {
      win.removeEventListener('message', handleMessage);
    };
  }, []);

  // Dispatch live field updates into iframe for instant DOM feedback
  const sendUpdateToIframe = (field: string, val: any) => {
    if (Platform.OS !== 'web' || !iframeRef.current) {
      return;
    }
    try {
      iframeRef.current.contentWindow?.postMessage(
        {
          type: 'CMS_UPDATE_FIELD',
          payload: { field, value: val },
        },
        '*',
      );
    } catch {
      // ignore cross-origin errors
    }
  };

  // Toggle visual inspect mode in iframe
  const toggleInspectMode = () => {
    const next = !inspectActive;
    setInspectActive(next);
    if (Platform.OS === 'web' && iframeRef.current) {
      try {
        iframeRef.current.contentWindow?.postMessage(
          {
            type: 'CMS_SET_INSPECT_MODE',
            payload: { enabled: next },
          },
          '*',
        );
      } catch {
        // ignore
      }
    }
  };

  // Handle local text change
  const handleValueChange = (text: string) => {
    setEditValue(text);
    if (selectedEl) {
      sendUpdateToIframe(selectedEl.field, text);
    }
  };

  // Pick quick target from list
  const handleSelectQuickTarget = (target: (typeof QUICK_INSPECT_TARGETS)[number]) => {
    let currentVal = '';
    const clean = target.field.replace(/^settings\./, '');

    if (target.singleton === 'website_settings') {
      const draft = settingsEditor.draft;
      if (clean === 'hero.headline') currentVal = draft.hero.headline;
      else if (clean === 'hero.statement') currentVal = draft.hero.statement;
      else if (clean === 'hero.primaryCta.label') currentVal = draft.hero.primaryCta.label;
      else if (clean === 'hero.secondaryCta.label') currentVal = draft.hero.secondaryCta?.label ?? '';
      else if (clean === 'footer.statement') currentVal = draft.footer.statement;
      else if (clean === 'footer.copyrightName') currentVal = draft.footer.copyrightName;
      else if (clean === 'footer.colophon') currentVal = draft.footer.colophon ?? '';
      else if (clean === 'hero.dateStamp') currentVal = 'ED. 2026';
      else if (clean === 'hero.subcaption') currentVal = 'SX-70 · 600 FILM';
      else if (clean === 'hero.polaroidBadge') currentVal = 'POLAROID';
      else if (clean === 'hero.availabilityText') currentVal = 'AVAILABLE FOR COMMISSIONS';
      else if (clean === 'hero.atelierEdition') currentVal = 'ATELIER ED. 2026';
      else if (clean === 'hero.gridBadge') currentVal = '12-COL SWISS';
      else if (clean === 'hero.headerAvailabilityBadge') currentVal = 'Available';
    } else if (target.singleton === 'profile') {
      const draft = profileEditor.draft;
      if (target.field === 'profile.displayName') currentVal = draft.displayName;
      else if (target.field === 'profile.roleTitle') currentVal = draft.roleTitle;
      else if (target.field === 'profile.shortBio') currentVal = draft.shortBio;
      else if (target.field === 'profile.location') currentVal = draft.location ?? '';
      else if (target.field === 'profile.publicEmail') currentVal = draft.publicEmail ?? '';
      else if (target.field === 'profile.portrait') currentVal = draft.portrait?.url ?? '';
    } else if (target.singleton === 'design_tokens') {
      const draft = tokensEditor.draft;
      if (target.field === 'designTokens.colors.dark.accent') currentVal = draft.colors.dark.accent;
      else if (target.field === 'designTokens.colors.dark.background') currentVal = draft.colors.dark.background;
      else if (target.field === 'designTokens.radius') currentVal = draft.radius;
    }

    const selected: SelectedElement = {
      field: target.field,
      type: target.type,
      title: target.title,
      value: currentVal,
      targetTag: target.type === 'image' ? 'IMG' : 'ELEMENT',
    };
    setSelectedEl(selected);
    setEditValue(currentVal);
    setSaveStatus(null);
  };

  // Upload image via ImgBB
  const handleUploadImage = async () => {
    try {
      setIsUploading(true);
      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.9,
        base64: true,
      });

      if (pickerResult.canceled || !pickerResult.assets[0]?.base64) {
        setIsUploading(false);
        return;
      }

      const asset = pickerResult.assets[0];
      const base64Data = asset.base64;

      // Upload through website visual-edit API or backend adapter
      const res = await fetch(`${websiteUrl}/api/visual-edit/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64: base64Data,
          name: asset.fileName ?? 'visual-upload.jpg',
        }),
      });

      if (!res.ok) {
        throw new Error('Image upload failed');
      }

      const data = await res.json();
      if (data.url) {
        setEditValue(data.url);
        if (selectedEl) {
          sendUpdateToIframe(selectedEl.field, data.url);
        }
      }
    } catch (err: any) {
      setSaveStatus(`Upload Error: ${err.message ?? 'Unknown'}`);
    } finally {
      setIsUploading(false);
    }
  };

  // Save to Firestore and publish to live site
  const handleSaveAndPublish = async () => {
    if (!selectedEl) return;
    try {
      setIsSaving(true);
      setSaveStatus(null);

      const field = selectedEl.field;

      if (field.startsWith('hero.') || field.startsWith('settings.')) {
        const cleanField = field.replace(/^settings\./, '');
        settingsEditor.updateField((prev) => {
          const next = { ...prev };
          if (cleanField.startsWith('hero.')) {
            const nextHero = { ...next.hero };
            if (cleanField === 'hero.headline') nextHero.headline = editValue;
            if (cleanField === 'hero.statement') nextHero.statement = editValue;
            if (cleanField === 'hero.primaryCta.label') {
              nextHero.primaryCta = { ...nextHero.primaryCta, label: editValue };
            }
            if (cleanField === 'hero.secondaryCta.label') {
              nextHero.secondaryCta = nextHero.secondaryCta
                ? { ...nextHero.secondaryCta, label: editValue }
                : { label: editValue, route: '/about' };
            }
            return { ...next, hero: nextHero };
          } else if (cleanField.startsWith('footer.')) {
            const nextFooter = { ...next.footer };
            if (cleanField === 'footer.statement') nextFooter.statement = editValue;
            if (cleanField === 'footer.copyrightName') nextFooter.copyrightName = editValue;
            if (cleanField === 'footer.colophon') nextFooter.colophon = editValue;
            return { ...next, footer: nextFooter };
          }
          return next;
        });
        await settingsEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
      } else if (field.startsWith('profile.')) {
        profileEditor.updateField((prev) => {
          const nextProfile = { ...prev };
          if (field === 'profile.displayName') nextProfile.displayName = editValue;
          if (field === 'profile.roleTitle') nextProfile.roleTitle = editValue;
          if (field === 'profile.shortBio') nextProfile.shortBio = editValue;
          if (field === 'profile.location') nextProfile.location = editValue;
          if (field === 'profile.publicEmail') nextProfile.publicEmail = editValue;
          if (field === 'profile.portrait') {
            nextProfile.portrait = {
              mediaId: prev.portrait?.mediaId ?? 'med_portrait',
              url: editValue,
              thumbUrl: editValue,
              width: prev.portrait?.width ?? 1200,
              height: prev.portrait?.height ?? 1600,
              alt: `${nextProfile.displayName} Portrait`,
              blurDataUrl: null,
            };
          }
          return nextProfile;
        });
        await profileEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
      } else if (field.startsWith('designTokens.')) {
        tokensEditor.updateField((prev) => {
          const nextTokens = { ...prev };
          if (field === 'designTokens.colors.dark.accent') {
            nextTokens.colors = {
              ...nextTokens.colors,
              dark: { ...nextTokens.colors.dark, accent: editValue },
            };
          } else if (field === 'designTokens.colors.dark.background') {
            nextTokens.colors = {
              ...nextTokens.colors,
              dark: { ...nextTokens.colors.dark, background: editValue },
            };
          } else if (field === 'designTokens.radius') {
            nextTokens.radius = editValue as any;
          }
          return nextTokens;
        });
        await tokensEditor.publish(`Visual Studio: Updated ${selectedEl.title}`);
      }

      // Revalidate website Next.js cache and ensure publish
      try {
        await fetch(`${websiteUrl}/api/visual-edit/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            updates: { [field]: editValue },
            action: 'publish',
          }),
        });
      } catch {
        // local network revalidation attempt
      }

      setSaveStatus('✓ Saved & Published to Firestore');
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      setSaveStatus(`Save Error: ${err.message ?? 'Unknown'}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Viewport width for device switcher
  const getViewportWidth = () => {
    if (device === 'mobile') return 390;
    if (device === 'tablet') return 768;
    return '100%' as const;
  };

  return (
    <ScreenScaffold
      title="Visual Studio"
      subtitle="LIVE CLICK-TO-EDIT INSPECTOR"
      rightSlot={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <Pressable
            onPress={toggleInspectMode}
            accessibilityRole="button"
            accessibilityLabel="Toggle Inspect Mode"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: space[3],
              paddingVertical: space[2],
              borderRadius: radius.md,
              backgroundColor: inspectActive ? colors.accent : colors.surfaceElevated,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Crosshair
              size={15}
              color={inspectActive ? colors.background : colors.textPrimary}
            />
            <MonoLabel
              style={{
                color: inspectActive ? colors.background : colors.textPrimary,
                fontWeight: '700',
              }}
            >
              {inspectActive ? 'INSPECT ON' : 'INSPECT OFF'}
            </MonoLabel>
          </Pressable>

          <Pressable
            onPress={() => setIframeKey((k) => k + 1)}
            accessibilityRole="button"
            accessibilityLabel="Refresh Preview"
            style={{
              padding: space[2],
              borderRadius: radius.md,
              backgroundColor: colors.surfaceElevated,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <RefreshCw size={16} color={colors.textSecondary} />
          </Pressable>
        </View>
      }
    >
      {Platform.OS === 'web' ? (
        <View
          style={{
            flexDirection: 'row',
            gap: space[4],
            height: 780,
            alignItems: 'stretch',
          }}
        >
          {/* LEFT: Split-Screen Viewport Frame */}
          <View
            style={{
              flex: 1,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Viewport Control Bar */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: space[3],
                paddingVertical: space[2],
                backgroundColor: colors.surfaceElevated,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              {/* Responsive Device Switcher */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
                <Pressable
                  onPress={() => setDevice('desktop')}
                  accessibilityRole="button"
                  accessibilityLabel="Desktop View"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: space[2],
                    paddingVertical: 4,
                    borderRadius: radius.sm,
                    backgroundColor: device === 'desktop' ? colors.surface : 'transparent',
                    borderWidth: 1,
                    borderColor: device === 'desktop' ? colors.border : 'transparent',
                  }}
                >
                  <Monitor
                    size={14}
                    color={device === 'desktop' ? colors.accent : colors.textSecondary}
                  />
                  <MonoLabel style={{ fontSize: 10 }}>Desktop</MonoLabel>
                </Pressable>

                <Pressable
                  onPress={() => setDevice('tablet')}
                  accessibilityRole="button"
                  accessibilityLabel="Tablet View"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: space[2],
                    paddingVertical: 4,
                    borderRadius: radius.sm,
                    backgroundColor: device === 'tablet' ? colors.surface : 'transparent',
                    borderWidth: 1,
                    borderColor: device === 'tablet' ? colors.border : 'transparent',
                  }}
                >
                  <Tablet
                    size={14}
                    color={device === 'tablet' ? colors.accent : colors.textSecondary}
                  />
                  <MonoLabel style={{ fontSize: 10 }}>Tablet</MonoLabel>
                </Pressable>

                <Pressable
                  onPress={() => setDevice('mobile')}
                  accessibilityRole="button"
                  accessibilityLabel="Mobile View"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: space[2],
                    paddingVertical: 4,
                    borderRadius: radius.sm,
                    backgroundColor: device === 'mobile' ? colors.surface : 'transparent',
                    borderWidth: 1,
                    borderColor: device === 'mobile' ? colors.border : 'transparent',
                  }}
                >
                  <Smartphone
                    size={14}
                    color={device === 'mobile' ? colors.accent : colors.textSecondary}
                  />
                  <MonoLabel style={{ fontSize: 10 }}>390px</MonoLabel>
                </Pressable>
              </View>

              {/* URL pill */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <MonoLabel style={{ fontSize: 11, color: colors.textSecondary }}>
                  {iframeSrc}
                </MonoLabel>
              </View>
            </View>

            {/* Canvas / Iframe Container */}
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.background,
                padding: space[2],
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: getViewportWidth(),
                  height: '100%',
                  borderRadius: device === 'desktop' ? 0 : radius.md,
                  borderWidth: device === 'desktop' ? 0 : 1,
                  borderColor: colors.border,
                  overflow: 'hidden',
                  backgroundColor: colors.background,
                }}
              >
                {React.createElement('iframe', {
                  key: iframeKey,
                  ref: iframeRef,
                  src: iframeSrc,
                  title: 'Visual Live Preview',
                  style: {
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    backgroundColor: 'transparent',
                  },
                })}
              </View>
            </View>
          </View>

          {/* RIGHT: Element Inspector & Property Panel */}
          <View
            style={{
              width: 380,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Inspector Panel Header */}
            <View
              style={{
                padding: space[3],
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                backgroundColor: colors.surfaceElevated,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                <Layers size={16} color={colors.accent} />
                <SectionTitle style={{ fontSize: 14 }}>Element Inspector</SectionTitle>
              </View>

              <StatusPill status={selectedEl ? 'published' : 'draft'} />
            </View>

            <ScrollView
              contentContainerStyle={{
                padding: space[4],
                gap: space[4],
              }}
              style={{ flex: 1 }}
            >
              {selectedEl ? (
                /* Selected Element Editor */
                <View style={{ gap: space[3] }}>
                  <SurfaceCard elevated style={{ gap: space[2] }}>
                    <MonoLabel color={colors.accent}>SELECTED ELEMENT</MonoLabel>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: '700',
                        color: colors.textPrimary,
                      }}
                    >
                      {selectedEl.title}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
                      <MonoLabel style={{ fontSize: 11, color: colors.textSecondary }}>
                        Field: {selectedEl.field}
                      </MonoLabel>
                      {selectedEl.targetTag ? (
                        <MonoLabel style={{ fontSize: 11, color: colors.textSecondary }}>
                          Tag: {selectedEl.targetTag}
                        </MonoLabel>
                      ) : null}
                    </View>
                  </SurfaceCard>

                  {/* Field Input Control */}
                  {selectedEl.type === 'text' || selectedEl.type === 'textarea' ? (
                    <View style={{ gap: 6 }}>
                      <MonoLabel>VALUE (LIVE SYNC)</MonoLabel>
                      <TextInput
                        value={editValue}
                        onChangeText={handleValueChange}
                        multiline={selectedEl.type === 'textarea'}
                        numberOfLines={selectedEl.type === 'textarea' ? 4 : 1}
                        style={{
                          minHeight: selectedEl.type === 'textarea' ? 90 : 44,
                          padding: space[3],
                          borderRadius: radius.md,
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceElevated,
                          color: colors.textPrimary,
                          fontSize: typeScale.body.fontSize,
                          textAlignVertical: 'top',
                        }}
                      />
                    </View>
                  ) : null}

                  {/* Color Input Control */}
                  {selectedEl.type === 'color' ? (
                    <View style={{ gap: space[2] }}>
                      <MonoLabel>COLOR VALUE (LIVE SYNC)</MonoLabel>
                      <TextInput
                        value={editValue}
                        onChangeText={handleValueChange}
                        placeholder="Color or token"
                        placeholderTextColor={colors.textSecondary}
                        style={{
                          height: 44,
                          paddingHorizontal: space[3],
                          borderRadius: radius.md,
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceElevated,
                          color: colors.textPrimary,
                          fontFamily: 'monospace',
                        }}
                      />
                      <MonoLabel style={{ fontSize: 11, color: colors.textSecondary }}>
                        Type any hex or css token to live-preview on website.
                      </MonoLabel>
                    </View>
                  ) : null}

                  {/* Image Input Control */}
                  {selectedEl.type === 'image' ? (
                    <View style={{ gap: space[3] }}>
                      <MonoLabel>IMAGE URL (IMGBB)</MonoLabel>
                      <TextInput
                        value={editValue}
                        onChangeText={handleValueChange}
                        placeholder="https://i.ibb.co/..."
                        placeholderTextColor={colors.textSecondary}
                        style={{
                          height: 44,
                          paddingHorizontal: space[3],
                          borderRadius: radius.md,
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceElevated,
                          color: colors.textPrimary,
                          fontSize: 12,
                        }}
                      />

                      <CmsButton
                        variant="outline"
                        label={isUploading ? 'Uploading to ImgBB…' : 'Upload New Photo (ImgBB)'}
                        icon={
                          isUploading ? (
                            <ActivityIndicator size="small" color={colors.accent} />
                          ) : (
                            <Upload size={16} color={colors.textPrimary} />
                          )
                        }
                        onPress={handleUploadImage}
                        disabled={isUploading}
                      />
                    </View>
                  ) : null}

                  {/* Radius switcher */}
                  {selectedEl.type === 'radius' ? (
                    <View style={{ gap: space[2] }}>
                      <MonoLabel>CORNER RADIUS</MonoLabel>
                      <View style={{ flexDirection: 'row', gap: space[2] }}>
                        {(['sharp', 'soft', 'round'] as const).map((r) => (
                          <Pressable
                            key={r}
                            onPress={() => handleValueChange(r)}
                            style={{
                              flex: 1,
                              paddingVertical: space[2],
                              alignItems: 'center',
                              borderRadius: radius.md,
                              borderWidth: 1,
                              borderColor: editValue === r ? colors.accent : colors.border,
                              backgroundColor:
                                editValue === r ? colors.surfaceElevated : colors.surface,
                            }}
                          >
                            <MonoLabel
                              style={{
                                color: editValue === r ? colors.accent : colors.textPrimary,
                                fontWeight: '700',
                              }}
                            >
                              {r.toUpperCase()}
                            </MonoLabel>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ) : null}

                  {/* Save Status Banner */}
                  {saveStatus ? (
                    <View
                      style={{
                        padding: space[3],
                        borderRadius: radius.md,
                        backgroundColor: saveStatus.includes('Error')
                          ? chrome.statusDanger
                          : colors.surfaceElevated,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <MonoLabel
                        style={{
                          color: saveStatus.includes('Error')
                            ? colors.background
                            : colors.accent,
                          fontWeight: '700',
                        }}
                      >
                        {saveStatus}
                      </MonoLabel>
                    </View>
                  ) : null}

                  {/* Actions */}
                  <View style={{ gap: space[2], paddingTop: space[2] }}>
                    <CmsButton
                      variant="solid"
                      label={isSaving ? 'Publishing to Firestore…' : 'Save & Publish Changes'}
                      icon={
                        isSaving ? (
                          <ActivityIndicator size="small" color={colors.background} />
                        ) : (
                          <Save size={16} color={colors.background} />
                        )
                      }
                      onPress={handleSaveAndPublish}
                      disabled={isSaving}
                    />

                    <CmsButton
                      variant="ghost"
                      label="Deselect Element"
                      onPress={() => setSelectedEl(null)}
                    />
                  </View>
                </View>
              ) : (
                /* No Element Selected: Helpful Prompts & Quick Shortcuts */
                <View style={{ gap: space[4] }}>
                  <SurfaceCard elevated style={{ gap: space[2] }}>
                    <MonoLabel color={colors.accent}>INSPECT MODE ACTIVE</MonoLabel>
                    <Text
                      style={{
                        fontSize: 14,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      Hover and click any highlighted box on the live website preview to inspect and edit its content in real time.
                    </Text>
                  </SurfaceCard>

                  <View style={{ gap: space[2] }}>
                    <MonoLabel>OR QUICK-INSPECT A SECTION</MonoLabel>
                    {QUICK_INSPECT_TARGETS.map((target) => (
                      <Pressable
                        key={target.field}
                        onPress={() => handleSelectQuickTarget(target)}
                        style={{
                          padding: space[3],
                          borderRadius: radius.md,
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceElevated,
                          gap: 2,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: '600',
                              color: colors.textPrimary,
                            }}
                          >
                            {target.title}
                          </Text>
                          <MonoLabel style={{ fontSize: 10, color: colors.accent }}>
                            [{target.type}]
                          </MonoLabel>
                        </View>
                        <BodyText small muted numberOfLines={1}>
                          {target.description}
                        </BodyText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      ) : (
        /* Mobile / Native Fallback */
        <View style={{ gap: space[4] }}>
          <SurfaceCard elevated style={{ gap: space[2] }}>
            <MonoLabel color={colors.accent}>DESKTOP SPLIT-SCREEN WORKBENCH</MonoLabel>
            <SectionTitle>Visual Studio Inspector</SectionTitle>
            <BodyText muted>
              The full two-way split-screen visual inspector with live hover bounds and viewport device emulation is optimized for desktop browsers at http://localhost:8081.
            </BodyText>
          </SurfaceCard>

          <View style={{ gap: space[2] }}>
            <MonoLabel>MOBILE QUICK-EDIT SHORTCUTS</MonoLabel>
            {QUICK_INSPECT_TARGETS.map((target) => (
              <Pressable
                key={target.field}
                onPress={() => handleSelectQuickTarget(target)}
                style={{
                  padding: space[3],
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  gap: 2,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                  {target.title}
                </Text>
                <BodyText small muted>
                  {target.description}
                </BodyText>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </ScreenScaffold>
  );
}
