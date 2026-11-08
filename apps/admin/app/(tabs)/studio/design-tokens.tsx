import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, RotateCcw } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminSession } from '@/hooks/use-admin-session';
import { useSingletonDocumentEditor } from '@/hooks/use-document-editor';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import {
  auditDesignTokensContrast,
  BUTTON_VARIANT_IDS,
  COLOR_ROLES,
  HEADING_SCALE_IDS,
  parseHexColor,
  RADIUS_SCALE_IDS,
  SECTION_LAYOUT_IDS,
  SPACING_SCALE_IDS,
  THEME_PRESET_IDS,
  THEME_PRESETS,
  TYPOGRAPHY_PRESET_IDS,
  type ButtonVariantId,
  type ColorRole,
  type HeadingScaleId,
  type RadiusScaleId,
  type SectionLayoutId,
  type SpacingScaleId,
  type ThemeMode,
  type ThemePresetId,
  type TypographyPresetId,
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
  ValidationBanner,
} from '@/components/ui/FormControls';

export default function DesignTokensEditorScreen(): React.JSX.Element {
  const router = useRouter();
  const { colors, chrome, radius, space } = useCmsTheme();
  const session = useAdminSession();
  const isOwner = session.status === 'authorized' && session.isOwner;

  const editor = useSingletonDocumentEditor('design_tokens');
  const { requestLeave } = useUnsavedChangesGuard(editor.isDirty, () => router.back());
  const [editingMode, setEditingMode] = useState<ThemeMode>('dark');

  const { draft, updateField } = editor;

  const contrastState = useMemo(() => {
    const invalidRoles: string[] = [];
    for (const mode of ['dark', 'light'] as const) {
      for (const role of COLOR_ROLES) {
        if (!parseHexColor(draft.colors[mode][role])) {
          invalidRoles.push(`${mode}.${role}`);
        }
      }
    }
    if (invalidRoles.length > 0) {
      return { validHex: false as const, invalidRoles, findings: [] };
    }
    return {
      validHex: true as const,
      invalidRoles: [],
      findings: auditDesignTokensContrast(draft.colors),
    };
  }, [draft.colors]);

  if (editor.isLoading) {
    return <LoadingScreen label="Loading design tokens…" />;
  }

  const activePalette = draft.colors[editingMode];

  return (
    <ScreenScaffold
      title="Theme Colors & Styling"
      subtitle="CONTROLS: GLOBAL LIGHT & DARK THEME COLORS, ACCENTS, BORDERS & CONTRAST"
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
          onPreview={() => void editor.previewPath('/design-system')}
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
          Controls the global CSS color variables for both Light and Dark themes. Changes affect
          every page on the website (backgrounds, project cards, buttons, text colors, and border strokes).
        </BodyText>
      </SurfaceCard>

      {editor.lastError && editor.lastError.issues.length > 0 ? (
        <ValidationBanner
          title={editor.lastError.title}
          message={editor.lastError.message}
          issues={editor.lastError.issues}
        />
      ) : null}

      {/* Curated Presets */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Curated Studio Palettes</SectionTitle>
        <BodyText small muted>
          Reset Light and Dark palettes together to an audited studio preset at any time.
        </BodyText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {THEME_PRESET_IDS.map((presetId: ThemePresetId) => {
            const preset = THEME_PRESETS[presetId];
            return (
              <CmsButton
                key={presetId}
                label={preset.label}
                compact
                disabled={!isOwner}
                variant={draft.basePreset === presetId ? 'solid' : 'outline'}
                icon={
                  <RotateCcw
                    size={14}
                    color={draft.basePreset === presetId ? colors.background : colors.textPrimary}
                  />
                }
                onPress={() =>
                  updateField((d) => ({
                    ...d,
                    basePreset: presetId,
                    colors: {
                      dark: { ...preset.colors.dark },
                      light: { ...preset.colors.light },
                    },
                  }))
                }
              />
            );
          })}
        </View>
      </SurfaceCard>

      {/* Live Preview Specimen */}
      <View
        style={{
          padding: space[4],
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: parseHexColor(activePalette.border) ? activePalette.border : colors.border,
          backgroundColor: parseHexColor(activePalette.background)
            ? activePalette.background
            : colors.background,
          gap: space[2],
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: '700',
            letterSpacing: 1,
            textTransform: 'uppercase',
            color: parseHexColor(activePalette.accent) ? activePalette.accent : colors.accent,
          }}
        >
          CREATIVE / STUDIO • {editingMode.toUpperCase()} PREVIEW
        </Text>
        <Text
          style={{
            fontSize: 24,
            fontWeight: '700',
            color: parseHexColor(activePalette.textPrimary)
              ? activePalette.textPrimary
              : colors.textPrimary,
          }}
        >
          THINK. DESIGN. CREATE.
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: parseHexColor(activePalette.textSecondary)
              ? activePalette.textSecondary
              : colors.textSecondary,
          }}
        >
          An exploration of design, technology and visual storytelling.
        </Text>
      </View>

      {/* WCAG 2.1 Contrast Gate */}
      <SurfaceCard style={{ gap: space[2] }}>
        <SectionTitle>WCAG 2.1 Contrast Audit</SectionTitle>
        {!contrastState.validHex ? (
          <BodyText small style={{ color: chrome.statusDanger }}>
            Enter 6-digit hex values (e.g. RRGGBB with leading #) for:{' '}
            {contrastState.invalidRoles.join(', ')}
          </BodyText>
        ) : contrastState.findings.length === 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
            <CheckCircle2 size={18} color={chrome.statusSuccess} />
            <BodyText small style={{ color: chrome.statusSuccess }}>
              All Light & Dark foreground/surface pairs pass WCAG contrast thresholds.
            </BodyText>
          </View>
        ) : (
          contrastState.findings.map((finding, idx) => (
            <BodyText
              key={idx}
              small
              style={{
                color: finding.level === 'error' ? chrome.statusDanger : chrome.statusWarning,
              }}
            >
              • [{finding.mode.toUpperCase()} {finding.level.toUpperCase()}] {finding.foreground} on{' '}
              {finding.background}: {finding.ratio}:1 (min {finding.required}:1)
            </BodyText>
          ))
        )}
      </SurfaceCard>

      {/* Semantic Color Roles */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SegmentPicker<ThemeMode>
          label="Editing Palette Mode"
          options={[
            { value: 'dark', label: 'Dark Theme' },
            { value: 'light', label: 'Light Theme' },
          ]}
          value={editingMode}
          onChange={setEditingMode}
        />

        {COLOR_ROLES.map((role: ColorRole) => {
          const hex = activePalette[role];
          const valid = Boolean(parseHexColor(hex));
          return (
            <View
              key={role}
              style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space[2] }}
            >
              <View
                style={{
                  width: 44,
                  height: 48,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: valid ? hex : colors.surfaceElevated,
                }}
              />
              <View style={{ flex: 1 }}>
                <FormField
                  label={`${editingMode}.${role}`}
                  value={hex}
                  editable={isOwner}
                  autoCapitalize="characters"
                  onChangeText={(next) =>
                    updateField((d) => ({
                      ...d,
                      colors: {
                        ...d.colors,
                        [editingMode]: {
                          ...d.colors[editingMode],
                          [role]: next,
                        },
                      },
                    }))
                  }
                />
              </View>
            </View>
          );
        })}
      </SurfaceCard>

      {/* Typography, Rhythm & Layout Tokens */}
      <SurfaceCard style={{ gap: space[3] }}>
        <SectionTitle>Typography, Scale & Spatial Rhythm</SectionTitle>
        <SegmentPicker<TypographyPresetId>
          label="Typography Pairing"
          disabled={!isOwner}
          options={TYPOGRAPHY_PRESET_IDS.map((id) => ({ value: id, label: id }))}
          value={draft.typography}
          onChange={(typography) => updateField((d) => ({ ...d, typography }))}
        />
        <SegmentPicker<HeadingScaleId>
          label="Display Heading Scale"
          disabled={!isOwner}
          options={HEADING_SCALE_IDS.map((id) => ({ value: id, label: id.toUpperCase() }))}
          value={draft.headingScale}
          onChange={(headingScale) => updateField((d) => ({ ...d, headingScale }))}
        />
        <SegmentPicker<SpacingScaleId>
          label="Section Spacing Scale"
          disabled={!isOwner}
          options={SPACING_SCALE_IDS.map((id) => ({ value: id, label: id.toUpperCase() }))}
          value={draft.spacing}
          onChange={(spacing) => updateField((d) => ({ ...d, spacing }))}
        />
        <SegmentPicker<RadiusScaleId>
          label="Corner Radius Scale"
          disabled={!isOwner}
          options={RADIUS_SCALE_IDS.map((id) => ({ value: id, label: id.toUpperCase() }))}
          value={draft.radius}
          onChange={(rad) => updateField((d) => ({ ...d, radius: rad }))}
        />
        <SegmentPicker<ButtonVariantId>
          label="Primary Button Style"
          disabled={!isOwner}
          options={BUTTON_VARIANT_IDS.map((id) => ({ value: id, label: id.toUpperCase() }))}
          value={draft.buttonVariant}
          onChange={(buttonVariant) => updateField((d) => ({ ...d, buttonVariant }))}
        />
        <SegmentPicker<SectionLayoutId>
          label="Editorial Section Alignment"
          disabled={!isOwner}
          options={SECTION_LAYOUT_IDS.map((id) => ({ value: id, label: id.toUpperCase() }))}
          value={draft.sectionLayout}
          onChange={(sectionLayout) => updateField((d) => ({ ...d, sectionLayout }))}
        />
      </SurfaceCard>
    </ScreenScaffold>
  );
}
