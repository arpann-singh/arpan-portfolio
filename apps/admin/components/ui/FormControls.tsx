import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, Wand2, X } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { slugifyTitle } from '@/services/cms-helpers';
import type { ValidationIssue } from '@/services/contracts';
import { BodyText, CmsButton, MonoLabel, SectionTitle } from './CmsPrimitives';

export function ScreenScaffold({
  title,
  subtitle,
  onBack,
  rightSlot,
  footerSlot,
  refreshing = false,
  onRefresh,
  children,
}: {
  title: string;
  subtitle?: string | undefined;
  onBack?: (() => void) | undefined;
  rightSlot?: React.ReactNode | undefined;
  footerSlot?: React.ReactNode | undefined;
  refreshing?: boolean | undefined;
  onRefresh?: (() => void) | undefined;
  children: React.ReactNode;
}): React.JSX.Element {
  const { colors, space } = useCmsTheme();

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View
        style={{
          paddingHorizontal: space[4],
          paddingVertical: space[3],
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: space[3],
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], flex: 1 }}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowLeft size={20} color={colors.textPrimary} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            {subtitle ? <MonoLabel>{subtitle}</MonoLabel> : null}
            <SectionTitle style={{ flexShrink: 1 }}>{title}</SectionTitle>
          </View>
        </View>
        {rightSlot}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            padding: space[4],
            gap: space[4],
            paddingBottom: space[12],
          }}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.accent}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
        {footerSlot}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  helperText,
  errorText,
  multiline = false,
  minLines = 4,
  keyboardType,
  autoCapitalize = 'sentences',
  secureTextEntry = false,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string | undefined;
  helperText?: string | undefined;
  errorText?: string | undefined;
  multiline?: boolean | undefined;
  minLines?: number | undefined;
  keyboardType?: KeyboardTypeOptions | undefined;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters' | undefined;
  secureTextEntry?: boolean | undefined;
  editable?: boolean | undefined;
}): React.JSX.Element {
  const { colors, chrome, radius, space, typeScale } = useCmsTheme();

  return (
    <View style={{ gap: 6 }}>
      <MonoLabel>{label}</MonoLabel>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        secureTextEntry={secureTextEntry}
        editable={editable}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={{
          minHeight: multiline ? minLines * 24 : 48,
          paddingHorizontal: space[3],
          paddingVertical: space[3],
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: errorText ? chrome.statusDanger : colors.border,
          backgroundColor: editable ? colors.surface : colors.surfaceElevated,
          color: colors.textPrimary,
          fontSize: typeScale.body.fontSize,
        }}
      />
      {errorText ? (
        <BodyText small style={{ color: chrome.statusDanger }}>
          {errorText}
        </BodyText>
      ) : helperText ? (
        <BodyText small muted>
          {helperText}
        </BodyText>
      ) : null}
    </View>
  );
}

export function SlugField({
  value,
  sourceTitle,
  onChangeSlug,
}: {
  value: string;
  sourceTitle: string;
  onChangeSlug: (next: string) => void;
}): React.JSX.Element {
  const { colors, radius, space, typeScale } = useCmsTheme();

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <MonoLabel>URL Slug</MonoLabel>
        <Pressable
          onPress={() => onChangeSlug(slugifyTitle(sourceTitle))}
          accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}
        >
          <Wand2 size={14} color={colors.accent} />
          <MonoLabel color={colors.accent}>Generate from title</MonoLabel>
        </Pressable>
      </View>
      <TextInput
        value={value}
        onChangeText={(t) => onChangeSlug(slugifyTitle(t))}
        placeholder="e.g. kinetic-type-atlas"
        placeholderTextColor={colors.textSecondary}
        autoCapitalize="none"
        autoCorrect={false}
        style={{
          minHeight: 48,
          paddingHorizontal: space[3],
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          color: colors.textPrimary,
          fontSize: typeScale.body.fontSize,
        }}
      />
    </View>
  );
}

export function ChipsInputField({
  label,
  items,
  onChange,
  placeholder = 'Add item…',
}: {
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder?: string | undefined;
}): React.JSX.Element {
  const { colors, radius, space, typeScale } = useCmsTheme();
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const clean = draft.trim();
    if (!clean) {
      return;
    }
    if (!items.includes(clean)) {
      onChange([...items, clean]);
    }
    setDraft('');
  };

  return (
    <View style={{ gap: space[2] }}>
      <MonoLabel>{label}</MonoLabel>
      <View style={{ flexDirection: 'row', gap: space[2] }}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={handleAdd}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          style={{
            flex: 1,
            minHeight: 48,
            paddingHorizontal: space[3],
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            color: colors.textPrimary,
            fontSize: typeScale.body.fontSize,
          }}
        />
        <CmsButton
          label="Add"
          onPress={handleAdd}
          variant="outline"
          icon={<Plus size={16} color={colors.textPrimary} />}
        />
      </View>
      {items.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {items.map((item, idx) => (
            <Pressable
              key={`${item}-${idx}`}
              onPress={() => onChange(items.filter((_, i) => i !== idx))}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: space[3],
                paddingVertical: 6,
                borderRadius: radius.pill,
                backgroundColor: colors.surfaceElevated,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <BodyText small>{item}</BodyText>
              <X size={14} color={colors.textSecondary} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function SwitchRow({
  label,
  description,
  value,
  onValueChange,
  disabled = false,
}: {
  label: string;
  description?: string | undefined;
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean | undefined;
}): React.JSX.Element {
  const { colors, radius, space } = useCmsTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space[3],
        padding: space[3],
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        opacity: disabled ? 0.55 : 1,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <BodyText style={{ fontWeight: '600' }}>{label}</BodyText>
        {description ? (
          <BodyText small muted>
            {description}
          </BodyText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.border, true: colors.accent }}
        thumbColor={colors.textPrimary}
      />
    </View>
  );
}

export function SegmentPicker<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  disabled?: boolean | undefined;
}): React.JSX.Element {
  const { colors, radius, space } = useCmsTheme();

  return (
    <View style={{ gap: 6 }}>
      <MonoLabel>{label}</MonoLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active, disabled }}
              style={{
                minHeight: 42,
                paddingHorizontal: space[3],
                paddingVertical: space[2],
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: active ? colors.accent : colors.border,
                backgroundColor: active ? colors.accent : colors.surface,
                justifyContent: 'center',
                opacity: disabled ? 0.5 : 1,
              }}
            >
              <Text
                style={{
                  color: active ? colors.background : colors.textPrimary,
                  fontWeight: active ? '700' : '500',
                  fontSize: 13,
                }}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ValidationBanner({
  title,
  message,
  issues = [],
}: {
  title: string;
  message?: string | undefined;
  issues?: readonly ValidationIssue[] | undefined;
}): React.JSX.Element {
  const { chrome, colors, radius, space } = useCmsTheme();

  return (
    <View
      style={{
        padding: space[3],
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: chrome.statusDanger,
        backgroundColor: colors.surfaceElevated,
        gap: space[2],
      }}
    >
      <MonoLabel color={chrome.statusDanger}>{title}</MonoLabel>
      {message ? <BodyText small>{message}</BodyText> : null}
      {issues.map((issue, i) => (
        <BodyText key={i} small muted>
          • {issue.path.length > 0 ? `${issue.path.join('.')}: ` : ''}
          {issue.message}
        </BodyText>
      ))}
    </View>
  );
}
