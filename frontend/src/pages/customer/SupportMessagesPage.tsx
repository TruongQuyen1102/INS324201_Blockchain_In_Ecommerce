import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ImagePlus,
  Lock,
  MessageSquare,
  Plus,
  ReceiptText,
  Search,
  Send,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { extractLatestOrderCodeFromMessages, parseOrderTag } from '../../utils/chatMessageTag';

type StatusTab = 'All' | 'Open' | 'Escalated' | 'Closed';

export const SupportMessagesPage: React.FC = () => {
  const {
    currentUser,
    userOrders,
    conversations,
    activeConversation,
    selectedChatOrderCode,
    setChatOrderCode,
    selectConversation,
    startNewConversation,
    refreshConversations,
    sendChatMessage,
  } = useApp();

  const [query, setQuery] = useState('');
  const [statusTab, setStatusTab] = useState<StatusTab>('All');
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Real-time 3s sync + tab focus sync while on Support Messages page
  useEffect(() => {
    if (!currentUser) return;
    void refreshConversations();
    const timer = window.setInterval(() => {
      void refreshConversations();
    }, 3000);
    const onFocus = () => {
      void refreshConversations();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [currentUser, refreshConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.conversation_id, activeConversation?.messages.length]);

  const filteredTickets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter((c) => {
      const matchTab = statusTab === 'All' || c.status === statusTab;
      const ordCode = extractLatestOrderCodeFromMessages(c.messages) || '';
      const lastContent = c.messages[c.messages.length - 1]?.content || '';
      const matchQ =
        !q ||
        `#${c.conversation_id}`.includes(q) ||
        ordCode.toLowerCase().includes(q) ||
        lastContent.toLowerCase().includes(q);
      return matchTab && matchQ;
    });
  }, [conversations, query, statusTab]);

  if (!currentUser) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-20 text-center">
        <MessageSquare className="w-12 h-12 text-[#0056D2] mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-[#002761] mb-2">
          Sign in to view your Support Messages
        </h1>
        <p className="text-sm text-[#757575] mb-6">
          Track payment assistance tickets, share receipts, and chat directly with Sales &amp; Web3
          Engineers.
        </p>
        <Link
          to="/signin"
          className="inline-flex items-center px-6 py-2.5 rounded-lg bg-[#0056D2] text-white font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const isClosed = activeConversation?.status === 'Closed';
  const isNewDraft = activeConversation?.conversation_id === 0;
  const canPickOrder = !isClosed && (isNewDraft || activeConversation?.messages.length === 0);
  const currentOrderCode =
    (!canPickOrder
      ? activeConversation?.context_order_code
      : selectedChatOrderCode ?? activeConversation?.context_order_code) || '';

  const linkedOrderObj = currentOrderCode
    ? userOrders.find((o) => o.order_code.toUpperCase() === currentOrderCode.toUpperCase())
    : undefined;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (isClosed || (!input.trim() && !attachedImage)) return;
    void sendChatMessage(input, attachedImage);
    setInput('');
    setAttachedImage(null);
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachedImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#002761]">Support Messages</h1>
          <p className="text-sm text-[#48546E] mt-1">
            Manage your support tickets, attach payment proofs, and chat with Sales &amp; Web3
            Technicians.
          </p>
        </div>

        <button
          type="button"
          onClick={() => startNewConversation(null)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-semibold shadow-sm cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Support Ticket
        </button>
      </div>

      {/* 2-Column Workspace */}
      <div className="bg-white rounded-2xl border border-[#DAE1ED] shadow-card overflow-hidden grid lg:grid-cols-12 min-h-[600px] lg:h-[calc(100vh-230px)]">
        {/* Left Sidebar: Customer Tickets */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#DAE1ED] flex flex-col min-h-0">
          <div className="p-4 border-b border-[#EEF2F7] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ticket # or Order ID..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DAE1ED] text-sm placeholder-[#94A3B8] focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Open', 'Escalated', 'Closed'] as StatusTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    statusTab === tab
                      ? 'bg-[#002761] text-white'
                      : 'bg-[#F3F6FB] text-[#48546E] hover:text-[#002761]'
                  }`}
                >
                  {tab === 'All' ? `All (${conversations.length})` : tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2F7]">
            {isNewDraft && (
              <div className="p-4 bg-[#E8F1FF]/80 border-l-[3px] border-[#0056D2]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#002761]">New Support Ticket</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0056D2] text-white text-[10px] font-bold">
                    Draft
                  </span>
                </div>
                <p className="text-xs text-[#48546E] mt-1">
                  {currentOrderCode
                    ? `Regarding Order #${currentOrderCode}`
                    : 'Choose an order or send your first message'}
                </p>
              </div>
            )}

            {filteredTickets.length === 0 && !isNewDraft ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                No support tickets match this filter.
              </div>
            ) : (
              filteredTickets.map((conv) => {
                const selected =
                  !isNewDraft && activeConversation?.conversation_id === conv.conversation_id;
                const ordCode = extractLatestOrderCodeFromMessages(conv.messages);
                const lastMsg = conv.messages[conv.messages.length - 1];
                const lastText = lastMsg
                  ? parseOrderTag(lastMsg.content || '').body || lastMsg.content
                  : 'No messages yet';

                return (
                  <button
                    key={conv.conversation_id}
                    type="button"
                    onClick={() => selectConversation(conv.conversation_id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#E8F1FF]/70 border-l-[3px] border-[#0056D2]'
                        : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#002761]">
                        Ticket #{conv.conversation_id}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {formatTime(lastMsg?.sent_at || conv.updated_at)}
                      </span>
                    </div>

                    {ordCode && (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-[#E3EEFF] text-[#0056D2] text-[11px] font-bold">
                        <ReceiptText className="w-3 h-3" />
                        {ordCode}
                      </span>
                    )}

                    <p className="text-xs text-[#48546E] line-clamp-2 mt-1.5 leading-relaxed">
                      {lastText}
                    </p>

                    <div className="mt-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          conv.status === 'Escalated'
                            ? 'bg-[#FFF4E5] text-[#C86A00]'
                            : conv.status === 'Closed'
                            ? 'bg-[#F1F5F9] text-[#64748B]'
                            : 'bg-[#E6F6EF] text-[#1B8057]'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {conv.status}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Panel: Active Ticket Conversation */}
        {activeConversation ? (
          <section className="lg:col-span-8 flex flex-col min-h-0">
            {/* Thread Header */}
            <div className="px-6 py-4 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3 bg-white">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-[#002761]">
                    {isNewDraft
                      ? 'New Support Ticket'
                      : `Support Ticket #${activeConversation.conversation_id}`}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      activeConversation.status === 'Escalated'
                        ? 'bg-[#FFF4E5] text-[#C86A00]'
                        : activeConversation.status === 'Closed'
                        ? 'bg-[#F1F5F9] text-[#64748B]'
                        : 'bg-[#E6F6EF] text-[#1B8057]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {activeConversation.status}
                  </span>
                </div>
                <p className="text-xs text-[#64748B]">
                  {activeConversation.status === 'Escalated'
                    ? 'Escalated to Web3 Technician & Sales Operations'
                    : 'Connected to Course Sales Support Team'}
                </p>
              </div>

              {currentOrderCode && (
                <Link
                  to={`/orders/${currentOrderCode}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#0056D2]"
                >
                  View Order #{currentOrderCode}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {/* Spacious Order Context Selector Bar */}
            <div className="px-6 py-3 bg-[#F3F8FF] border-b border-[#DCE8FA] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 flex-1 min-w-[240px]">
                <ReceiptText className="w-4 h-4 text-[#0056D2] shrink-0" />
                <span className="font-bold text-[#002761] shrink-0">Order Reference:</span>
                {!canPickOrder ? (
                  <span className="font-semibold text-[#002761]">
                    {linkedOrderObj
                      ? `Order #${linkedOrderObj.order_code} — ${linkedOrderObj.order_status} ($${linkedOrderObj.final_amount.toFixed(2)})`
                      : currentOrderCode
                      ? `Order #${currentOrderCode}`
                      : 'General Support'}
                  </span>
                ) : (
                  <select
                    aria-label="Select order to discuss"
                    value={currentOrderCode}
                    onChange={(e) => setChatOrderCode(e.target.value || null)}
                    className="flex-1 max-w-md bg-white border border-[#C6DCFF] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#002761] focus:outline-none focus:border-[#0056D2]"
                  >
                    <option value="">General Support (No specific order)</option>
                    {userOrders.map((ord) => (
                      <option key={ord.order_code} value={ord.order_code}>
                        Order #{ord.order_code} — {ord.order_status} (${ord.final_amount.toFixed(2)})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Message Stream */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FAFBFD]">
              {activeConversation.messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto text-sm text-[#64748B]">
                  <MessageSquare className="w-10 h-10 text-[#94A3B8] mb-3" />
                  <p className="font-bold text-[#002761]">
                    {currentOrderCode
                      ? `Ready to assist with Order #${currentOrderCode}`
                      : 'Start a New Support Conversation'}
                  </p>
                  <p className="text-xs mt-1 leading-relaxed">
                    Choose an order above (optional), attach your payment receipt screenshot if
                    needed, and send your message below.
                  </p>
                </div>
              ) : (
                activeConversation.messages.map((msg) => {
                  const isCustomer = msg.sender_role === 'Customer';
                  const isTech = msg.sender_role === 'Technician';
                  const parsed = parseOrderTag(msg.content || '');
                  return (
                    <div
                      key={msg.message_id}
                      className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[11px] font-medium text-[#64748B] mb-1">
                        {isCustomer ? 'You' : msg.sender_name} • {formatTime(msg.sent_at)}
                      </span>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                          isCustomer
                            ? 'bg-[#0056D2] text-white rounded-tr-sm'
                            : isTech
                            ? 'bg-[#EEF2FF] border border-[#C7D2FE] text-[#1E1B4B] rounded-tl-sm'
                            : 'bg-white border border-[#DAE1ED] text-[#1F2937] rounded-tl-sm'
                        }`}
                      >
                        {parsed.orderCode && (
                          <Link
                            to={`/orders/${parsed.orderCode}`}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold mb-1.5 ${
                              isCustomer
                                ? 'bg-white/20 text-white hover:bg-white/30'
                                : 'bg-[#E3EEFF] text-[#0056D2] hover:bg-[#D4E5FF]'
                            }`}
                          >
                            <ReceiptText className="w-3 h-3" />
                            Order #{parsed.orderCode}
                          </Link>
                        )}
                        {msg.image_url && (
                          <img
                            src={msg.image_url}
                            alt="Attachment"
                            className="rounded-lg mb-2 max-h-52 object-cover border border-white/20"
                          />
                        )}
                        {parsed.body && <p>{parsed.body}</p>}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Bottom Composer / Closed Ticket Read-Only Footer */}
            {isClosed ? (
              <div className="p-4 bg-[#F8FAFC] border-t border-[#DAE1ED] flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#48546E]">
                  <Lock className="w-4 h-4 text-[#64748B]" />
                  This support ticket was closed by Sales (read-only). Need more help?
                </span>
                <button
                  type="button"
                  onClick={() => startNewConversation(currentOrderCode || null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Start New Support Chat
                </button>
              </div>
            ) : (
              <form onSubmit={handleSend} className="p-4 border-t border-[#EEF2F7] bg-white">
                {attachedImage && (
                  <div className="mb-3 flex items-center gap-3 p-2 rounded-xl bg-[#F8FAFC] border border-[#DAE1ED]">
                    <img
                      src={attachedImage}
                      alt="Preview"
                      className="w-12 h-12 rounded-lg object-cover border border-[#DAE1ED]"
                    />
                    <span className="text-xs font-semibold text-[#48546E] flex-1 truncate">
                      Transaction screenshot attached
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      className="text-xs font-bold text-[#D32F2F] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImagePick}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    title="Attach payment screenshot"
                    className="p-2.5 rounded-full border border-[#DAE1ED] text-[#48546E] hover:border-[#0056D2] hover:text-[#0056D2] cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      currentOrderCode
                        ? `Write a message about Order #${currentOrderCode}...`
                        : 'Write a message to Course Support...'
                    }
                    className="flex-1 px-4 py-2.5 rounded-full border border-[#DAE1ED] bg-[#F8FAFC] focus:bg-white text-sm focus:outline-none focus:border-[#0056D2]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-bold shadow-sm cursor-pointer"
                  >
                    Send
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </section>
        ) : (
          <div className="lg:col-span-8 flex items-center justify-center text-sm text-[#64748B]">
            Select a ticket or create a new support conversation.
          </div>
        )}
      </div>
    </div>
  );
};
