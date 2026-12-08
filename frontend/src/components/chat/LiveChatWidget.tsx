import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ImagePlus,
  Lock,
  Maximize2,
  MessageSquare,
  Minus,
  Plus,
  ReceiptText,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { parseOrderTag } from '../../utils/chatMessageTag';

export const LiveChatWidget: React.FC = () => {
  const {
    currentUser,
    userOrders,
    chatOpen,
    activeConversation,
    selectedChatOrderCode,
    setChatOrderCode,
    startNewConversation,
    openChat,
    closeChat,
    sendChatMessage,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();

  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (chatOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatOpen, activeConversation?.conversation_id, activeConversation?.messages.length]);

  // Hide floating widget on full-page Support Messages screen or when signed out
  if (!currentUser || location.pathname.startsWith('/messages')) return null;

  const isClosed = activeConversation?.status === 'Closed';
  const isNewDraft = activeConversation?.conversation_id === 0;
  const canPickOrder = !isClosed && (isNewDraft || activeConversation?.messages.length === 0);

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

  const handleExpandFullPage = () => {
    closeChat();
    navigate('/messages');
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const statusDotClass =
    activeConversation?.status === 'Closed'
      ? 'bg-[#94A3B8]'
      : activeConversation?.status === 'Escalated'
      ? 'bg-[#F59E0B]'
      : 'bg-[#22C55E]';

  const currentOrderValue =
    (!canPickOrder
      ? activeConversation?.context_order_code
      : selectedChatOrderCode ?? activeConversation?.context_order_code) || '';

  return (
    <>
      {/* Streamlined Floating Quick-Chat Drawer */}
      {chatOpen && activeConversation && (
        <div className="fixed bottom-22 right-4 sm:right-6 z-50 w-[355px] sm:w-[385px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#DAE1ED] shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[#002761] text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusDotClass}`} />
              <div className="min-w-0">
                <p className="font-semibold text-sm leading-tight truncate">Course Live Support</p>
                <p className="text-[10px] text-[#BFDBFE] leading-tight">
                  {isNewDraft
                    ? 'New Support Chat'
                    : `Ticket #${activeConversation.conversation_id} • ${activeConversation.status}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleExpandFullPage}
                title="Open full-page Support Messages"
                className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
                aria-label="Open full-page Support Messages"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={closeChat}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
                aria-label="Minimize chat"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={closeChat}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Single Clean Order Context Bar */}
          <div className="bg-[#E3EEFF] px-3.5 py-2 text-xs font-semibold text-[#0056D2] flex items-center justify-between gap-2 border-b border-[#C8DDFF]">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <ReceiptText className="w-3.5 h-3.5 shrink-0" />
              {!canPickOrder ? (
                <span className="truncate text-[#002761]">
                  {currentOrderValue ? `Order #${currentOrderValue}` : 'General Support'}
                </span>
              ) : (
                <select
                  aria-label="Select order to discuss"
                  value={currentOrderValue}
                  onChange={(e) => setChatOrderCode(e.target.value || null)}
                  className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-[#002761] focus:outline-none truncate cursor-pointer"
                >
                  <option value="">General Support</option>
                  {userOrders.map((ord) => (
                    <option key={ord.order_code} value={ord.order_code}>
                      #{ord.order_code} ({ord.order_status})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="button"
              onClick={handleExpandFullPage}
              className="text-[11px] font-bold text-[#0056D2] hover:underline shrink-0 cursor-pointer"
            >
              All Tickets
            </button>
          </div>

          {/* Messages */}
          <div className="p-4 space-y-3 h-76 overflow-y-auto bg-[#F8FAFC]">
            {activeConversation.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 text-xs text-[#64748B]">
                <MessageSquare className="w-7 h-7 text-[#94A3B8] mb-2" />
                <p className="font-semibold text-[#002761]">
                  {currentOrderValue
                    ? `Ask us about Order #${currentOrderValue}`
                    : 'How can we help you today?'}
                </p>
                <p className="mt-1 leading-relaxed">
                  Type a message below or open{' '}
                  <button
                    type="button"
                    onClick={handleExpandFullPage}
                    className="text-[#0056D2] font-semibold hover:underline cursor-pointer"
                  >
                    Support Messages
                  </button>{' '}
                  for full ticket history.
                </p>
              </div>
            ) : (
              activeConversation.messages.map((msg) => {
                const isCustomer = msg.sender_role === 'Customer';
                const parsed = parseOrderTag(msg.content || '');
                return (
                  <div
                    key={msg.message_id}
                    className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                        isCustomer
                          ? 'bg-[#0056D2] text-white rounded-br-sm'
                          : 'bg-white text-[#1F1F1F] border border-[#DAE1ED] rounded-bl-sm'
                      }`}
                    >
                      {parsed.orderCode && (
                        <Link
                          to={`/orders/${parsed.orderCode}`}
                          onClick={closeChat}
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
                          className="rounded-lg mb-2 max-h-36 object-cover border border-white/20"
                        />
                      )}
                      {parsed.body && <p>{parsed.body}</p>}
                    </div>
                    <span className="text-[11px] text-[#757575] mt-1 px-1">
                      {isCustomer ? 'You' : msg.sender_name} • {formatTime(msg.sent_at)}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Attached image preview */}
          {!isClosed && attachedImage && (
            <div className="px-3 pt-2 bg-white border-t border-[#DAE1ED] flex items-center gap-2">
              <img
                src={attachedImage}
                alt="Preview"
                className="w-12 h-12 rounded object-cover border border-[#DAE1ED]"
              />
              <span className="text-xs text-[#48546E] flex-1 truncate">Receipt image attached</span>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                className="text-xs text-[#D32F2F] font-semibold cursor-pointer"
              >
                Remove
              </button>
            </div>
          )}

          {/* Bottom Area: Kiểu A Read-Only Footer for Closed Tickets vs Active Composer */}
          {isClosed ? (
            <div className="p-3.5 bg-[#F8FAFC] border-t border-[#DAE1ED] space-y-2.5 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#48546E]">
                <Lock className="w-3.5 h-3.5 text-[#64748B]" />
                This ticket was closed by Sales (read-only).
              </div>
              <button
                type="button"
                onClick={() => startNewConversation(currentOrderValue || null)}
                className="w-full py-2 px-4 rounded-xl bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Start New Support Chat
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSend}
              className="p-3 bg-white border-t border-[#DAE1ED] flex items-center gap-2"
            >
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
                title="Attach transaction screenshot"
                className="p-2 rounded-full text-[#48546E] hover:bg-[#F3F8FF] hover:text-[#0056D2] cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  currentOrderValue ? `Ask about #${currentOrderValue}...` : 'Type your message...'
                }
                className="flex-1 px-3.5 py-2 rounded-full border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
              />
              <button
                type="submit"
                className="w-9 h-9 rounded-full bg-[#0056D2] hover:bg-[#0048B0] text-white flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      )}

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() => (chatOpen ? closeChat() : openChat())}
        aria-label="Open Course Live Support"
        className="fixed bottom-5 right-5 z-40 w-13 h-13 rounded-full bg-[#0056D2] hover:bg-[#0048B0] text-white shadow-lg hover:shadow-xl flex items-center justify-center cursor-pointer"
      >
        {chatOpen ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>
    </>
  );
};
