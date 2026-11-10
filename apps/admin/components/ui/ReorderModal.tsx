import React, { useEffect, useState } from 'react';
import { FlatList, Modal, Text, View } from 'react-native';
import { ArrowDown, ArrowUp, X } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { moveItemInArray } from '@/services/cms-helpers';
import type { DocumentId } from '@/services/contracts';
import {
  BodyText,
  CmsButton,
  IconButton,
  MonoLabel,
  SectionTitle,
  SurfaceCard,
} from './CmsPrimitives';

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
  const { md, space, type } = useCmsTheme();
  const [ordered, setOrdered] = useState<ReorderableItem[]>([...items]);

  useEffect(() => {
    if (visible) {
      setOrdered([...items]);
    }
  }, [visible, items]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: md.surface }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: space[4],
            paddingTop: space[6],
            paddingBottom: space[3],
            backgroundColor: md.surfaceContainer,
          }}
        >
          <View style={{ flex: 1 }}>
            <MonoLabel color={md.primary}>Display Sequence</MonoLabel>
            <SectionTitle>{title}</SectionTitle>
          </View>
          <IconButton
            icon={<X size={20} color={md.onSurface} />}
            accessibilityLabel="Cancel reorder"
            onPress={onClose}
          />
        </View>

        <View style={{ flex: 1, padding: space[4], gap: space[3] }}>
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
                  <MonoLabel color={md.primary}>#{String(index + 1).padStart(2, '0')}</MonoLabel>
                  <Text style={{ ...type.titleMd, color: md.onSurface }} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {item.subtitle ? (
                    <Text
                      style={{ ...type.bodySm, color: md.onSurfaceVariant }}
                      numberOfLines={1}
                    >
                      {item.subtitle}
                    </Text>
                  ) : null}
                </View>

                <View style={{ flexDirection: 'row', gap: space[2] }}>
                  <IconButton
                    disabled={index === 0}
                    variant="tonal"
                    accessibilityLabel={`Move ${item.title} up`}
                    icon={<ArrowUp size={18} color={md.onSecondaryContainer} />}
                    onPress={() => setOrdered((prev) => moveItemInArray(prev, index, index - 1))}
                  />
                  <IconButton
                    disabled={index === ordered.length - 1}
                    variant="tonal"
                    accessibilityLabel={`Move ${item.title} down`}
                    icon={<ArrowDown size={18} color={md.onSecondaryContainer} />}
                    onPress={() => setOrdered((prev) => moveItemInArray(prev, index, index + 1))}
                  />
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
      </View>
    </Modal>
  );
}
