import React, { useState } from 'react';
import { Alert, Linking, Modal, ScrollView, Text, View } from 'react-native';
import { ChevronRight, Mail, Trash2, X } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useContactListQuery, useContactMutations } from '@/hooks/use-admin-queries';
import { classifyApiError, formatRelativeTimestamp } from '@/services/cms-helpers';
import {
  CONTACT_MESSAGE_STATUSES,
  type ContactMessage,
  type ContactMessageStatus,
} from '@/services/contracts';
import {
  Chip,
  CmsButton,
  EmptyStateCard,
  IconButton,
  MonoLabel,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold, SegmentPicker } from '@/components/ui/FormControls';

type InboxFilter = 'all' | ContactMessageStatus;

const INBOX_FILTERS: readonly { value: InboxFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'Unread' },
  { value: 'read', label: 'Read' },
  { value: 'replied', label: 'Replied' },
  { value: 'archived', label: 'Archived' },
  { value: 'spam', label: 'Spam' },
];

export default function ContactInboxScreen(): React.JSX.Element {
  const { md, shape, space, type } = useCmsTheme();
  const [statusFilter, setStatusFilter] = useState<InboxFilter>('all');
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  const listQuery = useContactListQuery({
    limit: 60,
    status: statusFilter === 'all' ? undefined : statusFilter,
  });
  const mutations = useContactMutations();

  const items = listQuery.data?.items ?? [];

  const handleSelectMessage = async (msg: ContactMessage) => {
    setSelected(msg);
    if (msg.status === 'new') {
      try {
        const updated = await mutations.updateStatus.mutateAsync({
          id: msg.id,
          payload: { status: 'read' },
        });
        setSelected(updated);
      } catch {
        // Non-blocking status sync
      }
    }
  };

  const handleStatusChange = async (nextStatus: ContactMessageStatus) => {
    if (!selected) return;
    try {
      const updated = await mutations.updateStatus.mutateAsync({
        id: selected.id,
        payload: { status: nextStatus },
      });
      setSelected(updated);
    } catch (error) {
      const info = classifyApiError(error);
      Alert.alert(info.title, info.message);
    }
  };

  const handleReplyEmail = async () => {
    if (!selected) return;
    const subject = encodeURIComponent(
      selected.subject ? `Re: ${selected.subject}` : 'Re: Studio Inquiry',
    );
    const mailto = `mailto:${selected.email}?subject=${subject}`;
    const supported = await Linking.canOpenURL(mailto);
    if (!supported) {
      Alert.alert('Email Client Unavailable', `Copy recipient address: ${selected.email}`);
      return;
    }
    await Linking.openURL(mailto);
    if (selected.status !== 'replied') {
      await handleStatusChange('replied');
    }
  };

  return (
    <ScreenScaffold
      title="Messages"
      subtitle="CLIENT & COLLABORATION INBOX"
      refreshing={listQuery.isRefetching}
      onRefresh={() => void listQuery.refetch()}
    >
      {/* Horizontal Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -space[4] }}
        contentContainerStyle={{ paddingHorizontal: space[4], gap: space[2] }}
      >
        {INBOX_FILTERS.map((opt) => (
          <Chip
            key={opt.value}
            label={opt.label}
            selected={statusFilter === opt.value}
            onPress={() => setStatusFilter(opt.value)}
          />
        ))}
      </ScrollView>

      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow="Contact Inbox"
          title={listQuery.isPending ? 'Loading inquiries…' : 'Inbox is clear'}
          description="Submissions from the public website contact form arrive here with rate-limit and honeypot protection."
        />
      ) : (
        <View style={{ gap: space[3] }}>
          {items.map((msg) => {
            const initial = (msg.name.trim().charAt(0) || '?').toUpperCase();
            const isUnread = msg.status === 'new';
            return (
              <SurfaceCard
                key={msg.id}
                tone={isUnread ? 'container' : 'low'}
                onPress={() => void handleSelectMessage(msg)}
                style={{ gap: space[2] }}
              >
                <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
                  {/* Avatar Circle */}
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: isUnread ? md.primaryContainer : md.surfaceContainerHighest,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      style={{
                        ...type.titleMd,
                        color: isUnread ? md.onPrimaryContainer : md.onSurfaceVariant,
                      }}
                    >
                      {initial}
                    </Text>
                  </View>

                  <View style={{ flex: 1, gap: 4 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: space[2],
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          ...type.titleMd,
                          fontWeight: isUnread ? '700' : '600',
                          color: md.onSurface,
                          flex: 1,
                        }}
                      >
                        {msg.name}
                      </Text>
                      <Text style={{ ...type.labelSm, color: md.onSurfaceVariant }}>
                        {formatRelativeTimestamp(msg.createdAt)}
                      </Text>
                    </View>

                    <Text numberOfLines={1} style={{ ...type.labelMd, color: md.primary }}>
                      {msg.email}
                      {msg.inquiryType ? ` · ${msg.inquiryType}` : ''}
                    </Text>

                    {msg.subject ? (
                      <Text
                        numberOfLines={1}
                        style={{ ...type.titleSm, color: md.onSurface }}
                      >
                        {msg.subject}
                      </Text>
                    ) : null}

                    <Text numberOfLines={2} style={{ ...type.bodyMd, color: md.onSurfaceVariant }}>
                      {msg.message}
                    </Text>

                    <View style={{ marginTop: 2 }}>
                      <StatusPill status={msg.status} />
                    </View>
                  </View>

                  <ChevronRight size={18} color={md.onSurfaceVariant} style={{ marginTop: 12 }} />
                </View>
              </SurfaceCard>
            );
          })}
        </View>
      )}

      {/* Message Detail Sheet */}
      <Modal
        visible={selected !== null}
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={{ flex: 1, backgroundColor: md.surface }}>
          <View
            style={{
              paddingHorizontal: space[4],
              paddingTop: space[6],
              paddingBottom: space[3],
              backgroundColor: md.surfaceContainer,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <SectionTitle>Inquiry Detail</SectionTitle>
            <IconButton
              icon={<X size={20} color={md.onSurface} />}
              accessibilityLabel="Close inquiry detail"
              onPress={() => setSelected(null)}
            />
          </View>

          {selected ? (
            <ScrollView
              contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: space[10] }}
            >
              <SurfaceCard tone="container" style={{ gap: space[3] }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <StatusPill status={selected.status} />
                  <MonoLabel>{selected.createdAt.slice(0, 16).replace('T', ' ')} UTC</MonoLabel>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: shape.full,
                      backgroundColor: md.primaryContainer,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ ...type.titleLg, color: md.onPrimaryContainer }}>
                      {(selected.name.trim().charAt(0) || '?').toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ ...type.titleLg, color: md.onSurface }}>{selected.name}</Text>
                    <Text style={{ ...type.bodyMd, color: md.primary }}>{selected.email}</Text>
                  </View>
                </View>

                {selected.inquiryType ? (
                  <MonoLabel>Discipline: {selected.inquiryType}</MonoLabel>
                ) : null}
                {selected.subject ? (
                  <Text style={{ ...type.titleMd, color: md.onSurface }}>{selected.subject}</Text>
                ) : null}
                <Text style={{ ...type.bodyLg, color: md.onSurface, marginTop: space[1] }}>
                  {selected.message}
                </Text>
              </SurfaceCard>

              <CmsButton
                label={`Reply to ${selected.name}`}
                icon={<Mail size={16} color={md.onPrimary} />}
                onPress={() => void handleReplyEmail()}
              />

              <SurfaceCard style={{ gap: space[3] }}>
                <SegmentPicker<ContactMessageStatus>
                  label="Inquiry status"
                  options={CONTACT_MESSAGE_STATUSES.map((s) => ({
                    value: s,
                    label: s.charAt(0).toUpperCase() + s.slice(1),
                  }))}
                  value={selected.status}
                  onChange={(next) => void handleStatusChange(next)}
                />
              </SurfaceCard>

              <CmsButton
                label="Delete Message Permanently"
                variant="danger"
                icon={<Trash2 size={16} color={md.onError} />}
                onPress={() => {
                  Alert.alert('Delete Message?', 'This removes the inquiry from Firestore.', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => {
                        void mutations.remove
                          .mutateAsync(selected.id)
                          .then(() => setSelected(null));
                      },
                    },
                  ]);
                }}
              />
            </ScrollView>
          ) : null}
        </View>
      </Modal>
    </ScreenScaffold>
  );
}
