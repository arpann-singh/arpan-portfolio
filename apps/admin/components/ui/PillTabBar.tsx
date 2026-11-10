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

interface TabEmitter {
  emit: (event: {
    type: 'tabPress' | 'tabLongPress';
    target: string;
    canPreventDefault?: boolean;
  }) => { defaultPrevented?: boolean };
}

export interface PillTabBarProps {
  state: { index: number; routes: TabRoute[] };
  /** Expo Router 58 / React Navigation v8 bottom-tabs passes `emitter` and `navigateToTab`. */
  emitter?: TabEmitter | undefined;
  navigateToTab?: ((routeKey: string) => void) | undefined;
  /** Legacy React Navigation v7 fallback. */
  navigation?: {
    emit?: TabEmitter['emit'];
    navigate?: (name: string, params?: object) => void;
  } | undefined;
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
  const meta = TAB_META[route.name] ?? {
    label: route.name,
    a11y: route.name,
    icon: LayoutDashboard,
  };
  const Icon = meta.icon;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: focused ? 1 : 0,
      useNativeDriver: true,
      friction: 8,
      tension: 100,
    }).start();
  }, [focused, progress]);

  const indicatorScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.72, 1],
  });

  return (
    <View style={{ flex: focused ? 1.85 : 1 }}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="tab"
        accessibilityLabel={badge > 0 ? `${meta.a11y}, ${badge} unread` : meta.a11y}
        accessibilityState={{ selected: focused }}
        android_ripple={{ color: md.ripple, borderless: false }}
        style={{
          height: 50,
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
            top: 2,
            bottom: 2,
            left: 2,
            right: 2,
            borderRadius: shape.full,
            backgroundColor: md.primaryContainer,
            opacity: progress,
            transform: [{ scaleX: indicatorScale }, { scaleY: indicatorScale }],
          }}
        />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingHorizontal: 10,
          }}
        >
          <View>
            <Icon
              size={20}
              strokeWidth={focused ? 2.4 : 1.9}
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
            <Text
              numberOfLines={1}
              style={{ ...type.labelMd, color: md.onPrimaryContainer, fontWeight: '700' }}
            >
              {meta.label}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

/**
 * Floating pill-shaped Material 3 navigation bar.
 * - Active destination expands into a tonal pill with its label; others stay icon-only.
 * - Slides away while the keyboard is open and on nested detail/editor screens.
 */
export function PillTabBar({
  state,
  emitter,
  navigateToTab,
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

  const handleTabPress = (route: TabRoute, focused: boolean) => {
    const emitFn = emitter?.emit ?? navigation?.emit;
    const event = emitFn
      ? emitFn({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        })
      : { defaultPrevented: false };

    if (!focused && !event?.defaultPrevented) {
      if (typeof navigateToTab === 'function') {
        navigateToTab(route.key);
      } else if (typeof navigation?.navigate === 'function') {
        navigation.navigate(route.name, route.params);
      }
    }
  };

  const handleTabLongPress = (route: TabRoute) => {
    const emitFn = emitter?.emit ?? navigation?.emit;
    if (emitFn) {
      emitFn({
        type: 'tabLongPress',
        target: route.key,
      });
    }
  };

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      style={{
        position: 'absolute',
        left: space[3],
        right: space[3],
        bottom: Math.max(insets.bottom, space[2]) + space[2],
        transform: [{ translateY }],
        opacity: hideAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
      }}
    >
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 6,
          borderRadius: shape.full,
          backgroundColor: md.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: md.outlineVariant,
          shadowColor: md.shadow,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.24,
          shadowRadius: 20,
          elevation: 12,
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
              onPress={() => handleTabPress(route, focused)}
              onLongPress={() => handleTabLongPress(route)}
            />
          );
        })}
      </View>
    </Animated.View>
  );
}
