import { supabase } from '../lib/supabase';
import type { CourierInfo, DeliveryLog, TrackableOrder } from '../types/kube';

export const TrackingService = {
  async getTrackableOrders(): Promise<TrackableOrder[]> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return [];

    const { data: ordersRes, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (*)
        )
      `)
      .eq('consumer_id', user.id)
      .order('id', { ascending: false });

    if (error) throw error;

    const orders = (ordersRes ?? []) as Array<Record<string, unknown>>;
    const hydrated: TrackableOrder[] = [];

    for (const order of orders) {
      const deliveryData = await this.fetchDeliveryAndCourier(order.id as string | number);
      const delivery = deliveryData.delivery;
      const logs = await this.fetchDeliveryLogs(delivery?.id as string | number | undefined);

      hydrated.push({
        ...(order as unknown as TrackableOrder),
        items: (order.order_items as TrackableOrder['items']) ?? [],
        delivery,
        courier: deliveryData.courier,
        logs,
      });
    }

    return hydrated;
  },

  async fetchDeliveryAndCourier(orderId: string | number): Promise<{
    delivery: Record<string, unknown> | null;
    courier: CourierInfo | null;
  }> {
    try {
      const { data: deliveryRes } = await supabase
        .from('deliveries')
        .select('*')
        .eq('order_id', orderId)
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!deliveryRes) {
        return { delivery: null, courier: null };
      }

      const rawCourierId = deliveryRes.courier_id;
      if (rawCourierId == null || String(rawCourierId).trim().length === 0) {
        return { delivery: deliveryRes, courier: null };
      }

      const courierIdStr = String(rawCourierId).trim();
      const isNumericId = /^\d+$/.test(courierIdStr);

      let profileRes: Record<string, unknown> | null = null;
      let courierUserUuid = '';

      if (isNumericId) {
        const { data } = await supabase
          .from('courier_profiles')
          .select('*')
          .eq('id', Number.parseInt(courierIdStr, 10))
          .maybeSingle();
        profileRes = data;
        courierUserUuid = String(profileRes?.user_id ?? '').trim();
      } else {
        courierUserUuid = courierIdStr;
        const { data } = await supabase
          .from('courier_profiles')
          .select('*')
          .eq('user_id', courierUserUuid)
          .maybeSingle();
        profileRes = data;
      }

      let userRes: { id?: string; name?: string; phone?: string } | null = null;
      if (courierUserUuid.length > 0) {
        const { data } = await supabase
          .from('users')
          .select('id, name, phone')
          .eq('id', courierUserUuid)
          .maybeSingle();
        userRes = data;
      }

      const courier: CourierInfo = {
        id: courierUserUuid,
        profile_id: (profileRes?.id as number | string | null) ?? null,
        name: String(
          userRes?.name ??
            profileRes?.full_name ??
            profileRes?.name ??
            'Kurir Kube',
        ),
        phone: String(userRes?.phone ?? profileRes?.phone ?? ''),
        vehicle_type: String(profileRes?.vehicle_type ?? 'Armada Kube'),
        license_plate: String(profileRes?.license_plate ?? ''),
        delivery_status: String(deliveryRes.status ?? 'assigned'),
      };

      return { delivery: deliveryRes, courier };
    } catch {
      return { delivery: null, courier: null };
    }
  },

  async fetchDeliveryLogs(deliveryId?: string | number | null): Promise<DeliveryLog[]> {
    if (deliveryId == null) return [];
    try {
      const { data } = await supabase
        .from('delivery_logs')
        .select('*')
        .eq('delivery_id', deliveryId)
        .order('id', { ascending: false });
      return (data ?? []) as DeliveryLog[];
    } catch {
      return [];
    }
  },

  async confirmOrderReceived(orderId: string | number): Promise<void> {
    const { error } = await supabase
      .from('orders')
      .update({ order_status: 'completed' })
      .eq('id', orderId);

    if (error) throw error;
  },
};
