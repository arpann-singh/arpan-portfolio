import React, { useEffect, useRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Tabs, useRouter, useSegments } from 'expo-router';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useDashboardQuery } from '@/hooks/use-admin-queries';
import { ensureNotificationPermissions, syncUnreadBadgeAndNotify } from '@/services/notifications';
import { PillTabBar, type PillTabBarProps } from '@/components/ui/PillTabBar';
import { DesktopSidebar } from '@/components/ui/DesktopSidebar';

export default function TabsLayout(): React.JSX.Element {
  const { md } = useCmsTheme();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const router = useRouter();
  const segments = useSegments();
  const dashboardQuery = useDashboardQuery();
  const prevUnreadRef = useRef<number | null>(null);

  const unreadCount = dashboardQuery.data?.contactMessages.unread ?? 0;
  const activeTab = (segments as string[])[1] || 'index';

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
    <View style={{ flex: 1, flexDirection: isDesktop ? 'row' : 'column', backgroundColor: md.surface }}>
      {isDesktop ? (
        <DesktopSidebar
          activeRouteName={activeTab}
          unreadCount={unreadCount}
          onSelectRoute={(routeName) => {
            if (routeName === 'index') {
              router.navigate('/(tabs)');
            } else {
              router.navigate(`/(tabs)/${routeName}` as never);
            }
          }}
        />
      ) : null}

      <View style={{ flex: 1 }}>
        <Tabs
          tabBar={(props) =>
            isDesktop ? null : (
              <PillTabBar {...(props as unknown as PillTabBarProps)} unreadCount={unreadCount} />
            )
          }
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
      </View>
    </View>
  );
}
