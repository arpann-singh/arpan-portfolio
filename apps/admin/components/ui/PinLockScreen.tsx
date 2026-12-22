import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Delete, Lock, ShieldCheck } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { usePinLock } from '@/hooks/use-pin-lock';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'del'],
] as const;

export function PinLockScreen(): React.JSX.Element {
  const { md, type, space } = useCmsTheme();
  const { verifyPin, isDefaultPin } = usePinLock();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const hiddenInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  const triggerShake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const submitCandidate = useCallback(
    (candidate: string) => {
      if (candidate.length < 4) return;
      const ok = verifyPin(candidate);
      if (!ok) {
        setError('Incorrect Studio PIN. Try again.');
        setPin('');
        triggerShake();
      } else {
        setError(null);
      }
    },
    [verifyPin, triggerShake],
  );

  const handleDigit = useCallback(
    (digit: string) => {
      setError(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          setTimeout(() => submitCandidate(next), 90);
        }
        return next;
      });
    },
    [submitCandidate],
  );

  const handleBackspace = useCallback(() => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    if (isDesktop) {
      hiddenInputRef.current?.focus();
    }
  }, [isDesktop]);

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: md.surface,
        justifyContent: 'center',
        alignItems: 'center',
        padding: space[4],
      }}
    >
      {/* Hidden input so PC keyboard typing works directly */}
      <TextInput
        ref={hiddenInputRef}
        value={pin}
        keyboardType="number-pad"
        maxLength={4}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '').slice(0, 4);
          setError(null);
          setPin(digits);
          if (digits.length === 4) {
            setTimeout(() => submitCandidate(digits), 90);
          }
        }}
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
        accessibilityLabel="Studio PIN input"
      />

      <Animated.View
        style={{
          width: '100%',
          maxWidth: isDesktop ? 420 : 360,
          backgroundColor: md.surfaceContainerLow,
          borderRadius: 28,
          borderWidth: 1,
          borderColor: md.outlineVariant,
          padding: isDesktop ? space[8] : space[5],
          alignItems: 'center',
          gap: space[5],
          transform: [{ translateX: shakeAnim }],
          shadowColor: md.onSurface,
          shadowOpacity: 0.08,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 12 },
          elevation: 6,
        }}
      >
        {/* Header */}
        <View style={{ alignItems: 'center', gap: space[2] }}>
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              backgroundColor: md.primaryContainer,
              borderWidth: 1,
              borderColor: md.outlineVariant,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Lock size={22} color={md.primary} />
          </View>

          <Text style={{ ...type.labelSm, color: md.primary, letterSpacing: 1.6 }}>
            ARPAN STUDIO CMS
          </Text>
          <Text style={{ ...type.headlineSm, color: md.onSurface, textAlign: 'center' }}>
            Enter Studio PIN
          </Text>
          <Text style={{ ...type.bodySm, color: md.onSurfaceVariant, textAlign: 'center' }}>
            Unlock your portfolio workspace and live publishing controls.
          </Text>
        </View>

        {/* 4-Dot Indicator */}
        <Pressable
          onPress={() => hiddenInputRef.current?.focus()}
          accessibilityRole="button"
          accessibilityLabel="PIN entry dots"
          style={{ flexDirection: 'row', gap: 16, paddingVertical: space[1] }}
        >
          {[0, 1, 2, 3].map((slot) => {
            const filled = slot < pin.length;
            return (
              <View
                key={slot}
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 999,
                  borderWidth: 1.5,
                  borderColor: filled ? md.primary : md.outline,
                  backgroundColor: filled ? md.primary : 'transparent',
                }}
              />
            );
          })}
        </Pressable>

        {error ? (
          <Text style={{ ...type.labelMd, color: md.error, textAlign: 'center' }}>{error}</Text>
        ) : isDefaultPin ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: md.surfaceContainerHigh,
              borderWidth: 1,
              borderColor: md.outlineVariant,
            }}
          >
            <ShieldCheck size={14} color={md.primary} />
            <Text style={{ ...type.labelSm, color: md.onSurfaceVariant }}>
              Default PIN: 2026 (editable in Settings)
            </Text>
          </View>
        ) : null}

        {/* Tactile Keypad */}
        <View style={{ width: '100%', gap: 10 }}>
          {KEYPAD_ROWS.map((row, rowIdx) => (
            <View key={rowIdx} style={{ flexDirection: 'row', gap: 10 }}>
              {row.map((key) => {
                if (key === '') {
                  return <View key="empty" style={{ flex: 1, height: 56 }} />;
                }
                const isDel = key === 'del';
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={isDel ? 'Backspace' : `Digit ${key}`}
                    onPress={() => (isDel ? handleBackspace() : handleDigit(key))}
                    style={({ pressed }) => ({
                      flex: 1,
                      height: 56,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: md.outlineVariant,
                      backgroundColor: pressed ? md.primaryContainer : md.surfaceContainerHigh,
                      alignItems: 'center',
                      justifyContent: 'center',
                    })}
                  >
                    {isDel ? (
                      <Delete size={20} color={md.onSurface} />
                    ) : (
                      <Text style={{ ...type.titleLg, color: md.onSurface }}>{key}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}
