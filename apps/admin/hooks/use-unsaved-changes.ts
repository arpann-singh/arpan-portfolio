import { useCallback, useEffect } from 'react';
import { Alert, BackHandler, Platform } from 'react-native';

/**
 * Protects mobile editor screens against accidental data loss on Android hardware back
 * gestures and header navigation when local form state has unsaved modifications.
 */
export function useUnsavedChangesGuard(isDirty: boolean, onConfirmLeave: () => void) {
  const requestLeave = useCallback(() => {
    if (!isDirty) {
      onConfirmLeave();
      return;
    }

    Alert.alert(
      'Discard unsaved changes?',
      'Your local edits have not been saved to the studio draft yet.',
      [
        { text: 'Keep Editing', style: 'cancel' },
        {
          text: 'Discard Changes',
          style: 'destructive',
          onPress: onConfirmLeave,
        },
      ],
    );
  }, [isDirty, onConfirmLeave]);

  useEffect(() => {
    if (!isDirty) {
      return undefined;
    }

    if (Platform.OS === 'web') {
      return undefined;
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      requestLeave();
      return true;
    });

    return () => subscription.remove();
  }, [isDirty, requestLeave]);

  return { requestLeave };
}
