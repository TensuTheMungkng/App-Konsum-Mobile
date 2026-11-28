import { supabase } from '../lib/supabase';
import type { AppNotification, ChatTarget } from '../types/kube';

export const NotificationService = {
  async getUnreadCount(): Promise<number> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return 0;

    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('consumer_id', user.id)
      .neq('is_read', true);

    return count ?? 0;
  },

  async getNotifications(): Promise<AppNotification[]> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return [];

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('consumer_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return (data ?? []) as AppNotification[];
  },

  async markAsRead(notificationId: string | number): Promise<void> {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
  },

  async markAllAsRead(): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return;

    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('consumer_id', user.id)
      .eq('is_read', false);
  },

  async resolveOrderFromNotification(notif: AppNotification): Promise<{
    id: number;
    order_code?: string;
    order_status?: string;
  } | null> {
    const refIdStr = String(notif.reference_id ?? '').trim();

    if (refIdStr.length > 0) {
      if (/^\d+$/.test(refIdStr)) {
        const { data: byId } = await supabase
          .from('orders')
          .select('id, order_code, order_status')
          .eq('id', Number.parseInt(refIdStr, 10))
          .maybeSingle();
        if (byId) return byId;
      }

      const { data: byCode } = await supabase
        .from('orders')
        .select('id, order_code, order_status')
        .eq('order_code', refIdStr)
        .maybeSingle();
      if (byCode) return byCode;
    }

    const combinedText = `${notif.title ?? ''} ${notif.message ?? ''}`;
    const match = /KUBE-[A-Za-z0-9-]+/.exec(combinedText);
    if (match) {
      const { data: byExtracted } = await supabase
        .from('orders')
        .select('id, order_code, order_status')
        .eq('order_code', match[0])
        .maybeSingle();
      if (byExtracted) return byExtracted;
    }

    return null;
  },

  async resolveChatTargetForNotification(
    notif: AppNotification,
    orderRes: { id: number; order_code?: string; order_status?: string },
  ): Promise<ChatTarget> {
    const category = String(notif.category ?? '').trim();
    const orderId = Number(orderRes.id);
    const orderCode = String(orderRes.order_code ?? `#${orderId}`);
    const status = String(orderRes.order_status ?? '').toLowerCase();
    const isOrderClosed = status === 'completed' || status === 'cancelled';
    const isCourierChat = category !== 'chat_admin';

    let courierUserId: string | null = null;
    let courierName = 'Kurir Kube';
    let courierSubtitle = 'Armada Kube';

    if (isCourierChat) {
      const { data: deliv } = await supabase
        .from('deliveries')
        .select('courier_id')
        .eq('order_id', orderId)
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();

      const rawCourierId = deliv?.courier_id;
      if (rawCourierId != null) {
        const cidStr = String(rawCourierId).trim();
        let prof: Record<string, unknown> | null = null;

        if (/^\d+$/.test(cidStr)) {
          const { data } = await supabase
            .from('courier_profiles')
            .select('user_id, vehicle_type, license_plate')
            .eq('id', Number.parseInt(cidStr, 10))
            .maybeSingle();
          prof = data;
          courierUserId = prof?.user_id ? String(prof.user_id) : null;
        } else {
          courierUserId = cidStr;
          const { data } = await supabase
            .from('courier_profiles')
            .select('user_id, vehicle_type, license_plate')
            .eq('user_id', courierUserId)
            .maybeSingle();
          prof = data;
        }

        const vehicle = String(prof?.vehicle_type ?? 'Armada Kube').trim();
        const plate = String(prof?.license_plate ?? '').trim();
        courierSubtitle = plate.length > 0 ? `${vehicle} - ${plate}` : vehicle;
      }

      if (!courierUserId) {
        const { data: lastMsg } = await supabase
          .from('chat_messages')
          .select('courier_user_id, sender_name, sender_role')
          .eq('order_id', orderId)
          .eq('room_type', 'order_chat')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (lastMsg) {
          if (lastMsg.courier_user_id) {
            courierUserId = String(lastMsg.courier_user_id);
          }
          const msgSenderName = String(lastMsg.sender_name ?? '').trim();
          if (msgSenderName && lastMsg.sender_role === 'courier') {
            courierName = msgSenderName;
          }
        }
      }

      if (courierUserId) {
        const { data: u } = await supabase
          .from('users')
          .select('name')
          .eq('id', courierUserId)
          .maybeSingle();
        if (u?.name && String(u.name).trim().length > 0) {
          courierName = String(u.name).trim();
        }
      }
    }

    return {
      orderId,
      orderCode,
      roomType: isCourierChat ? 'order_chat' : 'consumer_admin',
      recipientName: isCourierChat ? courierName : 'Admin Kube',
      recipientSubtitle: isCourierChat
        ? courierSubtitle
        : 'Layanan Pelanggan & Konfirmasi',
      courierUserId,
      isOrderClosed,
    };
  },
};
