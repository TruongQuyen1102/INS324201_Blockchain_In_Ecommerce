import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ImagePlus,
  Lock,
  Plus,
  ReceiptText,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useTech } from '../../context/TechContext';
import { parseOrderTag } from '../../utils/chatMessageTag';

export const TechChatPage: React.FC = () => {
  const {
    conversations,
    markConversationRead,
    startInternalChat,
    sendTechMessage,
    deleteConversation,
  } = useTech();

  const [selectedId, setSelectedId] = useState<number>(
    conversations[0]?.conversation_id ?? 0
  );
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'All' | 'Escalated' | 'Internal'>('All');
  const [draft, setDraft] = useState('');
  const [attachedImg, setAttachedImg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      const matchTab = tab === 'All' || c.conversation_type === tab;
      const matchQ =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        (c.linked_order_code && c.linked_order_code.toLowerCase().includes(q));
      return matchTab && matchQ;
    });
  }, [conversations, search, tab]);

  const activeConv =
    filtered.find((c) => c.conversation_id === selectedId) ?? filtered[0] ?? null;

  useEffect(() => {
    if (activeConv?.unread) {
      markConversationRead(activeConv.conversation_id);
    }
  }, [activeConv?.conversation_id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length]);

  const handleNewInternal = async () => {
    const id = await startInternalChat();
    if (id) {
      setTab('All');
      setSelectedId(id);
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachedImg(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || activeConv.status === 'Closed' || (!draft.trim() && !attachedImg)) return;
    await sendTechMessage(activeConv.conversation_id, draft, attachedImg);
    setDraft('');
    setAttachedImg(null);
  };

  const getInitials = (name: string) => {
    const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#002761] leading-tight">
            Chat &amp; Messages
          </h1>
          <p className="text-sm text-[#48546E] mt-1">
            Resolve escalated on-chain exceptions with Customers and coordinate internally with
            Sales.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleNewInternal()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Internal Chat
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden grid lg:grid-cols-12 min-h-[580px] lg:h-[calc(100vh-215px)]">
        {/* Left List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#DAE1ED] flex flex-col min-h-0">
          <div className="p-4 border-b border-[#EEF2F7] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, order, or thread..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <div className="flex items-center gap-2">
              {(['All', 'Escalated', 'Internal'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTab(item)}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    tab === item
                      ? 'bg-[#0056D2] text-white'
                      : 'bg-[#F3F6FB] text-[#48546E] hover:text-[#002761]'
                  }`}
                >
                  {item === 'All' ? `All (${conversations.length})` : item}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2F7]">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">No threads found.</div>
            ) : (
              filtered.map((conv) => {
                const selected = activeConv?.conversation_id === conv.conversation_id;
                const lastMsg = conv.messages[conv.messages.length - 1];
                const lastText = lastMsg
                  ? parseOrderTag(lastMsg.content).body || lastMsg.content
                  : 'No messages yet';

                return (
                  <button
                    key={conv.conversation_id}
                    type="button"
                    onClick={() => {
                      setSelectedId(conv.conversation_id);
                      markConversationRead(conv.conversation_id);
                    }}
                    className={`w-full text-left p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#E8F1FF]/70 border-l-[3px] border-[#0056D2]'
                        : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#3730A3] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {getInitials(conv.title)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#002761] truncate">{conv.title}</p>
                        <span className="text-[11px] text-[#64748B] shrink-0">
                          {conv.updated_label}
                        </span>
                      </div>
                      <p className="text-xs text-[#48546E] line-clamp-2 mt-1">{lastText}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            conv.conversation_type === 'Internal'
                              ? 'bg-[#002761] text-white'
                              : conv.status === 'Closed'
                              ? 'bg-[#F1F5F9] text-[#64748B]'
                              : 'bg-[#FFF4E5] text-[#C86A00]'
                          }`}
                        >
                          {conv.conversation_type === 'Internal' ? 'Internal' : conv.status}
                        </span>
                        {conv.unread && <span className="w-2 h-2 rounded-full bg-[#0056D2]" />}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Thread */}
        {activeConv ? (
          <section className="lg:col-span-8 flex flex-col min-h-0">
            <div className="px-6 py-4 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#002761]">{activeConv.title}</h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      activeConv.status === 'Closed'
                        ? 'bg-[#F1F5F9] text-[#64748B]'
                        : activeConv.status === 'Escalated'
                        ? 'bg-[#FFF4E5] text-[#C86A00]'
                        : 'bg-[#E6F6EF] text-[#1B8057]'
                    }`}
                  >
                    {activeConv.status}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">{activeConv.subtitle}</p>
              </div>

              <div className="flex items-center gap-2">
                {activeConv.linked_order_code && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E3EEFF] text-[#0056D2] text-xs font-bold">
                    <ReceiptText className="w-3.5 h-3.5" />
                    {activeConv.linked_order_code}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void deleteConversation(activeConv.conversation_id)}
                  title="Archive conversation"
                  className="p-2 rounded-lg border border-[#DAE1ED] text-[#64748B] hover:border-[#D32F2F] hover:text-[#D32F2F] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FAFBFD]">
              {activeConv.messages.length === 0 ? (
                <div className="text-center py-12 text-xs text-[#64748B]">
                  No messages yet. Start coordinating below.
                </div>
              ) : (
                activeConv.messages.map((msg) => {
                  const isTech = msg.sender_role === 'Technician';
                  const isSales = msg.sender_role === 'Sales';
                  const parsed = parseOrderTag(msg.content);
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isTech ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[11px] font-medium text-[#64748B] mb-1">
                        {msg.sender_name} • {msg.sent_at}
                      </span>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                          isTech
                            ? 'bg-[#002761] text-white rounded-tr-sm'
                            : isSales
                            ? 'bg-[#E8F1FF] border border-[#C6DCFF] text-[#002761] rounded-tl-sm'
                            : 'bg-white border border-[#DAE1ED] text-[#1F2937] rounded-tl-sm'
                        }`}
                      >
                        {parsed.orderCode && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold mb-1.5 ${
                              isTech
                                ? 'bg-white/20 text-white'
                                : 'bg-[#E3EEFF] text-[#0056D2]'
                            }`}
                          >
                            <ReceiptText className="w-3 h-3" />
                            Order #{parsed.orderCode}
                          </span>
                        )}
                        {msg.attachment && msg.attachment.startsWith('data:image') && (
                          <img
                            src={msg.attachment}
                            alt="Attachment"
                            className="rounded-lg mb-2 max-h-48 object-cover"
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

            {activeConv.status === 'Closed' ? (
              <div className="p-4 bg-[#F8FAFC] border-t border-[#DAE1ED] flex items-center justify-center gap-2 text-xs text-[#64748B]">
                <Lock className="w-3.5 h-3.5" />
                This ticket is closed (read-only).
              </div>
            ) : (
              <form onSubmit={handleSend} className="p-4 border-t border-[#EEF2F7] bg-white">
                {attachedImg && (
                  <div className="mb-2 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F3F8FF] border border-[#CFE0FF] text-xs font-semibold text-[#0056D2]">
                    Image attached
                    <button
                      type="button"
                      onClick={() => setAttachedImg(null)}
                      className="text-[#D32F2F] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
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
                    className="p-2.5 rounded-full border border-[#DAE1ED] text-[#64748B] hover:border-[#0056D2] hover:text-[#0056D2] cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Reply to ${activeConv.title}...`}
                    className="flex-1 px-4 py-2.5 rounded-full border border-[#DAE1ED] bg-[#F8FAFC] focus:bg-white text-sm focus:outline-none focus:border-[#0056D2]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-bold cursor-pointer"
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
            Select a conversation or start an internal chat with Sales.
          </div>
        )}
      </div>
    </div>
  );
};
