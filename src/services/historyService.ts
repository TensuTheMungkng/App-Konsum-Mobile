import { supabase } from '../lib/supabase';
import type { HistoryOrder, PaymentMethod } from '../types/kube';

export const HistoryService = {
  async getMitraOrderHistory(): Promise<HistoryOrder[]> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return [];

    const { data: ordersRes, error: ordersErr } = await supabase
      .from('orders')
      .select('*')
      .eq('consumer_id', user.id)
      .order('created_at', { ascending: false });

    if (ordersErr) throw ordersErr;

    const orders = (ordersRes ?? []) as Array<Record<string, unknown>>;
    if (orders.length === 0) return [];

    const { data: payMethodsRes } = await supabase.from('payment_methods').select('*');
    const payMethodMap = new Map<string, PaymentMethod>();
    for (const pm of (payMethodsRes ?? []) as PaymentMethod[]) {
      payMethodMap.set(String(pm.id), pm);
    }

    const { data: productsRes } = await supabase.from('products').select('id, name');
    const productNameMap = new Map<string, string>();
    for (const prod of productsRes ?? []) {
      productNameMap.set(String(prod.id), String(prod.name ?? 'Es Kristal'));
    }

    const orderIds = orders.map((o) => o.id);
    const { data: itemsRes } = await supabase
      .from('order_items')
      .select('*')
      .in('order_id', orderIds);

    const itemsByOrder = new Map<string, HistoryOrder['items']>();
    for (const rawItem of itemsRes ?? []) {
      const oid = String(rawItem.order_id);
      const pid = String(rawItem.product_id);
      const list = itemsByOrder.get(oid) ?? [];
      list.push({
        product_id: rawItem.product_id,
        product_name: productNameMap.get(pid) ?? 'Es Kristal',
        quantity: Number(rawItem.quantity ?? 0),
        price_per_unit: Number(rawItem.price_per_unit ?? 0),
        subtotal: Number(rawItem.subtotal ?? 0),
      });
      itemsByOrder.set(oid, list);
    }

    return orders.map((order) => {
      const oid = String(order.id);
      const pmId = order.payment_method_id != null ? String(order.payment_method_id) : '';
      return {
        ...(order as unknown as HistoryOrder),
        items: itemsByOrder.get(oid) ?? [],
        payment_method: payMethodMap.get(pmId) ?? {
          id: pmId || 0,
          name: 'Tunai',
          code: 'COD',
        },
      };
    });
  },
};
