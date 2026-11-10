import React, { useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Briefcase,
  Crosshair,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';

type IconComponent = React.ComponentType<{ size: number; color: string; strokeWidth?: number }>;

/** Short, minimalist labels — only the active destination shows its label. */
const TAB_META: Record<string, { label: string; a11y: string; icon: IconComponent }> = {
  index: { label: 'Home', a11y: 'Dashboard', icon: LayoutDashboard },
  portfolio: { label: 'Works', a11y: 'Works and posts', icon: Briefcase },
  studio: { label: 'Site', a11y: 'Site and pages', icon: Globe },
  inspector: { label: 'Visual', a11y: 'Visual inspector', icon: Crosshair },
  media: { label: 'Media', a11y: 'Media library', icon: ImageIcon },
  inbox: { label: 'Inbox', a11y: 'Messages inbox', icon: Inbox },
};

interface TabRoute {
  key: string;
  name: string;
  params?: object | undefined;
  state?: { index?: number | undefined } | undefined;
}

export interface PillTabBarProps {
  state: { index: number; routes: TabRoute[] };
  navigation: {
    emit: (event: { type: 'tabPress' | 'tabLongPress'; target: string; canPreventDefault?: boolean }) => {
      defaultPrevented?: boolean;
    };
    navigate: (name: string, params?: object) => void;
  };
}

function PillTabItem({
  route,
  focused,
  badge,
  onPress,
  onLongPress,
}: {
  route: TabRoute;
  focused: boolean;
  badge: number;
  onPress: () => void;
  onLongPress: () => void;
}): React.JSX.Element {
  const { md, shape, type } = useCmsTheme();
  const progress = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const meta = TAB_META[route.name] ?? { label: route.name, a11y: route.name, icon: LayoutDashboard };
  const Icon = meta.icon;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: focused ? 1 : 0,
      useNativeDriver: false,
      friction: 9,
      tension: 90,
    }).start();
  }, [focused, progress]);

  const flexGrow = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] });
  const indicatorScale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <Animated.View style={{ flexGrow, flexBasis: 0 }}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="tab"
        accessibilityLabel={badge > 0 ? `${meta.a11y}, ${badge} unread` : meta.a11y}
        accessibilityState={{ selected: focused }}
        android_ripple={{ color: md.ripple, borderless: false }}
        style={{
          height: 52,
          borderRadius: shape.full,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            borderRadius: shape.full,
            backgroundColor: md.primaryContainer,
            opacity: progress,
            transform: [{ scaleX: indicatorScale }],
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 }}>
          <View>
            <Icon
              size={22}
              strokeWidth={focused ? 2.3 : 1.9}
              color={focused ? md.onPrimaryContainer : md.onSurfaceVariant}
            />
            {badge > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  top: -5,
                  right: -8,
                  minWidth: 16,
                  height: 16,
                  paddingHorizontal: 4,
                  borderRadius: 8,
                  backgroundColor: md.error,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1.5,
                  borderColor: md.surfaceContainerHigh,
                }}
              >
                <Text style={{ color: md.onError, fontSize: 9, fontWeight: '700' }}>
                  {badge > 99 ? '99+' : badge}
                </Text>
              </View>
            ) : null}
          </View>
          {focused ? (
            <Animated.Text
              numberOfLines={1}
              style={{ ...type.labelLg, color: md.onPrimaryContainer, opacity: progress }}
            >
              {meta.label}
            </Animated.Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Floating pill-shaped Material 3 navigation bar.
 * - Active destination expands into a tonal pill with its label; others stay icon-only.
 * - Slides away while the keyboard is open and on nested detail/editor screens,
 *   giving editors the full screen (they all have a back button).
 */
export function PillTabBar({
  state,
  navigation,
  unreadCount = 0,
}: PillTabBarProps & { unreadCount?: number }): React.JSX.Element {
  const { md, shape, space } = useCmsTheme();
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const hideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s = Keyboard.addListener(showEvt, () => setKeyboardOpen(true));
    const h = Keyboard.addListener(hideEvt, () => setKeyboardOpen(false));
    return () => {
      s.remove();
      h.remove();
    };
  }, []);

  const focusedRoute = state.routes[state.index];
  const isNestedDetail = (focusedRoute?.state?.index ?? 0) > 0;
  const hidden = keyboardOpen || isNestedDetail;

  useEffect(() => {
    Animated.timing(hideAnim, {
      toValue: hidden ? 1 : 0,
      duration: hidden ? 160 : 240,
      useNativeDriver: true,
    }).start();
  }, [hidden, hideAnim]);

  const translateY = hideAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 140] });

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      style={{
        position: 'absolute',
        left: space[4],
        right: space[4],
        bottom: Math.max(insets.bottom, space[2]) + space[3],
        transform: [{ translateY }],
        opacity: hideAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
      }}
    >
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          padding: 8,
          borderRadius: shape.full,
          backgroundColor: md.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: md.outlineVariant,
          shadowColor: md.shadow,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.22,
          shadowRadius: 20,
          elevation: 10,
        }}
      >
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          return (
            <PillTabItem
              key={route.key}
              route={route}
              focused={focused}
              badge={route.name === 'inbox' ? unreadCount : 0}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name, route.params);
                }
              }}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            />
          );
        })}
      </View>
    </Animated.View>
  );
}
