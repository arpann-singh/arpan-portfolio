import React, { useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type KeyboardTypeOptions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, ArrowLeft, Check, Moon, Plus, Sun, Wand2, X } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { slugifyTitle } from '@/services/cms-helpers';
import type { ValidationIssue } from '@/services/contracts';
import { BodyText, IconButton, MonoLabel } from './CmsPrimitives';

/** Height reserved at the bottom of root tab screens for the floating pill navigation bar. */
export const FLOATING_NAV_CLEARANCE = 112;

/**
 * M3 screen scaffold: compact top app bar + large headline that scrolls away and
 * cross-fades into the bar title (Material "medium top app bar" behaviour).
 */
export function ScreenScaffold({
  title,
  subtitle,
  onBack,
  rightSlot,
  footerSlot,
  refreshing = false,
  onRefresh,
  showThemeToggle = true,
  children,
}: {
  title: string;
  subtitle?: string | undefined;
  onBack?: (() => void) | undefined;
  rightSlot?: React.ReactNode | undefined;
  footerSlot?: React.ReactNode | undefined;
  refreshing?: boolean | undefined;
  onRefresh?: (() => void) | undefined;
  showThemeToggle?: boolean | undefined;
  children: React.ReactNode;
}): React.JSX.Element {
  const { md, space, type, resolvedMode, setPreference } = useCmsTheme();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;

  const barTitleOpacity = scrollY.interpolate({
    inputRange: [40, 80],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const barFillOpacity = scrollY.interpolate({
    inputRange: [0, 24],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ flex: 1, backgroundColor: md.surface }}>
      {/* Top app bar */}
      <View style={{ paddingTop: insets.top, zIndex: 2 }}>
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: md.surfaceContainer,
            opacity: barFillOpacity,
          }}
        />
        <View
          style={{
            height: 60,
            paddingHorizontal: space[2],
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[1],
          }}
        >
          {onBack ? (
            <IconButton
              icon={<ArrowLeft size={22} color={md.onSurface} />}
              onPress={onBack}
              accessibilityLabel="Go back"
              size={44}
            />
          ) : (
            <View style={{ width: space[2] }} />
          )}
          <Animated.Text
            numberOfLines={1}
            style={{
              flex: 1,
              ...type.titleLg,
              color: md.onSurface,
              opacity: barTitleOpacity,
              paddingHorizontal: space[1],
            }}
          >
            {title}
          </Animated.Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space[2],
              paddingRight: space[2],
            }}
          >
            {showThemeToggle ? (
              <IconButton
                icon={
                  resolvedMode === 'dark' ? (
                    <Sun size={18} color={md.onSecondaryContainer} />
                  ) : (
                    <Moon size={18} color={md.onSecondaryContainer} />
                  )
                }
                onPress={() => setPreference(resolvedMode === 'dark' ? 'light' : 'dark')}
                accessibilityLabel={
                  resolvedMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
                }
                variant="tonal"
                size={38}
              />
            ) : null}
            {rightSlot}
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.ScrollView
          contentContainerStyle={{
            width: '100%',
            maxWidth: isDesktop ? 1080 : undefined,
            alignSelf: 'center',
            paddingHorizontal: isDesktop ? space[6] : space[4],
            paddingTop: isDesktop ? space[3] : space[1],
            gap: space[4],
            paddingBottom: footerSlot
              ? space[8]
              : isDesktop
                ? space[8]
                : FLOATING_NAV_CLEARANCE + insets.bottom,
          }}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
            useNativeDriver: true,
          })}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={md.primary}
                colors={[md.primary]}
                progressBackgroundColor={md.surfaceContainerHigh}
              />
            ) : undefined
          }
        >
          {/* Large headline */}
          <View style={{ gap: 4, paddingHorizontal: space[1], paddingBottom: space[1] }}>
            {subtitle ? <MonoLabel color={md.primary}>{subtitle}</MonoLabel> : null}
            <Text style={{ ...type.headlineMd, color: md.onSurface }}>{title}</Text>
          </View>
          {children}
        </Animated.ScrollView>
        {footerSlot ? <View style={{ paddingBottom: insets.bottom, backgroundColor: md.surfaceContainer }}>{footerSlot}</View> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { md, type } = useCmsTheme();
  return <Text style={{ ...type.labelLg, color: md.onSurfaceVariant, paddingHorizontal: 4 }}>{children}</Text>;
}

function useFieldChrome(focused: boolean, hasError: boolean, editable = true) {
  const { md, shape, space, type } = useCmsTheme();
  return {
    minHeight: 52,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    borderRadius: shape.md + 2,
    borderWidth: 2,
    borderColor: hasError ? md.error : focused ? md.primary : 'transparent',
    backgroundColor: editable ? md.surfaceContainerHighest : md.surfaceContainer,
    color: md.onSurface,
    fontSize: type.bodyLg.fontSize,
  } as const;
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
  const { md } = useCmsTheme();
  const [focused, setFocused] = useState(false);
  const chrome = useFieldChrome(focused, Boolean(errorText), editable);

  return (
    <View style={{ gap: 6 }}>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={md.outline}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        secureTextEntry={secureTextEntry}
        editable={editable}
        selectionColor={md.primary}
        cursorColor={md.primary}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={{ ...chrome, minHeight: multiline ? minLines * 24 : chrome.minHeight }}
      />
      {errorText ? (
        <BodyText small style={{ color: md.error, paddingHorizontal: 4 }}>
          {errorText}
        </BodyText>
      ) : helperText ? (
        <BodyText small muted style={{ paddingHorizontal: 4 }}>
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
  const { md, type, shape } = useCmsTheme();
  const [focused, setFocused] = useState(false);
  const chrome = useFieldChrome(focused, false);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <FieldLabel>URL slug</FieldLabel>
        <Pressable
          onPress={() => onChangeSlug(slugifyTitle(sourceTitle))}
          accessibilityRole="button"
          android_ripple={{ color: md.ripple }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingVertical: 6,
            paddingHorizontal: 10,
            borderRadius: shape.full,
            backgroundColor: md.secondaryContainer,
            overflow: 'hidden',
          }}
        >
          <Wand2 size={14} color={md.onSecondaryContainer} />
          <Text style={{ ...type.labelMd, color: md.onSecondaryContainer }}>From title</Text>
        </Pressable>
      </View>
      <TextInput
        value={value}
        onChangeText={(t) => onChangeSlug(slugifyTitle(t))}
        placeholder="e.g. kinetic-type-atlas"
        placeholderTextColor={md.outline}
        autoCapitalize="none"
        autoCorrect={false}
        selectionColor={md.primary}
        cursorColor={md.primary}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={chrome}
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
  const { md, shape, space, type } = useCmsTheme();
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const chrome = useFieldChrome(focused, false);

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
      <FieldLabel>{label}</FieldLabel>
      <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={handleAdd}
          placeholder={placeholder}
          placeholderTextColor={md.outline}
          selectionColor={md.primary}
          cursorColor={md.primary}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{ ...chrome, flex: 1 }}
        />
        <IconButton
          icon={<Plus size={22} color={md.onPrimary} />}
          onPress={handleAdd}
          accessibilityLabel={`Add ${label}`}
          variant="filled"
          size={52}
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
              android_ripple={{ color: md.ripple }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingLeft: space[3],
                paddingRight: space[2],
                minHeight: 34,
                borderRadius: shape.full,
                backgroundColor: md.secondaryContainer,
                overflow: 'hidden',
              }}
            >
              <Text style={{ ...type.labelLg, color: md.onSecondaryContainer }}>{item}</Text>
              <X size={16} color={md.onSecondaryContainer} />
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
  const { md, shape, space, type } = useCmsTheme();

  return (
    <Pressable
      onPress={() => !disabled && onValueChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      android_ripple={{ color: md.ripple }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space[3],
        paddingVertical: space[3],
        paddingHorizontal: space[4],
        borderRadius: shape.lg + 4,
        backgroundColor: md.surfaceContainerLow,
        opacity: disabled ? 0.5 : 1,
        overflow: 'hidden',
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ ...type.titleSm, color: md.onSurface }}>{label}</Text>
        {description ? (
          <Text style={{ ...type.bodyMd, color: md.onSurfaceVariant }}>{description}</Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: md.surfaceContainerHighest, true: md.primary }}
        thumbColor={value ? md.onPrimary : md.outline}
        ios_backgroundColor={md.surfaceContainerHighest}
      />
    </Pressable>
  );
}

/** M3 filter chips acting as a single-select segmented control. */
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
  const { md, shape, space, type } = useCmsTheme();

  return (
    <View style={{ gap: space[2] }}>
      <FieldLabel>{label}</FieldLabel>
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
              android_ripple={{ color: md.ripple }}
              style={{
                minHeight: 38,
                paddingHorizontal: space[4],
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                borderRadius: shape.full,
                borderWidth: 1,
                borderColor: active ? md.secondaryContainer : md.outlineVariant,
                backgroundColor: active ? md.secondaryContainer : 'transparent',
                opacity: disabled ? 0.5 : 1,
                overflow: 'hidden',
              }}
            >
              {active ? <Check size={16} color={md.onSecondaryContainer} /> : null}
              <Text
                style={{
                  ...type.labelLg,
                  color: active ? md.onSecondaryContainer : md.onSurfaceVariant,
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
  const { md, shape, space, type } = useCmsTheme();

  return (
    <View
      style={{
        padding: space[4],
        borderRadius: shape.lg + 4,
        backgroundColor: md.errorContainer,
        gap: space[2],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <AlertTriangle size={18} color={md.onErrorContainer} />
        <Text style={{ ...type.titleSm, color: md.onErrorContainer, flex: 1 }}>{title}</Text>
      </View>
      {message ? <Text style={{ ...type.bodyMd, color: md.onErrorContainer }}>{message}</Text> : null}
      {issues.map((issue, i) => (
        <Text key={i} style={{ ...type.bodyMd, color: md.onErrorContainer, opacity: 0.85 }}>
          • {issue.path.length > 0 ? `${issue.path.join('.')}: ` : ''}
          {issue.message}
        </Text>
      ))}
    </View>
  );
}
