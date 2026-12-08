import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, MessageSquare, Minus, ReceiptText, Send, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const LiveChatWidget: React.FC = () => {
  const { currentUser, chatOpen, activeConversation, openChat, closeChat, sendChatMessage } =
    useApp();
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (chatOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatOpen, activeConversation?.messages.length]);

  if (!currentUser) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !attachedImage) return;
    sendChatMessage(input, attachedImage);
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
    <>
      {/* Chat Drawer */}
      {chatOpen && activeConversation && (
        <div className="fixed bottom-22 right-4 sm:right-6 z-50 w-[355px] sm:w-[385px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#DAE1ED] shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[#002761] text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              <span className="font-semibold text-sm">Course Live Support</span>
            </div>
            <div className="flex items-center gap-1">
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

          {/* Context Bar */}
          {activeConversation.context_label && (
            <div className="bg-[#E3EEFF] px-4 py-2 text-xs font-semibold text-[#0056D2] flex items-center gap-2 border-b border-[#C8DDFF]">
              <ReceiptText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{activeConversation.context_label}</span>
            </div>
          )}

          {/* Messages */}
          <div className="p-4 space-y-3 h-80 overflow-y-auto bg-[#F8FAFC]">
            {activeConversation.messages.map((msg) => {
              const isCustomer = msg.sender_role === 'Customer';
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
                    {msg.image_url && (
                      <img
                        src={msg.image_url}
                        alt="Attachment"
                        className="rounded-lg mb-2 max-h-36 object-cover border border-white/20"
                      />
                    )}
                    {msg.content && <p>{msg.content}</p>}
                  </div>
                  <span className="text-[11px] text-[#757575] mt-1 px-1">
                    {isCustomer ? 'You' : msg.sender_name} • {formatTime(msg.sent_at)}
                  </span>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Attached image preview */}
          {attachedImage && (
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

          {/* Input Bar */}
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
              placeholder="Type your message..."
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
