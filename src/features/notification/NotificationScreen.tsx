import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BellOff,
  Banknote,
  Truck,
  Headphones,
  MessageSquare,
  Snowflake,
  Loader2,
} from 'lucide-react';
import { formatTimeAgo } from '../../lib/formatters';
import { NotificationService } from '../../services/notificationService';
import type { AppNotification, ChatTarget } from '../../types/kube';

interface NotificationScreenProps {
  onBack: () => void;
  onOpenChat: (target: ChatTarget) => void;
  onOpenTrack: (orderId?: string | number) => void;
}

function getCategoryMeta(category: string) {
  switch (category) {
    case 'payment':
      return {
        Icon: Banknote,
        bg: 'bg-[#10B981]/10',
        fg: 'text-[#10B981]',
      };
    case 'delivery':
      return {
        Icon: Truck,
        bg: 'bg-[#0EA5E9]/10',
        fg: 'text-[#0EA5E9]',
      };
    case 'chat_admin':
      return {
        Icon: Headphones,
        bg: 'bg-[#6366F1]/10',
        fg: 'text-[#6366F1]',
      };
    case 'chat_courier':
    case 'chat':
      return {
        Icon: MessageSquare,
        bg: 'bg-[#6366F1]/10',
        fg: 'text-[#6366F1]',
      };
    default:
      return {
        Icon: Snowflake,
        bg: 'bg-[#0EA5E9]/10',
        fg: 'text-[#0EA5E9]',
      };
  }
}

export function NotificationScreen({
  onBack,
  onOpenChat,
  onOpenTrack,
}: NotificationScreenProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await NotificationService.getNotifications();
      setNotifications(list);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    await NotificationService.markAllAsRead();
    await loadNotifications();
  };

  const handleTapNotification = async (notif: AppNotification) => {
    const category = String(notif.category ?? '').trim();

    if (notif.is_read !== true && notif.id != null) {
      void NotificationService.markAsRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)),
      );
    }

    const orderRes = await NotificationService.resolveOrderFromNotification(notif);
    const isChatCategory =
      category === 'chat_courier' ||
      category === 'chat_admin' ||
      category === 'chat';

    if (isChatCategory && orderRes) {
      try {
        const target = await NotificationService.resolveChatTargetForNotification(
          notif,
          orderRes,
        );
        onOpenChat(target);
        return;
      } catch {
        // fallback to track
      }
    }

    onOpenTrack(orderRes?.id ?? notif.reference_id ?? undefined);
  };

  const hasUnread = notifications.some((n) => n.is_read !== true);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="sticky top-0 z-20 bg-white border-b border-[#D9D9D9]/70 px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 text-black hover:bg-slate-100 rounded-full transition-colors"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>

        <h1 className="font-inter text-lg font-bold text-black">Notifikasi</h1>

        <div className="w-20 flex justify-end">
          {hasUnread && (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              className="text-xs font-bold text-[#0EA5E9] hover:underline whitespace-nowrap"
            >
              Baca Semua
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 w-full max-w-3xl mx-auto p-4 pb-10">
        {isLoading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="w-7 h-7 text-[#0EA5E9] animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-24 text-center">
            <BellOff className="w-14 h-14 text-[#D9D9D9] mx-auto" />
            <h2 className="mt-3 text-sm font-bold text-black/70">
              Belum ada notifikasi
            </h2>
            <p className="mt-1 text-xs text-black/50">
              Info status pesanan &amp; pesan baru akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((notif) => {
              const isRead = notif.is_read === true;
              const category = String(notif.category ?? 'order');
              const meta = getCategoryMeta(category);
              const IconComp = meta.Icon;

              return (
                <button
                  key={String(notif.id)}
                  type="button"
                  onClick={() => void handleTapNotification(notif)}
                  className={`w-full text-left p-3.5 rounded-[14px] border flex items-start gap-3 transition-colors ${
                    isRead
                      ? 'bg-white border-[#D9D9D9] hover:border-[#0EA5E9]/40'
                      : 'bg-[#E0F2FE]/45 border-[#0EA5E9]/40 hover:border-[#0EA5E9]'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl shrink-0 ${meta.bg} ${meta.fg}`}>
                    <IconComp className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[13px] text-black flex-1 ${
                          isRead ? 'font-semibold' : 'font-bold'
                        }`}
                      >
                        {notif.title || 'Notifikasi'}
                      </span>
                      {!isRead && (
                        <span className="w-2 h-2 rounded-full bg-red-600 shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-black/70 leading-snug">
                      {notif.message || ''}
                    </p>
                    <p className="mt-1.5 text-[10px] text-black/50">
                      {formatTimeAgo(notif.created_at)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
