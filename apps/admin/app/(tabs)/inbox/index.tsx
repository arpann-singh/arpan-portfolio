import React, { useState } from 'react';
import { Alert, Linking, Modal, ScrollView, View } from 'react-native';
import { Mail, Trash2 } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useContactListQuery, useContactMutations } from '@/hooks/use-admin-queries';
import { classifyApiError, formatRelativeTimestamp } from '@/services/cms-helpers';
import {
  CONTACT_MESSAGE_STATUSES,
  type ContactMessage,
  type ContactMessageStatus,
} from '@/services/contracts';
import {
  BodyText,
  CmsButton,
  EmptyStateCard,
  MonoLabel,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold, SegmentPicker } from '@/components/ui/FormControls';

type InboxFilter = 'all' | ContactMessageStatus;

export default function ContactInboxScreen(): React.JSX.Element {
  const { colors, space } = useCmsTheme();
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
      title="Contact Inbox"
      subtitle="CLIENT & COLLABORATION INQUIRIES"
      refreshing={listQuery.isRefetching}
      onRefresh={() => void listQuery.refetch()}
    >
      <SegmentPicker<InboxFilter>
        label="Message Status"
        options={[
          { value: 'all', label: 'All' },
          { value: 'new', label: 'Unread' },
          { value: 'read', label: 'Read' },
          { value: 'replied', label: 'Replied' },
          { value: 'archived', label: 'Archived' },
          { value: 'spam', label: 'Spam' },
        ]}
        value={statusFilter}
        onChange={setStatusFilter}
      />

      {items.length === 0 ? (
        <EmptyStateCard
          eyebrow="Contact Inbox"
          title={listQuery.isPending ? 'Loading inquiries…' : 'Inbox Clear'}
          description="Submissions from the public website contact form arrive here with rate-limit and honeypot protection."
        />
      ) : (
        <View style={{ gap: space[3] }}>
          {items.map((msg) => (
            <SurfaceCard
              key={msg.id}
              onPress={() => void handleSelectMessage(msg)}
              style={{ gap: 6 }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <StatusPill status={msg.status} />
                <MonoLabel>{formatRelativeTimestamp(msg.createdAt)}</MonoLabel>
              </View>
              <SectionTitle>{msg.name}</SectionTitle>
              <MonoLabel color={colors.accent}>
                {msg.email}
                {msg.inquiryType ? ` • ${msg.inquiryType}` : ''}
              </MonoLabel>
              {msg.subject ? (
                <BodyText small style={{ fontWeight: '600' }} numberOfLines={1}>
                  {msg.subject}
                </BodyText>
              ) : null}
              <BodyText small muted numberOfLines={2}>
                {msg.message}
              </BodyText>
            </SurfaceCard>
          ))}
        </View>
      )}

      <Modal
        visible={selected !== null}
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <View
            style={{
              paddingHorizontal: space[4],
              paddingTop: space[6],
              paddingBottom: space[3],
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <SectionTitle>Inquiry Detail</SectionTitle>
            <CmsButton label="Close" compact variant="outline" onPress={() => setSelected(null)} />
          </View>

          {selected ? (
            <ScrollView
              contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: space[10] }}
            >
              <SurfaceCard style={{ gap: space[2] }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <StatusPill status={selected.status} />
                  <MonoLabel>{selected.createdAt.slice(0, 16).replace('T', ' ')} UTC</MonoLabel>
                </View>
                <SectionTitle>{selected.name}</SectionTitle>
                <MonoLabel color={colors.accent}>{selected.email}</MonoLabel>
                {selected.inquiryType ? (
                  <MonoLabel>Discipline: {selected.inquiryType}</MonoLabel>
                ) : null}
                {selected.subject ? (
                  <BodyText style={{ fontWeight: '700' }}>{selected.subject}</BodyText>
                ) : null}
                <BodyText style={{ marginTop: space[2] }}>{selected.message}</BodyText>
              </SurfaceCard>

              <CmsButton
                label={`Reply to ${selected.name}`}
                icon={<Mail size={16} color={colors.background} />}
                onPress={() => void handleReplyEmail()}
              />

              <SegmentPicker<ContactMessageStatus>
                label="Update Inquiry Status"
                options={CONTACT_MESSAGE_STATUSES.map((s) => ({
                  value: s,
                  label: s.toUpperCase(),
                }))}
                value={selected.status}
                onChange={(next) => void handleStatusChange(next)}
              />

              <CmsButton
                label="Delete Message Permanently"
                variant="danger"
                icon={<Trash2 size={16} color={colors.background} />}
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
