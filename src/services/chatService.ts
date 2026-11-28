import { supabase } from '../lib/supabase';
import type { ChatMessage } from '../types/kube';

export const ChatService = {
  async fetchOrderMessages(params: {
    orderId?: number | null;
    roomType: 'order_chat' | 'consumer_admin';
  }): Promise<ChatMessage[]> {
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id ?? '';

    if (params.orderId != null) {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('order_id', params.orderId)
        .eq('room_type', params.roomType)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return (data ?? []) as ChatMessage[];
    }

    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .is('order_id', null)
      .eq('room_type', params.roomType)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return ((data ?? []) as ChatMessage[]).filter(
      (r) =>
        String(r.sender_id ?? '') === userId ||
        String(r.courier_user_id ?? '') === userId,
    );
  },

  async getCurrentSenderName(userId: string, email?: string | null, metadataName?: string | null): Promise<string> {
    try {
      const { data } = await supabase
        .from('users')
        .select('name')
        .eq('id', userId)
        .maybeSingle();
      const name = String(data?.name ?? '').trim();
      if (name.length > 0) return name;
    } catch {
      // ignore
    }
    return metadataName || email?.split('@')[0] || 'Pelanggan Kube';
  },

  async resolveFallbackUserId(currentUserId: string): Promise<string> {
    try {
      const { data: adminRes } = await supabase
        .from('users')
        .select('id, roles!inner(name)')
        .ilike('roles.name', '%admin%')
        .limit(1)
        .maybeSingle();
      if (adminRes?.id) return String(adminRes.id);
    } catch {
      // ignore
    }

    try {
      const { data: anyUser } = await supabase
        .from('users')
        .select('id')
        .neq('id', currentUserId)
        .limit(1)
        .maybeSingle();
      if (anyUser?.id) return String(anyUser.id);
    } catch {
      // ignore
    }

    return currentUserId;
  },

  async sendMessage(params: {
    orderId?: number | null;
    roomType: 'order_chat' | 'consumer_admin';
    message: string;
    assignedCourierUserId?: string | null;
  }): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) throw new Error('Sesi pengguna tidak ditemukan.');

    const trimmed = params.message.trim();
    if (!trimmed) return;

    const senderName = await this.getCurrentSenderName(
      user.id,
      user.email,
      user.user_metadata?.name as string | undefined,
    );

    const courierUuid =
      params.assignedCourierUserId && params.assignedCourierUserId.trim().length > 0
        ? params.assignedCourierUserId.trim()
        : await this.resolveFallbackUserId(user.id);

    const payload: Record<string, unknown> = {
      room_type: params.roomType,
      courier_user_id: courierUuid,
      sender_id: user.id,
      sender_role: 'consumer',
      sender_name: senderName,
      message: trimmed,
      is_read: false,
    };

    if (params.orderId != null) {
      payload.order_id = params.orderId;
    }

    const { error } = await supabase.from('chat_messages').insert(payload);
    if (error) throw error;
  },

  async markIncomingAsRead(params: {
    orderId?: number | null;
    roomType: 'order_chat' | 'consumer_admin';
  }): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return;

    try {
      if (params.orderId != null) {
        await supabase
          .from('chat_messages')
          .update({ is_read: true })
          .eq('order_id', params.orderId)
          .eq('room_type', params.roomType)
          .neq('sender_id', user.id)
          .eq('is_read', false);
      } else {
        await supabase
          .from('chat_messages')
          .update({ is_read: true })
          .is('order_id', null)
          .eq('room_type', params.roomType)
          .eq('courier_user_id', user.id)
          .neq('sender_id', user.id)
          .eq('is_read', false);
      }
    } catch {
      // ignore
    }
  },
};
