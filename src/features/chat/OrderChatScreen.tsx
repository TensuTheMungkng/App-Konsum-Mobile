import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Truck,
  Headphones,
  MessageSquare,
  Check,
  CheckCheck,
  Send,
  Loader2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatTimeOnly } from '../../lib/formatters';
import { ChatService } from '../../services/chatService';
import { useToast } from '../../components/ToastProvider';
import type { ChatMessage, ChatTarget } from '../../types/kube';

interface OrderChatScreenProps {
  target: ChatTarget;
  onBack: () => void;
}

export function OrderChatScreen({ target, onBack }: OrderChatScreenProps) {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentUserId, setCurrentUserId] = useState('');
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef(0);

  const isCourierRoom = target.roomType === 'order_chat';

  const quickChips = isCourierRoom
    ? [
        'Posisi sudah sampai mana Pak?',
        'Taruh di freezer belakang ya Pak',
        'Titik lokasi sudah sesuai maps',
        'Ditunggu di depan kafe ya Pak',
      ]
    : target.orderId == null
      ? [
          'Halo Admin, saya mitra baru ingin bertanya',
          'Bagaimana cara pemesanan es kristal?',
          'Apakah area outlet saya terjangkau pengiriman?',
          'Terima kasih Admin Kube!',
        ]
      : [
          'Mohon info status pesanan saya',
          'Bukti pembayaran sudah saya unggah',
          'Apakah pesanan sudah dijadwalkan?',
          'Terima kasih Admin Kube!',
        ];

  const scrollToBottom = useCallback(() => {
    window.setTimeout(() => {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  const loadMessages = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoading(true);
      try {
        const list = await ChatService.fetchOrderMessages({
          orderId: target.orderId ?? null,
          roomType: target.roomType,
        });
        setMessages(list);
        setErrorText(null);

        if (list.length > prevCountRef.current) {
          prevCountRef.current = list.length;
          scrollToBottom();
        }

        void ChatService.markIncomingAsRead({
          orderId: target.orderId ?? null,
          roomType: target.roomType,
        });
      } catch (e) {
        if (!silent) {
          setErrorText(e instanceof Error ? e.message : String(e));
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [scrollToBottom, target.orderId, target.roomType],
  );

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id ?? '');
    });

    void loadMessages(false);

    const channelName = `chat_${target.roomType}_${target.orderId ?? 'general'}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_messages',
        },
        () => {
          void loadMessages(true);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadMessages, target.orderId, target.roomType]);

  const handleSend = async (presetText?: string) => {
    const text = (presetText ?? inputText).trim();
    if (!text || isSending) return;
    if (!presetText) setInputText('');

    setIsSending(true);
    try {
      await ChatService.sendMessage({
        orderId: target.orderId ?? null,
        roomType: target.roomType,
        message: text,
        assignedCourierUserId: target.courierUserId,
      });
      await loadMessages(true);
      scrollToBottom();
    } catch (e) {
      showToast(
        `Gagal mengirim pesan: ${e instanceof Error ? e.message : String(e)}`,
        'error',
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const subtitleText = target.orderCode.trim()
    ? `${target.orderCode} • ${target.recipientSubtitle}`
    : target.recipientSubtitle;

  return (
    <div className="h-screen bg-[#F1F5F9] flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-[#D9D9D9]/80 px-3 h-14 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="p-2 text-black hover:bg-slate-100 rounded-full transition-colors"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>

        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 ${
            isCourierRoom ? 'bg-[#0EA5E9]' : 'bg-[#0F766E]'
          }`}
        >
          {isCourierRoom ? (
            <Truck className="w-[18px] h-[18px]" />
          ) : (
            <Headphones className="w-[18px] h-[18px]" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="font-inter text-sm font-bold text-black truncate">
            {target.recipientName}
          </h1>
          <p className="text-[11px] text-black/50 truncate">{subtitleText}</p>
        </div>
      </header>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-[#0EA5E9] animate-spin" />
          </div>
        ) : errorText ? (
          <div className="p-6 text-center text-xs text-red-600">
            Gagal memuat obrolan:
            <br />
            {errorText}
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex items-center justify-center p-6">
            <div className="text-center max-w-xs">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#E0F2FE] flex items-center justify-center text-[#0EA5E9]">
                <MessageSquare className="w-8 h-8" />
              </div>
              <h2 className="mt-3 font-inter text-[15px] font-bold text-black">
                Mulai Percakapan
              </h2>
              <p className="mt-1 text-xs text-black/50 leading-relaxed">
                {isCourierRoom
                  ? 'Tanyakan posisi armada atau beri arahan lokasi pengiriman ke kurir.'
                  : 'Hubungi Admin Kube untuk bantuan pemesanan, stok, pembayaran, atau kendala lainnya.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 max-w-3xl mx-auto">
            {messages.map((msg) => {
              const isMe = String(msg.sender_id ?? '') === currentUserId;
              const senderName =
                msg.sender_name || (isMe ? 'Saya' : target.recipientName);
              const time = formatTimeOnly(msg.created_at);
              const isRead = msg.is_read === true;

              return (
                <div
                  key={String(msg.id)}
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[78%] px-3.5 py-2.5 rounded-[14px] ${
                      isMe
                        ? 'bg-[#0EA5E9] text-white rounded-br-[4px]'
                        : 'bg-white text-black border border-[#D9D9D9] rounded-bl-[4px]'
                    }`}
                  >
                    {!isMe && (
                      <div className="text-[10px] font-bold text-[#0EA5E9] mb-0.5">
                        {senderName}
                      </div>
                    )}
                    <p className="text-[13px] leading-snug whitespace-pre-wrap break-words">
                      {msg.message}
                    </p>
                    <div
                      className={`mt-1 flex items-center gap-1 ${
                        isMe ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <span
                        className={`text-[9px] ${
                          isMe ? 'text-white/80' : 'text-black/50'
                        }`}
                      >
                        {time}
                      </span>
                      {isMe &&
                        (isRead ? (
                          <CheckCheck className="w-3 h-3 text-[#BAE6FD]" />
                        ) : (
                          <Check className="w-3 h-3 text-white/75" />
                        ))}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={listEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Input / Closed Notice */}
      {target.isOrderClosed ? (
        <div className="bg-white border-t border-[#D9D9D9] p-3.5 text-center text-[11px] text-black/50 shrink-0">
          Pesanan telah selesai/dibatalkan. Riwayat obrolan hanya dapat dilihat.
        </div>
      ) : (
        <div className="bg-white border-t border-[#D9D9D9] shrink-0">
          <div className="max-w-3xl mx-auto">
            {/* Quick Chips */}
            <div className="flex gap-2 overflow-x-auto px-3.5 py-2">
              {quickChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isSending}
                  onClick={() => void handleSend(chip)}
                  className="px-3 py-1.5 rounded-full bg-[#E0F2FE] border border-[#0EA5E9]/30 text-[11px] font-semibold text-[#0EA5E9] whitespace-nowrap hover:bg-[#BAE6FD]/60 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Row */}
            <div className="px-3.5 pb-2.5 pt-0.5 flex items-end gap-2">
              <textarea
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={scrollToBottom}
                placeholder={
                  isCourierRoom
                    ? 'Tulis pesan untuk kurir...'
                    : 'Tulis pesan untuk admin...'
                }
                className="flex-1 bg-[#F8FAFC] border border-[#D9D9D9] rounded-[22px] px-3.5 py-2.5 text-[13px] resize-none max-h-24 focus:outline-none focus:border-[#0EA5E9]"
              />
              <button
                type="button"
                disabled={isSending || !inputText.trim()}
                onClick={() => void handleSend()}
                aria-label="Kirim pesan"
                className="w-11 h-11 rounded-full bg-[#0EA5E9] hover:bg-[#0284C7] text-white flex items-center justify-center shrink-0 disabled:opacity-60 transition-colors"
              >
                {isSending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
