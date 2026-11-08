import React, { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { moveItemInArray } from '@/services/cms-helpers';
import type { DocumentId } from '@/services/contracts';
import { BodyText, CmsButton, MonoLabel, SectionTitle, SurfaceCard } from './CmsPrimitives';

export interface ReorderableItem {
  id: DocumentId;
  title: string;
  subtitle?: string | undefined;
}

export function ReorderModal({
  visible,
  title,
  items,
  saving = false,
  onClose,
  onSaveOrder,
}: {
  visible: boolean;
  title: string;
  items: readonly ReorderableItem[];
  saving?: boolean | undefined;
  onClose: () => void;
  onSaveOrder: (orderedIds: DocumentId[]) => void;
}): React.JSX.Element {
  const { colors, radius, space } = useCmsTheme();
  const [ordered, setOrdered] = useState<ReorderableItem[]>([...items]);

  useEffect(() => {
    if (visible) {
      setOrdered([...items]);
    }
  }, [visible, items]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={{ flex: 1, backgroundColor: colors.background, padding: space[4], gap: space[3] }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: space[4],
          }}
        >
          <View style={{ flex: 1 }}>
            <MonoLabel>Display Sequence</MonoLabel>
            <SectionTitle>{title}</SectionTitle>
          </View>
          <CmsButton label="Cancel" variant="outline" compact onPress={onClose} />
        </View>

        <BodyText small muted>
          Move items up or down to define the exact presentation order on the live portfolio
          website.
        </BodyText>

        <FlatList
          data={ordered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ gap: space[2], paddingBottom: space[6] }}
          renderItem={({ item, index }) => (
            <SurfaceCard
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: space[3],
                paddingVertical: space[3],
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <MonoLabel color={colors.accent}>#{String(index + 1).padStart(2, '0')}</MonoLabel>
                <BodyText style={{ fontWeight: '600' }} numberOfLines={1}>
                  {item.title}
                </BodyText>
                {item.subtitle ? (
                  <BodyText small muted numberOfLines={1}>
                    {item.subtitle}
                  </BodyText>
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', gap: space[2] }}>
                <Pressable
                  disabled={index === 0}
                  onPress={() => setOrdered((prev) => moveItemInArray(prev, index, index - 1))}
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${item.title} up`}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceElevated,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: index === 0 ? 0.35 : 1,
                  }}
                >
                  <ArrowUp size={18} color={colors.textPrimary} />
                </Pressable>
                <Pressable
                  disabled={index === ordered.length - 1}
                  onPress={() => setOrdered((prev) => moveItemInArray(prev, index, index + 1))}
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${item.title} down`}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceElevated,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: index === ordered.length - 1 ? 0.35 : 1,
                  }}
                >
                  <ArrowDown size={18} color={colors.textPrimary} />
                </Pressable>
              </View>
            </SurfaceCard>
          )}
        />

        <CmsButton
          label="Save Sequence"
          loading={saving}
          disabled={ordered.length === 0}
          onPress={() => onSaveOrder(ordered.map((entry) => entry.id))}
        />
      </View>
    </Modal>
  );
}
