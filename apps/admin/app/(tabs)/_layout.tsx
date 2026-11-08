import React, { useEffect, useRef } from 'react';
import { Tabs } from 'expo-router';
import {
  Briefcase,
  Crosshair,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useDashboardQuery } from '@/hooks/use-admin-queries';
import { ensureNotificationPermissions, syncUnreadBadgeAndNotify } from '@/services/notifications';

export default function TabsLayout(): React.JSX.Element {
  const { colors, chrome } = useCmsTheme();
  const dashboardQuery = useDashboardQuery();
  const prevUnreadRef = useRef<number | null>(null);

  const unreadCount = dashboardQuery.data?.contactMessages.unread ?? 0;

  useEffect(() => {
    void ensureNotificationPermissions();
  }, []);

  useEffect(() => {
    if (!dashboardQuery.data) {
      return;
    }
    void syncUnreadBadgeAndNotify(unreadCount, prevUnreadRef.current);
    prevUnreadRef.current = unreadCount;
  }, [dashboardQuery.data, unreadCount]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          position: 'absolute',
          bottom: 16,
          left: 16,
          right: 16,
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 28,
          height: 60,
          paddingBottom: 6,
          paddingTop: 6,
          shadowColor: colors.textPrimary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.12,
          shadowRadius: 12,
          elevation: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="portfolio"
        options={{
          title: 'Works & Posts',
          tabBarIcon: ({ color, size }) => <Briefcase size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="studio"
        options={{
          title: 'Site & Pages',
          tabBarIcon: ({ color, size }) => <Globe size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="inspector"
        options={{
          title: 'Visual Studio',
          tabBarIcon: ({ color, size }) => <Crosshair size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="media"
        options={{
          title: 'Media',
          tabBarIcon: ({ color, size }) => <ImageIcon size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: 'Messages',
          ...(unreadCount > 0 ? { tabBarBadge: unreadCount } : {}),
          tabBarBadgeStyle: {
            backgroundColor: chrome.statusWarning,
            color: colors.background,
            fontWeight: '700',
          },
          tabBarIcon: ({ color, size }) => <Inbox size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
