import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import {
  Briefcase,
  Crosshair,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  Moon,
  Sun,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { usePinLock } from '@/hooks/use-pin-lock';

type IconComponent = React.ComponentType<{ size: number; color: string; strokeWidth?: number }>;

const NAV_ITEMS: Array<{
  name: string;
  label: string;
  subtitle: string;
  icon: IconComponent;
}> = [
  { name: 'index', label: 'Dashboard', subtitle: 'Overview & status', icon: LayoutDashboard },
  { name: 'portfolio', label: 'Works & Posts', subtitle: 'Projects, design, photo', icon: Briefcase },
  { name: 'studio', label: 'Site & Pages', subtitle: 'Hero, nav, settings', icon: Globe },
  { name: 'inspector', label: 'Visual Studio', subtitle: 'Live element overrides', icon: Crosshair },
  { name: 'media', label: 'Media', subtitle: 'Uploads & assets', icon: ImageIcon },
  { name: 'inbox', label: 'Messages', subtitle: 'Contact dispatches', icon: Inbox },
];

export function DesktopSidebar({
  activeRouteName,
  unreadCount,
  onSelectRoute,
}: {
  activeRouteName: string;
  unreadCount: number;
  onSelectRoute: (routeName: string) => void;
}): React.JSX.Element {
  const { md, type, space, resolvedMode, setPreference } = useCmsTheme();
  const { pinEnabled, lockNow } = usePinLock();

  return (
    <View
      style={{
        width: 256,
        backgroundColor: md.surfaceContainerLow,
        borderRightWidth: 1,
        borderRightColor: md.outlineVariant,
        paddingHorizontal: space[4],
        paddingVertical: space[5],
        justifyContent: 'space-between',
      }}
    >
      {/* Top Brand + Nav Links */}
      <View style={{ gap: space[5] }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingBottom: space[4],
            borderBottomWidth: 1,
            borderBottomColor: md.outlineVariant,
          }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              backgroundColor: md.onSurface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ ...type.titleMd, color: md.surfaceContainerLow }}>A</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ ...type.titleMd, color: md.onSurface }}>Arpan Studio</Text>
            <Text style={{ ...type.labelSm, color: md.primary }}>CMS WORKSPACE</Text>
          </View>
        </View>

        <View style={{ gap: 6 }}>
          {NAV_ITEMS.map((item) => {
            const focused = activeRouteName === item.name;
            const Icon = item.icon;
            return (
              <Pressable
                key={item.name}
                accessibilityRole="button"
                accessibilityState={{ selected: focused }}
                onPress={() => onSelectRoute(item.name)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 48,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: focused ? md.primary : 'transparent',
                  backgroundColor: focused
                    ? md.primaryContainer
                    : pressed
                      ? md.surfaceContainerHigh
                      : 'transparent',
                })}
              >
                <Icon
                  size={18}
                  color={focused ? md.primary : md.onSurfaceVariant}
                  strokeWidth={focused ? 2.2 : 1.8}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      ...type.labelLg,
                      color: focused ? md.onSurface : md.onSurfaceVariant,
                      fontWeight: focused ? '700' : '500',
                    }}
                  >
                    {item.label}
                  </Text>
                </View>
                {item.name === 'inbox' && unreadCount > 0 ? (
                  <View
                    style={{
                      minWidth: 20,
                      height: 20,
                      borderRadius: 999,
                      backgroundColor: md.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 6,
                    }}
                  >
                    <Text style={{ ...type.labelSm, color: md.surfaceContainerLow }}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Bottom Controls: Preview Website, Theme, Lock PIN */}
      <View
        style={{
          gap: 8,
          paddingTop: space[4],
          borderTopWidth: 1,
          borderTopColor: md.outlineVariant,
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => void Linking.openURL('http://localhost:3000')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: 42,
            paddingHorizontal: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: md.outlineVariant,
            backgroundColor: md.surfaceContainerHigh,
          }}
        >
          <Text style={{ ...type.labelMd, color: md.onSurface }}>Preview Website</Text>
          <ExternalLink size={15} color={md.primary} />
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPreference(resolvedMode === 'dark' ? 'light' : 'dark')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              minHeight: 40,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: md.outlineVariant,
              backgroundColor: md.surfaceContainerHigh,
            }}
          >
            {resolvedMode === 'dark' ? (
              <Sun size={14} color={md.onSurface} />
            ) : (
              <Moon size={14} color={md.onSurface} />
            )}
            <Text style={{ ...type.labelSm, color: md.onSurface }}>
              {resolvedMode === 'dark' ? 'Light' : 'Dark'}
            </Text>
          </Pressable>

          {pinEnabled ? (
            <Pressable
              accessibilityRole="button"
              onPress={lockNow}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                minHeight: 40,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: md.outlineVariant,
                backgroundColor: md.surfaceContainerHigh,
              }}
            >
              <Lock size={14} color={md.primary} />
              <Text style={{ ...type.labelSm, color: md.onSurface }}>Lock</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}
