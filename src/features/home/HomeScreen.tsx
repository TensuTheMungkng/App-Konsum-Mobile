import { useCallback, useEffect, useState } from 'react';
import { Bell, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { getGreeting, getInitials } from '../../lib/formatters';
import { HomeService } from '../../services/homeService';
import { NotificationService } from '../../services/notificationService';
import { ProfileService } from '../../services/profileService';
import type {
  ChatTarget,
  HomeActiveOrder,
  HomeLastOrder,
  OrderPrefill,
} from '../../types/kube';
import { QuickReorderCard } from './QuickReorderCard';
import { ExpenseCard } from './ExpenseCard';
import { TrackingCard } from './TrackingCard';
import { SupportCard } from './SupportCard';
import { OperationalTipsCard } from './OperationalTipsCard';

interface HomeScreenProps {
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onOpenOrder: (prefill?: OrderPrefill) => void;
  onOpenHistory: () => void;
  onOpenTrack: (orderId?: string | number) => void;
  onOpenChat: (target: ChatTarget) => void;
}

export function HomeScreen({
  onOpenNotifications,
  onOpenProfile,
  onOpenOrder,
  onOpenHistory,
  onOpenTrack,
  onOpenChat,
}: HomeScreenProps) {
  const [userName, setUserName] = useState('Mitra Kube');
  const [initials, setInitials] = useState('MK');
  const [lastOrder, setLastOrder] = useState<HomeLastOrder | null>(null);
  const [activeOrder, setActiveOrder] = useState<HomeActiveOrder | null>(null);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [monthlyQty, setMonthlyQty] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadUserHeader = useCallback(async () => {
    try {
      const data = await ProfileService.getMitraProfile();
      const name = String(data.user.name ?? 'Mitra Kube').trim();
      const resolved = name.length > 0 ? name : 'Mitra Kube';
      setUserName(resolved);
      setInitials(getInitials(resolved));
    } catch {
      // ignore
    }
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      const summary = await HomeService.getHomeSummary();
      setLastOrder(summary.lastOrder);
      setActiveOrder(summary.activeOrder);
      setMonthlyTotal(summary.monthlyTotal);
      setMonthlyQty(summary.monthlyQty);
    } catch {
      // ignore
    }
  }, []);

  const loadUnread = useCallback(async () => {
    try {
      const count = await NotificationService.getUnreadCount();
      setUnreadCount(count);
    } catch {
      // ignore
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([loadUserHeader(), loadSummary(), loadUnread()]);
    setIsRefreshing(false);
  }, [loadUserHeader, loadSummary, loadUnread]);

  useEffect(() => {
    void loadDashboardData();

    let channel: ReturnType<typeof supabase.channel> | null = null;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      const userId = data.user?.id;
      if (!userId) return;

      channel = supabase
        .channel(`home_notifications_${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `consumer_id=eq.${userId}`,
          },
          () => {
            void loadUnread();
          },
        )
        .subscribe();
    })();

    return () => {
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [loadDashboardData, loadUnread]);

  const handleQuickReorder = () => {
    if (!lastOrder) {
      onOpenOrder();
      return;
    }

    const prefillQuantities: Record<string, number> = {};
    for (const item of lastOrder.order_items ?? []) {
      const pid = String(item.product_id ?? '');
      const qty = Number(item.quantity ?? 0);
      if (pid && qty > 0) {
        prefillQuantities[pid] = (prefillQuantities[pid] ?? 0) + qty;
      }
    }

    onOpenOrder({
      initialQuantities: prefillQuantities,
      initialAddress: lastOrder.delivery_address ?? undefined,
      initialNotes: lastOrder.notes ?? undefined,
    });
  };

  const handleOpenAdminChat = () => {
    const targetOrder = activeOrder ?? lastOrder;
    const rawId = targetOrder?.id != null ? Number(targetOrder.id) : null;
    const orderId = rawId && !Number.isNaN(rawId) ? rawId : null;
    const orderCode =
      orderId != null
        ? String(targetOrder?.order_code ?? `#${orderId}`)
        : '';

    onOpenChat({
      orderId,
      orderCode,
      roomType: 'consumer_admin',
      recipientName: 'Admin Kube',
      recipientSubtitle: 'Layanan Pelanggan & Bantuan Mitra',
      isOrderClosed: false,
    });
  };

  return (
    <div className="px-5 pt-5 pb-24 md:pb-10">
      {/* Header Logo, Notifikasi & Profile */}
      <header className="flex items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <img
              src="/assets/images/logo-icon.png"
              alt="Logo Kube"
              className="h-7 w-7 object-contain"
            />
            <span className="font-inter text-[22px] font-black text-black tracking-tight">
              Kube
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-black/50 truncate">
            {getGreeting()}, {userName} 👋
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void loadDashboardData()}
            disabled={isRefreshing}
            title="Muat ulang"
            aria-label="Muat ulang dashboard"
            className="w-[38px] h-[38px] rounded-full bg-white border border-[#D9D9D9] flex items-center justify-center text-black/50 hover:text-[#0EA5E9] hover:border-[#0EA5E9]/40 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#0EA5E9]' : ''}`} />
          </button>

          {/* Notification Bell + Real-Time Unread Badge */}
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifikasi"
            className="relative w-[42px] h-[42px] rounded-full bg-white border border-[#0EA5E9]/30 flex items-center justify-center text-[#0EA5E9] hover:bg-[#E0F2FE]/40 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 border-[1.5px] border-white text-white text-[9px] font-bold flex items-center justify-center leading-none">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Profile Avatar */}
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Profil Pengguna"
            className="w-[42px] h-[42px] rounded-full bg-[#E0F2FE] border border-[#0EA5E9]/30 flex items-center justify-center font-bold text-sm text-[#0EA5E9] hover:bg-[#BAE6FD]/60 transition-colors"
          >
            {initials}
          </button>
        </div>
      </header>

      <div className="mt-5 space-y-4">
        {/* 1. Kartu Order Cepat */}
        <QuickReorderCard
          lastOrder={lastOrder}
          onActionTap={handleQuickReorder}
        />

        {/* 2. Kartu Pengeluaran Bulan Ini */}
        <ExpenseCard
          totalAmount={monthlyTotal}
          totalQty={monthlyQty}
          onDetailTap={onOpenHistory}
        />

        {/* 3. Kartu Ringkasan Pengiriman */}
        <TrackingCard
          activeOrder={activeOrder}
          onTrackTap={() => onOpenTrack(activeOrder?.id)}
        />

        {/* 4. Kartu Bantuan & Komplain */}
        <SupportCard onChatTap={handleOpenAdminChat} />

        {/* 5. Kartu Tips Operasional */}
        <OperationalTipsCard />
      </div>
    </div>
  );
}
