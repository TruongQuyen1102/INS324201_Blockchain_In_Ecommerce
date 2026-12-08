import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  MaterialIcon,
  Modal,
  StatusBadge,
  useToast,
} from '../../components';
import type {
  ChatMessageRecord,
  ConversationRecord,
  ConversationStatus,
  ConversationType,
} from '../../domain/communication.types';
import { ApiError } from '../../services/apiClient';
import { conversationRepository, orderRepository } from '../../services/repositories';
import { formatOrderDateTime, formatPaymentChannel } from '../orders/orderFormatters';

type ConversationTypeFilter = 'all' | ConversationType;

const TYPE_FILTERS: { value: ConversationTypeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'Customer_Support', label: 'Customer Support' },
  { value: 'Internal', label: 'Internal' },
];

function getStatusPillClass(status: ConversationStatus): string {
  if (status === 'Escalated') return 'bg-warning-surface text-on-warning-surface';
  if (status === 'Closed') return 'bg-surface-secondary text-slate border border-border-gray';
  return 'bg-info-surface text-on-info-surface';
}

function getConversationDisplayTarget(conv: ConversationRecord): {
  title: string;
  roleLabel: string;
  initials: string;
  email?: string;
} {
  const nonSales =
    conv.participants.find((p) => p.role === 'Customer') ??
    conv.participants.find((p) => p.role !== 'Sales') ??
    conv.participants[0];

  const title = nonSales?.fullName ?? `Conversation #${conv.conversationId}`;
  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return {
    title,
    roleLabel: nonSales?.role ?? 'Customer',
    initials: initials || 'C',
    email: nonSales?.email,
  };
}

export function ChatMessagingPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const orderIdParam = searchParams.get('orderId');
  const requestedConvIdParam = searchParams.get('conversationId');

  const [typeFilter, setTypeFilter] = useState<ConversationTypeFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedConvId, setSelectedConvId] = useState<number | null>(() => {
    const parsed = requestedConvIdParam ? Number(requestedConvIdParam) : NaN;
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  });

  // Composer state (kept untouched if send fails)
  const [draftMessage, setDraftMessage] = useState('');
  const [composerError, setComposerError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Add Technician modal state
  const [addTechModalOpen, setAddTechModalOpen] = useState(false);
  const [selectedAddTechId, setSelectedAddTechId] = useState<number | null>(null);
  const [addTechError, setAddTechError] = useState<string | null>(null);

  // Forward to Technician modal state
  const [forwardModalOpen, setForwardModalOpen] = useState(false);
  const [forwardMessageTarget, setForwardMessageTarget] = useState<ChatMessageRecord | null>(null);
  const [selectedForwardTechId, setSelectedForwardTechId] = useState<number | null>(null);
  const [handoverNote, setHandoverNote] = useState('');
  const [forwardError, setForwardError] = useState<string | null>(null);

  // Phase 5 -> Phase 6 reconciliation entry point (?orderId=N)
  const orderCoordMutation = useMutation({
    mutationFn: (orderId: number) => conversationRepository.openOrderCoordinationThread(orderId),
    onSuccess: async (conv) => {
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setSelectedConvId(conv.conversationId);
      setSearchParams({ conversationId: String(conv.conversationId) }, { replace: true });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to open order coordination thread.';
      showToast(msg, 'error');
    },
  });

  useEffect(() => {
    if (!orderIdParam) return;
    const parsedOrderId = Number(orderIdParam);
    if (Number.isInteger(parsedOrderId) && parsedOrderId > 0) {
      orderCoordMutation.mutate(parsedOrderId);
    }
    // Only trigger when query param orderId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderIdParam]);

  const conversationsQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: () => conversationRepository.listConversations(),
  });

  const techniciansQuery = useQuery({
    queryKey: ['technicians'],
    queryFn: () => conversationRepository.listTechnicians(),
  });

  const allConversations = useMemo(() => conversationsQuery.data ?? [], [conversationsQuery.data]);

  // Auto-select first conversation when available and nothing selected
  useEffect(() => {
    if (selectedConvId === null && !orderIdParam && allConversations.length > 0) {
      setSelectedConvId(allConversations[0].conversationId);
    }
  }, [allConversations, orderIdParam, selectedConvId]);

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allConversations
      .filter((conv) => typeFilter === 'all' || conv.conversationType === typeFilter)
      .filter((conv) => {
        if (!q) return true;
        const names = conv.participants.map((p) => p.fullName.toLowerCase()).join(' ');
        const orderRef = (conv.relatedOrderCode ?? '').toLowerCase();
        const preview = (conv.lastMessagePreview ?? '').toLowerCase();
        return names.includes(q) || orderRef.includes(q) || preview.includes(q);
      });
  }, [allConversations, typeFilter, searchTerm]);

  const activeConversation = useMemo(
    () => allConversations.find((c) => c.conversationId === selectedConvId) ?? null,
    [allConversations, selectedConvId],
  );

  const messagesQuery = useQuery({
    queryKey: ['conversation-messages', activeConversation?.conversationId],
    queryFn: () => conversationRepository.listMessages(activeConversation!.conversationId),
    enabled: activeConversation !== null,
  });

  const relatedOrderQuery = useQuery({
    queryKey: ['order', activeConversation?.relatedOrderId],
    queryFn: () => orderRepository.getOrderById(activeConversation!.relatedOrderId!),
    enabled: Boolean(activeConversation?.relatedOrderId),
  });

  const messages = useMemo(() => messagesQuery.data ?? [], [messagesQuery.data]);
  const technicians = useMemo(() => techniciansQuery.data ?? [], [techniciansQuery.data]);

  useEffect(() => {
    if (technicians.length > 0) {
      setSelectedAddTechId((prev) => prev ?? technicians[0].userId);
      setSelectedForwardTechId((prev) => prev ?? technicians[0].userId);
    }
  }, [technicians]);

  const sendMutation = useMutation({
    mutationFn: ({ conversationId, content }: { conversationId: number; content: string }) =>
      conversationRepository.sendMessage(conversationId, content),
    onMutate: () => {
      setComposerError(null);
    },
    onSuccess: async (_sent, vars) => {
      setDraftMessage('');
      await queryClient.invalidateQueries({
        queryKey: ['conversation-messages', vars.conversationId],
      });
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (err) => {
      // Keep draftMessage intact on failure so Sales can retry without retyping
      const msg = err instanceof ApiError ? err.message : 'Message delivery failed. Please retry.';
      setComposerError(msg);
      showToast(msg, 'error');
    },
  });

  const addTechnicianMutation = useMutation({
    mutationFn: ({
      conversationId,
      technicianId,
    }: {
      conversationId: number;
      technicianId: number;
    }) => conversationRepository.addTechnician(conversationId, technicianId),
    onMutate: () => {
      setAddTechError(null);
    },
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      await queryClient.invalidateQueries({
        queryKey: ['conversation-messages', updated.conversationId],
      });
      const addedTech = updated.participants.find((p) => p.role === 'Technician');
      const statusMsg = `Technician ${addedTech?.fullName ?? ''} added · Conversation Escalated`;
      setBannerMessage(statusMsg);
      showToast(statusMsg, 'success');
      setAddTechModalOpen(false);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Failed to add Technician.';
      setAddTechError(msg);
      showToast(msg, 'error');
    },
  });

  const forwardMutation = useMutation({
    mutationFn: ({
      conversationId,
      messageId,
      technicianId,
      note,
    }: {
      conversationId: number;
      messageId: number;
      technicianId: number;
      note?: string;
    }) => conversationRepository.forwardMessage(conversationId, messageId, technicianId, note),
    onMutate: () => {
      setForwardError(null);
    },
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      await queryClient.invalidateQueries({
        queryKey: ['conversation-messages', result.conversation.conversationId],
      });
      const assignedTech = result.conversation.participants.find((p) => p.role === 'Technician');
      const msg = `Message forwarded to ${assignedTech?.fullName ?? 'Technician'}. Original history preserved.`;
      setBannerMessage(msg);
      showToast(msg, 'success');
      setForwardModalOpen(false);
      setHandoverNote('');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Failed to forward message.';
      setForwardError(msg);
      showToast(msg, 'error');
    },
  });

  const handleSendSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!activeConversation || sendMutation.isPending) return;
    if (!draftMessage.trim()) {
      setComposerError('Please enter a message before sending.');
      return;
    }
    sendMutation.mutate({
      conversationId: activeConversation.conversationId,
      content: draftMessage,
    });
  };

  const handleOpenForwardModal = (messageOverride?: ChatMessageRecord) => {
    const fallbackMessage =
      messageOverride ??
      [...messages].reverse().find((m) => m.senderRole !== 'System') ??
      messages[messages.length - 1] ??
      null;
    setForwardMessageTarget(fallbackMessage);
    setForwardError(null);
    setHandoverNote('');
    setForwardModalOpen(true);
  };

  const activeTarget = activeConversation ? getConversationDisplayTarget(activeConversation) : null;
  const activeAssignedTech = activeConversation?.participants.find((p) => p.role === 'Technician');

  return (
    <div className="flex flex-col gap-md min-w-0">
      <section className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
            Chat &amp; Messaging
          </h1>
          <p className="font-body text-body-md text-slate">
            Communicate with customers and coordinate technical or payment escalations with staff.
          </p>
        </div>

        {bannerMessage ? (
          <div
            role="status"
            className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-success-surface text-on-success-surface border border-success"
          >
            <MaterialIcon name="check_circle" size={18} />
            <span className="font-label text-label-sm font-semibold">{bannerMessage}</span>
          </div>
        ) : null}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-md items-stretch min-h-[620px] min-w-0">
        {/* Left Panel: Conversation List */}
        <div className="lg:col-span-3 min-w-0 bg-surface rounded-md border border-border-gray shadow-sm flex flex-col overflow-hidden">
          <div className="p-md border-b border-border-gray flex flex-col gap-sm">
            <div className="relative">
              <MaterialIcon
                name="search"
                size={18}
                className="text-medium-gray absolute left-2.5 top-1/2 -translate-y-1/2"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className="w-full pl-8 pr-sm py-xs rounded border border-border-gray bg-surface text-dark-gray font-body text-label-lg focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            <div
              className="flex items-center gap-xs flex-wrap"
              role="tablist"
              aria-label="Conversation type"
            >
              {TYPE_FILTERS.map((filter) => {
                const active = typeFilter === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTypeFilter(filter.value)}
                    className={`px-sm py-xs rounded font-label text-label-sm transition-colors duration-state-change ${
                      active
                        ? 'bg-primary-light text-primary font-semibold'
                        : 'bg-surface-secondary text-slate hover:bg-ice-blue'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          {conversationsQuery.isLoading ? (
            <div className="p-md">
              <LoadingState label="Loading conversations..." />
            </div>
          ) : conversationsQuery.isError ? (
            <div className="p-md">
              <ErrorState
                title="Unable to load conversations"
                message={
                  conversationsQuery.error instanceof ApiError
                    ? conversationsQuery.error.message
                    : 'Failed to retrieve Sales conversations.'
                }
                onRetry={() => void conversationsQuery.refetch()}
              />
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-lg text-center flex flex-col items-center gap-xs">
              <MaterialIcon name="forum" size={28} className="text-medium-gray" />
              <span className="font-label text-label-lg text-navy">No conversations</span>
              <span className="font-label text-label-sm text-medium-gray">
                {searchTerm || typeFilter !== 'all'
                  ? 'No conversations match the current filter.'
                  : 'Authorized customer and internal threads will appear here.'}
              </span>
            </div>
          ) : (
            <ul
              aria-label="Conversation list"
              className="divide-y divide-border-gray flex-1 overflow-y-auto"
            >
              {filteredConversations.map((conv) => {
                const info = getConversationDisplayTarget(conv);
                const selected = conv.conversationId === activeConversation?.conversationId;
                return (
                  <li key={conv.conversationId}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConvId(conv.conversationId);
                        setComposerError(null);
                      }}
                      className={`w-full text-left p-md flex items-start gap-sm transition-colors duration-state-change ${
                        selected ? 'bg-primary-light' : 'bg-surface hover:bg-ice-blue'
                      }`}
                    >
                      <span className="w-9 h-9 rounded-full bg-surface border border-border-gray text-navy inline-flex items-center justify-center shrink-0 font-label text-label-sm font-semibold">
                        {info.initials}
                      </span>
                      <div className="min-w-0 flex-1 flex flex-col gap-xs">
                        <div className="flex items-center justify-between gap-xs">
                          <span className="font-label text-label-lg text-navy truncate">
                            {info.title}
                          </span>
                          <span className="font-label text-label-sm text-slate shrink-0">
                            {conv.conversationType === 'Internal' ? 'Internal' : 'Support'}
                          </span>
                        </div>
                        <p className="font-label text-label-sm text-slate truncate">
                          {conv.lastMessagePreview ?? 'No messages yet'}
                        </p>
                        <div className="flex flex-wrap items-center gap-xs">
                          <span
                            className={`px-xs py-0.5 rounded-full font-label text-label-sm font-semibold ${getStatusPillClass(conv.status)}`}
                          >
                            {conv.status}
                          </span>
                          {conv.relatedOrderCode ? (
                            <span className="px-xs py-0.5 rounded bg-surface border border-border-gray font-label text-label-sm text-navy tabular-nums">
                              {conv.relatedOrderCode}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Center Panel: Active Conversation Thread & Composer */}
        <div className="lg:col-span-6 min-w-0 bg-surface rounded-md border border-border-gray shadow-sm flex flex-col overflow-hidden">
          {!activeConversation || !activeTarget ? (
            <div className="flex-1 p-xl flex items-center justify-center">
              <EmptyState
                icon="chat_bubble_outline"
                title="No conversation selected"
                description="Select an authorized customer or internal thread from the list to inspect messages and reply."
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-w-0">
              {/* Thread Header */}
              <header className="px-md py-md border-b border-border-gray flex flex-wrap items-center justify-between gap-sm bg-surface">
                <div className="flex items-center gap-sm min-w-0">
                  <span className="w-10 h-10 rounded-full bg-primary-light text-navy inline-flex items-center justify-center shrink-0 font-label text-label-lg font-semibold">
                    {activeTarget.initials}
                  </span>
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="flex items-center gap-xs flex-wrap">
                      <h2 className="font-title text-title-lg text-navy truncate">
                        {activeTarget.title}
                      </h2>
                      <span className="px-xs py-0.5 rounded bg-surface-secondary text-slate font-label text-label-sm">
                        {activeTarget.roleLabel}
                      </span>
                      <span
                        className={`inline-flex items-center px-sm py-0.5 rounded-full font-label text-label-sm font-semibold ${getStatusPillClass(activeConversation.status)}`}
                      >
                        {activeConversation.status}
                      </span>
                    </div>
                  </div>
                </div>

                {activeConversation.status !== 'Closed' ? (
                  <div className="flex flex-wrap items-center gap-xs max-w-full">
                    <Button
                      variant="secondary"
                      disabled={messages.length === 0}
                      onClick={() => handleOpenForwardModal()}
                      leftIcon={<MaterialIcon name="forward" size={16} />}
                    >
                      Forward to Technician
                    </Button>
                    {!activeAssignedTech ? (
                      <Button
                        variant="primary"
                        onClick={() => {
                          setAddTechError(null);
                          setAddTechModalOpen(true);
                        }}
                        leftIcon={<MaterialIcon name="person_add" size={16} />}
                      >
                        Add Technician
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </header>

              {/* Message History */}
              <div
                aria-label="Message history"
                className="flex-1 p-md flex flex-col gap-md overflow-y-auto bg-surface max-h-[460px]"
              >
                {messagesQuery.isLoading ? (
                  <LoadingState label="Loading messages..." />
                ) : messagesQuery.isError ? (
                  <ErrorState
                    title="Unable to load messages"
                    message={
                      messagesQuery.error instanceof ApiError
                        ? messagesQuery.error.message
                        : 'Failed to retrieve conversation history.'
                    }
                    onRetry={() => void messagesQuery.refetch()}
                  />
                ) : messages.length === 0 ? (
                  <EmptyState
                    icon="chat"
                    title="No messages yet"
                    description="Start the conversation below."
                  />
                ) : (
                  messages.map((msg) => {
                    if (msg.senderRole === 'System') {
                      return (
                        <div
                          key={msg.messageId}
                          role="status"
                          className="self-center px-md py-xs rounded-full bg-warning-surface border border-warning text-on-warning-surface flex items-center gap-xs text-center"
                        >
                          <MaterialIcon name="engineering" size={16} />
                          <span className="font-label text-label-sm font-semibold">
                            {msg.content}
                          </span>
                        </div>
                      );
                    }

                    const isSales = msg.senderRole === 'Sales';
                    const isTech = msg.senderRole === 'Technician';

                    return (
                      <div
                        key={msg.messageId}
                        className={`flex flex-col gap-xs max-w-[85%] ${
                          isSales ? 'self-end items-end' : 'self-start items-start'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-xs font-label text-label-sm text-medium-gray">
                          <span className={isTech ? 'text-navy font-semibold' : undefined}>
                            {msg.senderName}
                          </span>
                          {isTech ? (
                            <span className="px-xs py-0.5 rounded bg-warning-surface text-on-warning-surface font-semibold">
                              Technician
                            </span>
                          ) : (
                            <span>· {msg.senderRole}</span>
                          )}
                          <span>·</span>
                          <span className="tabular-nums">{formatOrderDateTime(msg.sentAt)}</span>
                          {activeConversation.status !== 'Closed' ? (
                            <button
                              type="button"
                              onClick={() => handleOpenForwardModal(msg)}
                              aria-label={`Forward message from ${msg.senderName}`}
                              className="inline-flex items-center gap-0.5 text-primary hover:underline font-label text-label-sm"
                            >
                              <MaterialIcon name="forward" size={16} />
                              <span>Forward</span>
                            </button>
                          ) : null}
                        </div>

                        <div
                          className={`px-md py-sm rounded-md flex flex-col gap-xs ${
                            isSales
                              ? 'bg-primary-light text-dark-gray'
                              : isTech
                                ? 'bg-ice-blue border border-border-gray text-dark-gray'
                                : 'bg-surface-secondary text-dark-gray'
                          }`}
                        >
                          {msg.forwardedFrom ? (
                            <div className="p-xs rounded bg-surface border border-border-gray text-slate font-label text-label-sm flex flex-col gap-0.5">
                              <span className="font-semibold text-navy">
                                Forwarded original from {msg.forwardedFrom.senderName} (
                                {formatOrderDateTime(msg.forwardedFrom.originalSentAt)}):
                              </span>
                              <span>“{msg.forwardedFrom.originalContent}”</span>
                            </div>
                          ) : null}

                          <p className="font-body text-body-md text-dark-gray">{msg.content}</p>

                          {msg.imageUrl ? (
                            <img
                              src={msg.imageUrl}
                              alt="Message attachment preview"
                              className="max-w-xs rounded border border-border-gray object-contain"
                            />
                          ) : null}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {composerError ? (
                <div
                  role="alert"
                  className="mx-md mb-xs px-sm py-xs rounded border border-error bg-error-surface text-on-error-surface flex items-center justify-between gap-sm"
                >
                  <span className="font-label text-label-sm font-semibold">{composerError}</span>
                  {draftMessage.trim() ? (
                    <button
                      type="button"
                      onClick={() =>
                        sendMutation.mutate({
                          conversationId: activeConversation.conversationId,
                          content: draftMessage,
                        })
                      }
                      className="text-error underline font-label text-label-sm font-semibold"
                    >
                      Retry
                    </button>
                  ) : null}
                </div>
              ) : null}

              {activeConversation.status === 'Closed' ? (
                <div className="p-md border-t border-border-gray bg-surface-secondary text-center">
                  <span className="font-label text-label-sm text-medium-gray">
                    This conversation is closed.
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleSendSubmit}
                  className="p-md border-t border-border-gray bg-surface-secondary flex flex-col gap-xs"
                >
                  <div className="flex items-center gap-sm">
                    <input
                      type="text"
                      value={draftMessage}
                      onChange={(e) => {
                        setDraftMessage(e.target.value);
                        if (composerError) setComposerError(null);
                      }}
                      placeholder="Type your message..."
                      aria-label="Type your message"
                      className="flex-1 min-w-0 px-md py-sm rounded border border-border-gray bg-surface text-dark-gray font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      isLoading={sendMutation.isPending}
                      loadingLabel="Sending..."
                      leftIcon={<MaterialIcon name="send" size={18} />}
                    >
                      Send
                    </Button>
                  </div>
                  <span className="font-label text-label-sm text-medium-gray">
                    Attachment upload policy is TBD; only authorized text messages and forwarded
                    history are active in mock mode.
                  </span>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Right Panel: Conversation Information & Authorized Order Context */}
        <aside
          aria-label="Conversation Information"
          className="lg:col-span-3 min-w-0 bg-surface rounded-md border border-border-gray shadow-sm p-md flex flex-col gap-md"
        >
          <h2 className="font-title text-title-lg text-navy pb-sm border-b border-border-gray">
            Conversation Info
          </h2>

          {activeConversation && activeTarget ? (
            <>
              <dl className="flex flex-col gap-sm">
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">Conversation Type</dt>
                  <dd className="font-label text-label-lg text-navy">
                    {activeConversation.conversationType === 'Customer_Support'
                      ? 'Customer Support'
                      : 'Internal'}
                  </dd>
                </div>

                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">Conversation Status</dt>
                  <dd>
                    <span
                      className={`inline-flex items-center px-sm py-0.5 rounded-full font-label text-label-sm font-semibold ${getStatusPillClass(activeConversation.status)}`}
                    >
                      {activeConversation.status}
                    </span>
                  </dd>
                </div>

                {activeConversation.conversationType === 'Customer_Support' ? (
                  <>
                    <div className="flex flex-col gap-xs">
                      <dt className="font-label text-label-sm text-medium-gray">Customer Name</dt>
                      <dd className="font-label text-label-lg text-navy">{activeTarget.title}</dd>
                    </div>
                    {activeTarget.email ? (
                      <div className="flex flex-col gap-xs">
                        <dt className="font-label text-label-sm text-medium-gray">
                          Customer Email
                        </dt>
                        <dd className="font-label text-label-sm text-dark-gray break-all">
                          {activeTarget.email}
                        </dd>
                      </div>
                    ) : null}
                  </>
                ) : null}

                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">Participants</dt>
                  <dd className="flex flex-col gap-xs">
                    {activeConversation.participants.map((participant) => (
                      <span
                        key={participant.userId}
                        className={`font-label text-label-sm ${
                          participant.role === 'Technician'
                            ? 'text-navy font-semibold'
                            : 'text-dark-gray'
                        }`}
                      >
                        {participant.fullName} ({participant.role})
                      </span>
                    ))}
                  </dd>
                </div>

                {activeAssignedTech ? (
                  <div className="flex flex-col gap-xs">
                    <dt className="font-label text-label-sm text-medium-gray">
                      Assigned Technician
                    </dt>
                    <dd className="font-label text-label-lg text-navy">
                      {activeAssignedTech.fullName} (Technician)
                    </dd>
                  </div>
                ) : null}

                {activeConversation.relatedOrderCode ? (
                  <div className="flex flex-col gap-xs pt-sm border-t border-border-gray">
                    <dt className="font-label text-label-sm text-medium-gray">Related Order</dt>
                    <dd className="font-label text-label-lg text-navy tabular-nums">
                      {activeConversation.relatedOrderCode}
                    </dd>
                    {relatedOrderQuery.data ? (
                      <dd className="flex flex-col gap-xs p-sm rounded bg-ice-blue border border-border-gray">
                        <div className="flex items-center justify-between gap-xs">
                          <StatusBadge status={relatedOrderQuery.data.orderStatus} />
                          <span className="font-label text-label-sm font-semibold text-navy tabular-nums">
                            ${relatedOrderQuery.data.finalAmount}
                          </span>
                        </div>
                        <span className="font-label text-label-sm text-slate">
                          {formatPaymentChannel(relatedOrderQuery.data.paymentChannel)}
                        </span>
                        {relatedOrderQuery.data.exceptionSummary ? (
                          <span className="font-label text-label-sm text-on-error-surface font-semibold">
                            {relatedOrderQuery.data.exceptionSummary.code}
                            {relatedOrderQuery.data.exceptionSummary.receivedAmount
                              ? ` · Received ${relatedOrderQuery.data.exceptionSummary.receivedAmount} USDC`
                              : ''}
                          </span>
                        ) : null}
                      </dd>
                    ) : null}
                  </div>
                ) : null}
              </dl>

              {activeConversation.relatedOrderId ? (
                <Link
                  to={`/orders/${activeConversation.relatedOrderId}`}
                  className="mt-auto inline-flex items-center justify-center gap-xs px-md py-sm rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg"
                >
                  <MaterialIcon name="receipt_long" size={18} />
                  <span>View Order Details</span>
                </Link>
              ) : null}
            </>
          ) : (
            <p className="font-body text-body-md text-medium-gray">
              Select a conversation to view participant and order context.
            </p>
          )}
        </aside>
      </section>

      {/* FR_S_018: Add Technician Modal */}
      <Modal
        isOpen={addTechModalOpen}
        onClose={() => {
          if (!addTechnicianMutation.isPending) setAddTechModalOpen(false);
        }}
        title="Add Technician to Conversation"
        description="Assign an available Technician to this conversation. Existing messages remain preserved."
        footer={
          <>
            <Button
              variant="secondary"
              disabled={addTechnicianMutation.isPending}
              onClick={() => setAddTechModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={addTechnicianMutation.isPending}
              loadingLabel="Adding..."
              disabled={selectedAddTechId === null || activeConversation === null}
              onClick={() => {
                if (activeConversation && selectedAddTechId !== null) {
                  addTechnicianMutation.mutate({
                    conversationId: activeConversation.conversationId,
                    technicianId: selectedAddTechId,
                  });
                }
              }}
              leftIcon={<MaterialIcon name="person_add" size={18} />}
            >
              Add Technician
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-md">
          {activeConversation?.relatedOrderCode ? (
            <div className="p-sm rounded bg-ice-blue border border-border-gray font-label text-label-sm text-slate">
              Order Reference:{' '}
              <strong className="text-navy tabular-nums">
                {activeConversation.relatedOrderCode}
              </strong>
            </div>
          ) : null}

          <fieldset className="flex flex-col gap-sm">
            <legend className="font-label text-label-lg text-navy mb-xs">
              Available Technicians
            </legend>
            {technicians.map((tech) => {
              const checked = selectedAddTechId === tech.userId;
              const initials = tech.fullName
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? '')
                .join('');

              return (
                <label
                  key={tech.userId}
                  className={`flex items-center justify-between gap-md p-md rounded border cursor-pointer transition-colors duration-state-change ${
                    checked
                      ? 'border-primary bg-primary-light'
                      : 'border-border-gray bg-surface hover:bg-ice-blue'
                  }`}
                >
                  <div className="flex items-center gap-sm">
                    <input
                      type="radio"
                      name="add-technician"
                      checked={checked}
                      onChange={() => setSelectedAddTechId(tech.userId)}
                      className="text-primary focus:ring-primary"
                    />
                    <span className="w-9 h-9 rounded-full bg-surface border border-border-gray text-navy inline-flex items-center justify-center font-label text-label-sm font-semibold">
                      {initials}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label text-label-lg text-navy">{tech.fullName}</span>
                      <span className="font-label text-label-sm text-slate">
                        Technician · {tech.specialty}
                      </span>
                    </div>
                  </div>
                  <span className="px-sm py-0.5 rounded-full bg-success-surface text-on-success-surface font-label text-label-sm font-semibold">
                    {tech.availabilityStatus}
                  </span>
                </label>
              );
            })}
          </fieldset>

          {addTechError ? (
            <div
              role="alert"
              className="p-sm rounded border border-error bg-error-surface text-on-error-surface font-label text-label-sm font-semibold"
            >
              {addTechError}
            </div>
          ) : null}
        </div>
      </Modal>

      {/* FR_S_018: Forward Message to Technician Modal */}
      <Modal
        isOpen={forwardModalOpen}
        onClose={() => {
          if (!forwardMutation.isPending) setForwardModalOpen(false);
        }}
        title="Forward to Technician"
        description="Forward the selected message to an eligible Technician while keeping the original message and Sales access intact."
        footer={
          <>
            <Button
              variant="secondary"
              disabled={forwardMutation.isPending}
              onClick={() => setForwardModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={forwardMutation.isPending}
              loadingLabel="Forwarding..."
              disabled={
                !activeConversation || !forwardMessageTarget || selectedForwardTechId === null
              }
              onClick={() => {
                if (activeConversation && forwardMessageTarget && selectedForwardTechId !== null) {
                  forwardMutation.mutate({
                    conversationId: activeConversation.conversationId,
                    messageId: forwardMessageTarget.messageId,
                    technicianId: selectedForwardTechId,
                    note: handoverNote,
                  });
                }
              }}
              leftIcon={<MaterialIcon name="forward" size={18} />}
            >
              Forward Conversation
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-md">
          {forwardMessageTarget ? (
            <div className="p-md rounded bg-ice-blue border border-border-gray flex flex-col gap-xs">
              <span className="font-label text-label-sm font-semibold text-slate">
                Selected Message Preview
              </span>
              <span className="font-label text-label-sm text-navy font-semibold">
                {forwardMessageTarget.senderName} ({forwardMessageTarget.senderRole}) ·{' '}
                {formatOrderDateTime(forwardMessageTarget.sentAt)}
              </span>
              <p className="font-body text-body-md text-dark-gray">
                “{forwardMessageTarget.content}”
              </p>
              {activeConversation?.relatedOrderCode ? (
                <span className="font-label text-label-sm text-slate tabular-nums">
                  Order Reference: {activeConversation.relatedOrderCode}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-xs">
            <label htmlFor="forward-tech-select" className="font-label text-label-lg text-navy">
              Select Eligible Technician
            </label>
            <select
              id="forward-tech-select"
              value={selectedForwardTechId ?? ''}
              onChange={(e) => setSelectedForwardTechId(Number(e.target.value))}
              className="w-full pl-md pr-xl py-sm rounded border border-border-gray bg-surface text-dark-gray font-body text-body-md truncate focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {technicians.map((tech) => (
                <option key={tech.userId} value={tech.userId}>
                  {tech.fullName} — Technician ({tech.specialty})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="handover-note" className="font-label text-label-lg text-navy">
              Handover Note (Optional)
            </label>
            <textarea
              id="handover-note"
              rows={3}
              value={handoverNote}
              onChange={(e) => setHandoverNote(e.target.value)}
              placeholder="Add coordination context for the Technician..."
              className="w-full pl-md pr-xl py-sm rounded border border-border-gray bg-surface text-dark-gray font-body text-body-md truncate focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          {forwardError ? (
            <div
              role="alert"
              className="p-sm rounded border border-error bg-error-surface text-on-error-surface font-label text-label-sm font-semibold"
            >
              {forwardError}
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
