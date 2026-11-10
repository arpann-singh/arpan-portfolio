import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import type { AdminRole, ContactMessageStatus, ContentStatus } from '@/services/contracts';

/* -------------------------------------------------------------------------- */
/*                                 Typography                                 */
/* -------------------------------------------------------------------------- */

/** M3 "label small" — used for overlines, eyebrows and metadata. */
export function MonoLabel({
  children,
  color,
  style,
  numberOfLines,
}: {
  children: React.ReactNode;
  color?: string | undefined;
  style?: StyleProp<TextStyle> | undefined;
  numberOfLines?: number | undefined;
}): React.JSX.Element {
  const { md, type } = useCmsTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          ...type.labelSm,
          color: color ?? md.onSurfaceVariant,
          textTransform: 'uppercase',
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
  const { md, type } = useCmsTheme();
  return <Text style={[{ ...type.headlineLg, color: md.onSurface }, style]}>{children}</Text>;
}

export function SectionTitle({
  children,
  style,
  numberOfLines,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle> | undefined;
  numberOfLines?: number | undefined;
}): React.JSX.Element {
  const { md, type } = useCmsTheme();
  return (
    <Text numberOfLines={numberOfLines} style={[{ ...type.titleLg, color: md.onSurface }, style]}>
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
  const { md, type } = useCmsTheme();
  const scale = small ? type.bodyMd : type.bodyLg;
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ ...scale, color: muted ? md.onSurfaceVariant : md.onSurface }, style]}
    >
      {children}
    </Text>
  );
}

/** Section header used above grouped content: small primary overline + optional action. */
export function SectionHeader({
  title,
  overline,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  overline?: string | undefined;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  style?: StyleProp<ViewStyle> | undefined;
}): React.JSX.Element {
  const { md, type, space } = useCmsTheme();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          paddingHorizontal: space[1],
          gap: space[3],
        },
        style,
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        {overline ? <MonoLabel color={md.primary}>{overline}</MonoLabel> : null}
        <Text style={{ ...type.titleMd, color: md.onSurface }}>{title}</Text>
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          hitSlop={8}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={{ ...type.labelLg, color: md.primary }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Surfaces                                 */
/* -------------------------------------------------------------------------- */

export type SurfaceTone = 'low' | 'container' | 'high' | 'primary' | 'tertiary' | 'outlined';

/** M3 card. `elevated` → surfaceContainer + soft shadow; default → filled low container. */
export function SurfaceCard({
  children,
  elevated = false,
  tone,
  style,
  onPress,
}: {
  children: React.ReactNode;
  elevated?: boolean | undefined;
  tone?: SurfaceTone | undefined;
  style?: StyleProp<ViewStyle> | undefined;
  onPress?: (() => void) | undefined;
}): React.JSX.Element {
  const { md, shape, space } = useCmsTheme();
  const resolvedTone: SurfaceTone = tone ?? (elevated ? 'container' : 'low');

  const backgroundColor =
    resolvedTone === 'primary'
      ? md.primaryContainer
      : resolvedTone === 'tertiary'
        ? md.tertiaryContainer
        : resolvedTone === 'high'
          ? md.surfaceContainerHigh
          : resolvedTone === 'container'
            ? md.surfaceContainer
            : resolvedTone === 'outlined'
              ? md.surface
              : md.surfaceContainerLow;

  const cardStyle: ViewStyle = {
    backgroundColor,
    borderRadius: shape.xl - 8,
    padding: space[4],
    overflow: 'hidden',
    ...(resolvedTone === 'outlined' ? { borderWidth: 1, borderColor: md.outlineVariant } : null),
    ...(elevated
      ? {
          shadowColor: md.shadow,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.12,
          shadowRadius: 8,
          elevation: 2,
        }
      : null),
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        android_ripple={{ color: md.ripple }}
        style={({ pressed }) => [cardStyle, pressed && { opacity: 0.92 }, style]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
}

/* -------------------------------------------------------------------------- */
/*                                   Buttons                                  */
/* -------------------------------------------------------------------------- */

export type CmsButtonVariant = 'solid' | 'tonal' | 'outline' | 'ghost' | 'danger';

/** M3 common button — fully rounded pill. solid=filled, tonal=filled tonal, outline, ghost=text. */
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
  const { md, shape, space, type } = useCmsTheme();
  const isDisabled = disabled || loading;

  const bg =
    variant === 'solid'
      ? md.primary
      : variant === 'danger'
        ? md.error
        : variant === 'tonal'
          ? md.secondaryContainer
          : 'transparent';

  const textColor =
    variant === 'solid'
      ? md.onPrimary
      : variant === 'danger'
        ? md.onError
        : variant === 'tonal'
          ? md.onSecondaryContainer
          : variant === 'ghost'
            ? md.primary
            : md.primary;

  const ripple = variant === 'solid' || variant === 'danger' ? md.rippleOnPrimary : md.ripple;

  return (
    <View
      style={[
        { borderRadius: shape.full, overflow: 'hidden', opacity: isDisabled ? 0.42 : 1 },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        android_ripple={{ color: ripple }}
        style={({ pressed }) => ({
          minHeight: compact ? 38 : 48,
          paddingHorizontal: compact ? space[4] : space[6],
          borderRadius: shape.full,
          backgroundColor: bg,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: md.outline,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space[2],
          opacity: pressed ? 0.9 : 1,
        })}
      >
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : (
          <>
            {icon}
            <Text
              numberOfLines={1}
              style={{ ...(compact ? type.labelMd : type.labelLg), color: textColor }}
            >
              {label}
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

export type IconButtonVariant = 'standard' | 'tonal' | 'filled' | 'outlined';

/** M3 icon button (40dp visual, 48dp touch target). */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'standard',
  size = 40,
  disabled = false,
  style,
}: {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: IconButtonVariant | undefined;
  size?: number | undefined;
  disabled?: boolean | undefined;
  style?: StyleProp<ViewStyle> | undefined;
}): React.JSX.Element {
  const { md, shape } = useCmsTheme();
  const bg =
    variant === 'filled'
      ? md.primary
      : variant === 'tonal'
        ? md.secondaryContainer
        : 'transparent';
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: shape.full,
          overflow: 'hidden',
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        disabled={disabled}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        android_ripple={{ color: variant === 'filled' ? md.rippleOnPrimary : md.ripple }}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg,
          borderRadius: shape.full,
          borderWidth: variant === 'outlined' ? 1 : 0,
          borderColor: md.outlineVariant,
        }}
      >
        {icon}
      </Pressable>
    </View>
  );
}

/** M3 assist / filter chip (pill shaped). */
export function Chip({
  label,
  onPress,
  selected = false,
  icon,
  style,
}: {
  label: string;
  onPress?: (() => void) | undefined;
  selected?: boolean | undefined;
  icon?: React.ReactNode | undefined;
  style?: StyleProp<ViewStyle> | undefined;
}): React.JSX.Element {
  const { md, shape, space, type } = useCmsTheme();
  return (
    <View style={[{ borderRadius: shape.full, overflow: 'hidden' }, style]}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        android_ripple={{ color: md.ripple }}
        style={{
          minHeight: 34,
          paddingHorizontal: space[3],
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          borderRadius: shape.full,
          backgroundColor: selected ? md.secondaryContainer : 'transparent',
          borderWidth: 1,
          borderColor: selected ? md.secondaryContainer : md.outlineVariant,
        }}
      >
        {icon}
        <Text
          numberOfLines={1}
          style={{
            ...type.labelMd,
            color: selected ? md.onSecondaryContainer : md.onSurfaceVariant,
          }}
        >
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  List items                                */
/* -------------------------------------------------------------------------- */

/** Rounded tonal square holding an icon (M3 list leading element). */
export function IconTile({
  icon: Icon,
  tone = 'primary',
  size = 44,
}: {
  icon: React.ComponentType<{ size: number; color: string }>;
  tone?: 'primary' | 'secondary' | 'tertiary' | 'neutral' | undefined;
  size?: number | undefined;
}): React.JSX.Element {
  const { md, shape } = useCmsTheme();
  const bg =
    tone === 'primary'
      ? md.primaryContainer
      : tone === 'tertiary'
        ? md.tertiaryContainer
        : tone === 'secondary'
          ? md.secondaryContainer
          : md.surfaceContainerHighest;
  const fg =
    tone === 'primary'
      ? md.onPrimaryContainer
      : tone === 'tertiary'
        ? md.onTertiaryContainer
        : tone === 'secondary'
          ? md.onSecondaryContainer
          : md.onSurfaceVariant;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: shape.md + 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={Math.round(size * 0.47)} color={fg} />
    </View>
  );
}

/** M3 two-line list item with leading icon tile and trailing chevron/slot. */
export function ListItem({
  title,
  subtitle,
  overline,
  icon,
  iconTone,
  trailing,
  onPress,
  showChevron = true,
  style,
}: {
  title: string;
  subtitle?: string | undefined;
  overline?: string | undefined;
  icon?: React.ComponentType<{ size: number; color: string }> | undefined;
  iconTone?: 'primary' | 'secondary' | 'tertiary' | 'neutral' | undefined;
  trailing?: React.ReactNode | undefined;
  onPress?: (() => void) | undefined;
  showChevron?: boolean | undefined;
  style?: StyleProp<ViewStyle> | undefined;
}): React.JSX.Element {
  const { md, space, type } = useCmsTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      android_ripple={{ color: md.ripple }}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[3],
          paddingVertical: space[3],
          paddingHorizontal: space[4],
          opacity: pressed ? 0.94 : 1,
        },
        style,
      ]}
    >
      {icon ? <IconTile icon={icon} tone={iconTone} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        {overline ? <MonoLabel numberOfLines={1}>{overline}</MonoLabel> : null}
        <Text numberOfLines={1} style={{ ...type.titleMd, color: md.onSurface }}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} style={{ ...type.bodyMd, color: md.onSurfaceVariant }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress && showChevron ? <ChevronRight size={20} color={md.onSurfaceVariant} /> : null}
    </Pressable>
  );
}

/** Groups list items in one rounded container with hairline dividers (M3 list). */
export function ListGroup({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle> | undefined;
}): React.JSX.Element {
  const { md, shape } = useCmsTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View
      style={[
        {
          backgroundColor: md.surfaceContainerLow,
          borderRadius: shape.xl - 8,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {items.map((child, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 ? (
            <View style={{ height: 1, backgroundColor: md.outlineVariant, marginLeft: 72, opacity: 0.6 }} />
          ) : null}
          {child}
        </React.Fragment>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Status & state                              */
/* -------------------------------------------------------------------------- */

export function StatusPill({
  status,
  hasUnpublishedChanges = false,
}: {
  status: ContentStatus | ContactMessageStatus | AdminRole;
  hasUnpublishedChanges?: boolean | undefined;
}): React.JSX.Element {
  const { md, shape, type } = useCmsTheme();

  let label: string = status;
  let bg = md.surfaceContainerHighest;
  let fg = md.onSurfaceVariant;

  if (status === 'published') {
    label = hasUnpublishedChanges ? 'Live · edited' : 'Published';
    bg = hasUnpublishedChanges ? md.warningContainer : md.successContainer;
    fg = hasUnpublishedChanges ? md.onWarningContainer : md.onSuccessContainer;
  } else if (status === 'draft') {
    label = 'Draft';
    bg = md.primaryContainer;
    fg = md.onPrimaryContainer;
  } else if (status === 'archived' || status === 'spam') {
    label = status === 'spam' ? 'Spam' : 'Archived';
    bg = md.errorContainer;
    fg = md.onErrorContainer;
  } else if (status === 'new') {
    label = 'Unread';
    bg = md.tertiaryContainer;
    fg = md.onTertiaryContainer;
  } else if (status === 'replied') {
    label = 'Replied';
    bg = md.successContainer;
    fg = md.onSuccessContainer;
  } else if (status === 'owner') {
    label = 'Owner';
    bg = md.primaryContainer;
    fg = md.onPrimaryContainer;
  } else {
    label = status.charAt(0).toUpperCase() + status.slice(1);
  }

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: shape.full,
        backgroundColor: bg,
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      <Text style={{ ...type.labelMd, color: fg }}>{label}</Text>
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
    <SurfaceCard tone="outlined" style={{ gap: space[2], alignItems: 'flex-start', padding: space[5] }}>
      {eyebrow ? <MonoLabel>{eyebrow}</MonoLabel> : null}
      <SectionTitle style={{ fontSize: 18, lineHeight: 24 }}>{title}</SectionTitle>
      <BodyText muted small>
        {description}
      </BodyText>
      {actionLabel && onAction ? (
        <CmsButton
          label={actionLabel}
          onPress={onAction}
          variant="tonal"
          compact
          style={{ marginTop: space[2] }}
        />
      ) : null}
    </SurfaceCard>
  );
}

export function LoadingScreen({ label = 'Loading studio data…' }: { label?: string | undefined }) {
  const { md, space, type } = useCmsTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: md.surface,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space[4],
        padding: space[6],
      }}
    >
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: md.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={md.onPrimaryContainer} />
      </View>
      <Text style={{ ...type.bodyMd, color: md.onSurfaceVariant }}>{label}</Text>
    </View>
  );
}
