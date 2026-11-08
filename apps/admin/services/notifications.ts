import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { STUDIO_DARK_COLORS } from './contracts';

const INQUIRY_CHANNEL_ID = 'studio-inquiries';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(INQUIRY_CHANNEL_ID, {
        name: 'Portfolio Inquiries',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: STUDIO_DARK_COLORS.accent,
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) {
      return true;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function syncUnreadBadgeAndNotify(
  unreadCount: number,
  previousCount: number | null,
): Promise<void> {
  try {
    await Notifications.setBadgeCountAsync(unreadCount);
    if (previousCount !== null && unreadCount > previousCount) {
      const delta = unreadCount - previousCount;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: delta === 1 ? 'New Studio Inquiry' : `${delta} New Studio Inquiries`,
          body: 'Open the Contact Inbox in Creative Studio CMS to review and reply.',
          data: { route: '/(tabs)/inbox' },
        },
        trigger: null,
      });
    }
  } catch {
    // Ignore notification errors on unsupported emulators.
  }
}
