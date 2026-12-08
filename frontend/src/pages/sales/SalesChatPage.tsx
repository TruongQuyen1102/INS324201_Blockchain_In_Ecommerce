import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Lock,
  Paperclip,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  UserPlus,
  X,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { parseOrderTag } from '../../utils/chatMessageTag';

export const SalesChatPage: React.FC = () => {
  const {
    technicians,
    conversations,
    getOrderByCode,
    markConversationRead,
    sendSalesMessage,
    escalateConversationToTech,
    closeConversation,
    regenerateOrder,
  } = useSales();

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialConvParam = Number(searchParams.get('conv'));
  const [selectedId, setSelectedId] = useState<number>(
    Number.isFinite(initialConvParam) && initialConvParam > 0
      ? initialConvParam
      : conversations[0]?.conversation_id ?? 1
  );
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'All' | 'Customer' | 'Internal'>('All');
  const [draft, setDraft] = useState('');
  const [attachedFile, setAttachedFile] = useState<string | null>(null);

  // Technician picker popover state
  const [techPickerOpen, setTechPickerOpen] = useState(false);
  const [selectedTechLabel, setSelectedTechLabel] = useState<string>(
    technicians[0]?.label ?? 'Truong Quyen (Tech)'
  );
  const [handoffNote, setHandoffNote] = useState('');
  const techPickerRef = useRef<HTMLDivElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const convParam = Number(searchParams.get('conv'));
    if (Number.isFinite(convParam) && convParam > 0) {
      setSelectedId(convParam);
    }
  }, [searchParams]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (techPickerRef.current && !techPickerRef.current.contains(e.target as Node)) {
        setTechPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      const matchTab = tab === 'All' || c.conversation_type === tab;
      const matchQ =
        !q ||
        c.participant_name.toLowerCase().includes(q) ||
        c.participant_email.toLowerCase().includes(q) ||
        (c.linked_order_code && c.linked_order_code.toLowerCase().includes(q));
      return matchTab && matchQ;
    });
  }, [conversations, search, tab]);

  const activeConv =
    filteredConversations.find((c) => c.conversation_id === selectedId) ??
    filteredConversations[0] ??
    conversations.find((c) => c.conversation_id === selectedId);

  // Single assigned Technician per conversation (matches conversations.technician_id in SQL)
  const assignedTech = useMemo(() => {
    if (!activeConv) return null;
    if (activeConv.technician_assigned) {
      return activeConv.technician_assigned.split(',')[0].trim();
    }
    return activeConv.assigned_technicians?.[0] ?? null;
  }, [activeConv]);

  const linkedOrder = activeConv?.linked_order_code
    ? getOrderByCode(activeConv.linked_order_code)
    : undefined;
  const canRegenLinkedOrder =
    linkedOrder &&
    (linkedOrder.order_status === 'Payment Exception' || linkedOrder.order_status === 'Expired');

  useEffect(() => {
    if (activeConv?.unread) {
      markConversationRead(activeConv.conversation_id);
    }
    setTechPickerOpen(false);
  }, [activeConv?.conversation_id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length]);

  const getInitials = (name: string) => {
    const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || activeConv.status === 'Closed' || (!draft.trim() && !attachedFile)) return;
    sendSalesMessage(activeConv.conversation_id, draft, attachedFile);
    setDraft('');
    setAttachedFile(null);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFile(file.name);
    }
    e.target.value = '';
  };

  const handleConfirmAddTech = () => {
    if (!activeConv || !selectedTechLabel) return;
    escalateConversationToTech(activeConv.conversation_id, selectedTechLabel, handoffNote);
    setHandoffNote('');
    setTechPickerOpen(false);
  };

  const handleRegenerateLinked = async (orderCode: string) => {
    const created = await regenerateOrder(orderCode);
    if (created) {
      navigate(`/sales/orders/${created.order_code}`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-[28px] font-bold text-[#002761] leading-tight">Chat &amp; Messaging</h1>
        <p className="text-sm text-[#48546E] mt-1">
          Communicate with customers and collaborate with internal staff.
        </p>
      </div>

      {/* Main Split Workspace */}
      <div className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden grid lg:grid-cols-12 min-h-[600px] lg:h-[calc(100vh-210px)]">
        {/* Left Sidebar: Conversations */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#DAE1ED] flex flex-col min-h-0">
          <div className="p-4 border-b border-[#EEF2F7] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DAE1ED] text-sm placeholder-[#94A3B8] focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <div className="flex items-center gap-2">
              {(
                [
                  { key: 'All', label: `All (${conversations.length})` },
                  { key: 'Customer', label: 'Customer' },
                  { key: 'Internal', label: 'Internal' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    tab === item.key
                      ? 'bg-[#0056D2] text-white'
                      : 'bg-[#F3F6FB] text-[#48546E] hover:text-[#002761]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2F7]">
            {filteredConversations.map((conv) => {
              const selected = activeConv?.conversation_id === conv.conversation_id;
              const lastMsg = conv.messages[conv.messages.length - 1];
              return (
                <button
                  key={conv.conversation_id}
                  type="button"
                  onClick={() => {
                    setSelectedId(conv.conversation_id);
                    markConversationRead(conv.conversation_id);
                  }}
                  className={`w-full text-left p-4 transition-colors flex items-start gap-3 cursor-pointer ${
                    selected
                      ? 'bg-[#E8F1FF]/70 border-l-[3px] border-[#0056D2]'
                      : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-[#E8F1FF] text-[#0056D2] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {getInitials(conv.participant_name)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#002761] truncate">
                        {conv.participant_name}
                      </p>
                      <span className="text-[11px] text-[#64748B] shrink-0">
                        {conv.updated_label}
                      </span>
                    </div>

                    <p className="text-xs text-[#48546E] line-clamp-2 mt-1 leading-relaxed">
                      {lastMsg
                        ? parseOrderTag(lastMsg.content).body || lastMsg.content
                        : 'Start a conversation...'}
                    </p>

                    <div className="flex items-center justify-between mt-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          conv.conversation_type === 'Internal'
                            ? 'bg-[#002761] text-white'
                            : conv.status === 'Escalated'
                            ? 'bg-[#FFF4E5] text-[#C86A00]'
                            : conv.status === 'Closed'
                            ? 'bg-[#F1F5F9] text-[#64748B]'
                            : 'bg-[#E6F6EF] text-[#1B8057]'
                        }`}
                      >
                        {conv.conversation_type === 'Internal' ? 'Internal' : conv.status}
                      </span>

                      {conv.unread && <span className="w-2 h-2 rounded-full bg-[#0056D2]" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Thread Workspace */}
        {activeConv ? (
          <section className="lg:col-span-8 flex flex-col min-h-0">
            {/* Thread Header */}
            <div className="p-4 sm:px-6 border-b border-[#EEF2F7] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#E8F1FF] text-[#0056D2] text-sm font-bold flex items-center justify-center shrink-0">
                    {getInitials(activeConv.participant_name)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[#002761] truncate">
                        {activeConv.participant_name}
                      </h2>
                      <span className="text-xs text-[#64748B]">
                        ({activeConv.participant_email})
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#48546E] text-[11px] font-bold">
                        {activeConv.participant_role}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          activeConv.status === 'Escalated'
                            ? 'bg-[#FFF4E5] text-[#C86A00]'
                            : activeConv.status === 'Closed'
                            ? 'bg-[#F1F5F9] text-[#64748B]'
                            : 'bg-[#E6F6EF] text-[#1B8057]'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {activeConv.status}
                      </span>
                    </div>

                    {assignedTech && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span className="text-[11px] font-semibold text-[#64748B]">
                          Assigned Tech:
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#3730A3] text-[11px] font-bold">
                          {assignedTech}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons: Escalate / Reassign Single Tech + Close / Reopen */}
              {activeConv.conversation_type === 'Customer' && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Single-Technician Selector Popover */}
                  {activeConv.status !== 'Closed' && (
                    <div className="relative" ref={techPickerRef}>
                      <button
                        type="button"
                        onClick={() => {
                          const defaultChoice =
                            technicians.find((t) => t.label !== assignedTech) ?? technicians[0];
                          if (defaultChoice) setSelectedTechLabel(defaultChoice.label);
                          setTechPickerOpen((v) => !v);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-xs cursor-pointer ${
                          assignedTech
                            ? 'bg-[#FFF4E5] border border-[#FDE68A] text-[#C86A00] hover:bg-[#FFEDD5]'
                            : 'bg-[#0056D2] hover:bg-[#0048B0] text-white'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        {assignedTech ? 'Reassign Tech' : 'Escalate / Add Tech'}
                        <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                      </button>

                      {techPickerOpen && (
                        <div className="absolute left-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-[#DAE1ED] shadow-xl p-4 z-40 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-bold text-[#002761]">
                                {assignedTech
                                  ? 'Reassign Technician'
                                  : 'Select Technician to Escalate'}
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                Each conversation is assigned to 1 responsible Technician
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setTechPickerOpen(false)}
                              className="text-[#64748B] hover:text-[#002761] cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="space-y-2">
                            {technicians.map((tech) => {
                              const isCurrent = assignedTech === tech.label;
                              const isSelected = selectedTechLabel === tech.label;

                              return (
                                <button
                                  key={tech.user_id}
                                  type="button"
                                  disabled={isCurrent}
                                  onClick={() => setSelectedTechLabel(tech.label)}
                                  className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-start justify-between gap-2 ${
                                    isCurrent
                                      ? 'bg-[#F8FAFC] border-[#E2E8F0] opacity-70 cursor-not-allowed'
                                      : isSelected
                                      ? 'bg-[#E8F1FF] border-[#0056D2] cursor-pointer'
                                      : 'bg-white border-[#DAE1ED] hover:border-[#94B8F5] cursor-pointer'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-bold text-[#002761]">
                                        {tech.full_name}
                                      </span>
                                      <span
                                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                                          tech.availability === 'Online'
                                            ? 'bg-[#E6F6EF] text-[#1B8057]'
                                            : 'bg-[#FFF4E5] text-[#C86A00]'
                                        }`}
                                      >
                                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                        {tech.availability}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-[#48546E] mt-0.5">
                                      {tech.specialty}
                                    </p>
                                    <p className="text-[10px] text-[#64748B]">{tech.email}</p>
                                  </div>

                                  {isCurrent ? (
                                    <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#3730A3] text-[10px] font-bold shrink-0">
                                      Assigned
                                    </span>
                                  ) : isSelected ? (
                                    <span className="w-5 h-5 rounded-full bg-[#0056D2] text-white flex items-center justify-center shrink-0">
                                      <Check className="w-3 h-3" />
                                    </span>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-[#002761] mb-1">
                              Handoff Note (optional)
                            </label>
                            <input
                              type="text"
                              value={handoffNote}
                              onChange={(e) => setHandoffNote(e.target.value)}
                              placeholder="e.g. Please verify tx hash & underpayment refund..."
                              className="w-full px-3 py-1.5 rounded-lg border border-[#DAE1ED] text-xs focus:outline-none focus:border-[#0056D2]"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setTechPickerOpen(false)}
                              className="px-3 py-1.5 rounded-lg border border-[#DAE1ED] text-xs font-semibold text-[#48546E] hover:text-[#002761] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={assignedTech === selectedTechLabel}
                              onClick={handleConfirmAddTech}
                              className="px-3.5 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                            >
                              {assignedTech ? 'Confirm Reassign' : 'Confirm & Assign Tech'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeConv.status !== 'Closed' && (
                    <button
                      type="button"
                      onClick={() => closeConversation(activeConv.conversation_id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#DAE1ED] hover:border-[#002761] bg-white text-xs font-bold text-[#334155] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Close
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Linked Order Banner */}
            {activeConv.linked_order_code && (
              <div className="px-6 py-3 bg-[#FFF5F5] border-b border-[#FECACA] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-[#002761]">
                  <AlertCircle className="w-4 h-4 text-[#D32F2F] shrink-0" />
                  <span>
                    Linked Order:{' '}
                    <strong className="text-[#0056D2]">{activeConv.linked_order_code}</strong>
                    {activeConv.linked_order_summary && (
                      <span className="font-semibold text-[#D32F2F]">
                        {' '}
                        • {activeConv.linked_order_summary}
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-4 font-bold">
                  {canRegenLinkedOrder && (
                    <button
                      type="button"
                      onClick={() => handleRegenerateLinked(activeConv.linked_order_code!)}
                      className="inline-flex items-center gap-1 text-[#0056D2] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Regenerate Order
                    </button>
                  )}
                  <Link
                    to={`/sales/orders/${activeConv.linked_order_code}`}
                    className="inline-flex items-center gap-1 text-[#0056D2] hover:underline"
                  >
                    View Order Details
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* Message History */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#FAFBFD]">
              {activeConv.messages.length === 0 ? (
                <div className="text-center py-12 text-xs text-[#64748B]">
                  No messages yet. Write a reply below to start the conversation.
                </div>
              ) : (
                activeConv.messages.map((msg) => {
                  const isSales = msg.sender_role === 'Sales';
                  const isTech = msg.sender_role === 'Technician';
                  const parsed = parseOrderTag(msg.content || '');

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isSales ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[11px] font-medium text-[#64748B] mb-1.5">
                        {msg.sender_name} • {msg.sent_at}
                      </span>

                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                          isSales
                            ? 'bg-[#0056D2] text-white rounded-tr-sm'
                            : isTech
                            ? 'bg-[#EEF2FF] border border-[#C7D2FE] text-[#1E1B4B] rounded-tl-sm'
                            : 'bg-white border border-[#DAE1ED] text-[#1F2937] rounded-tl-sm'
                        }`}
                      >
                        {parsed.orderCode && (
                          <Link
                            to={`/sales/orders/${parsed.orderCode}`}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold mb-1.5 ${
                              isSales
                                ? 'bg-white/20 text-white hover:bg-white/30'
                                : 'bg-[#E3EEFF] text-[#0056D2] hover:bg-[#D4E5FF]'
                            }`}
                          >
                            <ReceiptText className="w-3 h-3" />
                            Order #{parsed.orderCode}
                          </Link>
                        )}
                        {parsed.body && <p>{parsed.body}</p>}
                        {msg.attachment && (
                          <div
                            className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
                              isSales
                                ? 'bg-white/15 text-white'
                                : 'bg-[#F3F8FF] border border-[#CFE0FF] text-[#0056D2]'
                            }`}
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            {msg.attachment}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Reply Composer (Kiểu A: Closed tickets are strictly read-only) */}
            <form onSubmit={handleSend} className="p-4 border-t border-[#EEF2F7] bg-white">
              {activeConv.status === 'Closed' ? (
                <div className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DAE1ED] text-xs font-medium text-[#64748B]">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    This support ticket is closed (read-only). Any new customer inquiry will open a
                    fresh thread.
                  </span>
                </div>
              ) : (
                <>
                  {attachedFile && (
                    <div className="mb-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F1FF] text-[#0056D2] text-xs font-semibold">
                      <Paperclip className="w-3.5 h-3.5" />
                      {attachedFile}
                      <button
                        type="button"
                        onClick={() => setAttachedFile(null)}
                        className="hover:text-[#D32F2F] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={handleFilePick}
                    />

                    <div className="flex-1 flex items-center gap-2 rounded-full border border-[#DAE1ED] bg-[#F8FAFC] focus-within:bg-white focus-within:border-[#0056D2] px-4 py-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        title="Attach file"
                        className="text-[#64748B] hover:text-[#0056D2] cursor-pointer"
                      >
                        <Paperclip className="w-4 h-4" />
                      </button>
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={`Write a reply to ${activeConv.participant_name}...`}
                        className="flex-1 bg-transparent text-sm focus:outline-none placeholder-[#94A3B8]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-bold shadow-sm cursor-pointer"
                    >
                      Send
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </form>
          </section>
        ) : (
          <div className="lg:col-span-8 flex items-center justify-center text-sm text-[#64748B]">
            Select a conversation to view messages.
          </div>
        )}
      </div>
    </div>
  );
};
