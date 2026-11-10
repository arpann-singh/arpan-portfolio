import React, { useEffect, useRef } from 'react';
import { Tabs } from 'expo-router';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useDashboardQuery } from '@/hooks/use-admin-queries';
import { ensureNotificationPermissions, syncUnreadBadgeAndNotify } from '@/services/notifications';
import { PillTabBar, type PillTabBarProps } from '@/components/ui/PillTabBar';

export default function TabsLayout(): React.JSX.Element {
  const { md } = useCmsTheme();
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
      tabBar={(props) => (
        <PillTabBar {...(props as unknown as PillTabBarProps)} unreadCount={unreadCount} />
      )}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: md.surface },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
      <Tabs.Screen name="portfolio" options={{ title: 'Works & Posts' }} />
      <Tabs.Screen name="studio" options={{ title: 'Site & Pages' }} />
      <Tabs.Screen name="inspector" options={{ title: 'Visual Studio' }} />
      <Tabs.Screen name="media" options={{ title: 'Media' }} />
      <Tabs.Screen name="inbox" options={{ title: 'Messages' }} />
    </Tabs>
  );
}
