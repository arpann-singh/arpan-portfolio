import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import type { AdminRole, ContactMessageStatus, ContentStatus } from '@/services/contracts';

export function MonoLabel({
  children,
  color,
  style,
}: {
  children: React.ReactNode;
  color?: string | undefined;
  style?: StyleProp<TextStyle> | undefined;
}): React.JSX.Element {
  const { colors, typeScale } = useCmsTheme();
  return (
    <Text
      style={[
        {
          fontSize: typeScale.mono.fontSize,
          lineHeight: typeScale.mono.lineHeight,
          letterSpacing: typeScale.mono.letterSpacing,
          color: color ?? colors.textSecondary,
          textTransform: 'uppercase',
          fontWeight: '600',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function DisplayHeading({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle> | undefined;
}): React.JSX.Element {
  const { colors, typeScale } = useCmsTheme();
  return (
    <Text
      style={[
        {
          fontSize: typeScale.display.fontSize,
          lineHeight: typeScale.display.lineHeight,
          letterSpacing: typeScale.display.letterSpacing,
          color: colors.textPrimary,
          fontWeight: '700',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function SectionTitle({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle> | undefined;
}): React.JSX.Element {
  const { colors, typeScale } = useCmsTheme();
  return (
    <Text
      style={[
        {
          fontSize: typeScale.titleMd.fontSize,
          lineHeight: typeScale.titleMd.lineHeight,
          letterSpacing: typeScale.titleMd.letterSpacing,
          color: colors.textPrimary,
          fontWeight: '700',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function BodyText({
  children,
  muted = false,
  small = false,
  numberOfLines,
  style,
}: {
  children: React.ReactNode;
  muted?: boolean | undefined;
  small?: boolean | undefined;
  numberOfLines?: number | undefined;
  style?: StyleProp<TextStyle> | undefined;
}): React.JSX.Element {
  const { colors, typeScale } = useCmsTheme();
  const scale = small ? typeScale.bodySm : typeScale.body;
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontSize: scale.fontSize,
          lineHeight: scale.lineHeight,
          color: muted ? colors.textSecondary : colors.textPrimary,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function SurfaceCard({
  children,
  elevated = false,
  style,
  onPress,
}: {
  children: React.ReactNode;
  elevated?: boolean | undefined;
  style?: StyleProp<ViewStyle> | undefined;
  onPress?: (() => void) | undefined;
}): React.JSX.Element {
  const { colors, radius, space } = useCmsTheme();
  const cardStyle: ViewStyle = {
    backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.md,
    padding: space[4],
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [cardStyle, pressed && { opacity: 0.85 }, style]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
}

export type CmsButtonVariant = 'solid' | 'outline' | 'ghost' | 'danger';

export function CmsButton({
  label,
  onPress,
  variant = 'solid',
  loading = false,
  disabled = false,
  compact = false,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: CmsButtonVariant | undefined;
  loading?: boolean | undefined;
  disabled?: boolean | undefined;
  compact?: boolean | undefined;
  icon?: React.ReactNode | undefined;
  style?: StyleProp<ViewStyle> | undefined;
}): React.JSX.Element {
  const { colors, chrome, radius, space, typeScale } = useCmsTheme();
  const isDisabled = disabled || loading;

  const bg =
    variant === 'solid'
      ? colors.accent
      : variant === 'danger'
        ? chrome.statusDanger
        : 'transparent';

  const borderColor =
    variant === 'outline'
      ? colors.border
      : variant === 'danger'
        ? chrome.statusDanger
        : variant === 'solid'
          ? colors.accent
          : 'transparent';

  const textColor =
    variant === 'solid' || variant === 'danger' ? colors.background : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        {
          minHeight: compact ? 40 : 48,
          paddingHorizontal: compact ? space[3] : space[4],
          paddingVertical: compact ? space[2] : space[3],
          borderRadius: radius.sm,
          backgroundColor: bg,
          borderWidth: variant === 'ghost' ? 0 : 1,
          borderColor,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space[2],
          opacity: isDisabled ? 0.45 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon}
          <Text
            style={{
              color: textColor,
              fontSize: compact ? typeScale.bodySm.fontSize : typeScale.body.fontSize,
              fontWeight: '600',
            }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function StatusPill({
  status,
  hasUnpublishedChanges = false,
}: {
  status: ContentStatus | ContactMessageStatus | AdminRole;
  hasUnpublishedChanges?: boolean | undefined;
}): React.JSX.Element {
  const { colors, chrome, radius, space } = useCmsTheme();

  let label = status.toUpperCase();
  let tone = colors.textSecondary;

  if (status === 'published') {
    label = hasUnpublishedChanges ? 'LIVE • DRAFT EDITED' : 'PUBLISHED';
    tone = hasUnpublishedChanges ? chrome.statusWarning : chrome.statusSuccess;
  } else if (status === 'draft') {
    tone = colors.accent;
  } else if (status === 'archived' || status === 'spam') {
    tone = chrome.statusDanger;
  } else if (status === 'new') {
    label = 'UNREAD';
    tone = colors.accentSecondary;
  } else if (status === 'replied') {
    tone = chrome.statusSuccess;
  } else if (status === 'owner') {
    tone = colors.accent;
  }

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: space[2],
        paddingVertical: 3,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: tone,
      }}
    >
      <MonoLabel color={tone} style={{ fontSize: 10 }}>
        {label}
      </MonoLabel>
    </View>
  );
}

export function EmptyStateCard({
  eyebrow,
  title,
  description,
  actionLabel,
  onAction,
}: {
  eyebrow?: string | undefined;
  title: string;
  description: string;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
}): React.JSX.Element {
  const { space } = useCmsTheme();
  return (
    <SurfaceCard style={{ gap: space[2], alignItems: 'flex-start' }}>
      {eyebrow ? <MonoLabel>{eyebrow}</MonoLabel> : null}
      <SectionTitle>{title}</SectionTitle>
      <BodyText muted small>
        {description}
      </BodyText>
      {actionLabel && onAction ? (
        <CmsButton
          label={actionLabel}
          onPress={onAction}
          variant="outline"
          compact
          style={{ marginTop: space[2] }}
        />
      ) : null}
    </SurfaceCard>
  );
}

export function LoadingScreen({ label = 'Loading studio data…' }: { label?: string | undefined }) {
  const { colors, space } = useCmsTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space[3],
        padding: space[6],
      }}
    >
      <ActivityIndicator size="large" color={colors.accent} />
      <MonoLabel>{label}</MonoLabel>
    </View>
  );
}
