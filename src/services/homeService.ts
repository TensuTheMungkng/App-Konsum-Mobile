import { supabase } from '../lib/supabase';
import type { HomeActiveOrder, HomeLastOrder, HomeSummary } from '../types/kube';

export const HomeService = {
  async getHomeSummary(): Promise<HomeSummary> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      return {
        lastOrder: null,
        activeOrder: null,
        monthlyTotal: 0,
        monthlyQty: 0,
      };
    }

    const consumerId = user.id;

    // 0. Products map
    const productMap: Record<string, { id: number | string; name: string; unit_weight_kg: number; price: number }> = {};
    try {
      const { data: productsList } = await supabase
        .from('products')
        .select('id, name, unit_weight_kg, price');
      for (const p of productsList ?? []) {
        productMap[String(p.id)] = {
          id: p.id,
          name: p.name ?? 'Es Kristal',
          unit_weight_kg: Number(p.unit_weight_kg ?? 1),
          price: Number(p.price ?? 0),
        };
      }
    } catch {
      // ignore product map failure
    }

    // 1. Last order
    const { data: rawLastOrder } = await supabase
      .from('orders')
      .select(`
        id,
        order_code,
        created_at,
        total_amount,
        delivery_address,
        notes,
        status:order_status,
        order_items (
          quantity,
          product_id
        )
      `)
      .eq('consumer_id', consumerId)
      .neq('order_status', 'cancelled')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    let lastOrder: HomeLastOrder | null = null;
    if (rawLastOrder) {
      const rawItems = (rawLastOrder.order_items as Array<{ quantity: number; product_id: number | string }>) ?? [];
      lastOrder = {
        ...rawLastOrder,
        order_items: rawItems.map((item) => {
          const prod = productMap[String(item.product_id)];
          return {
            quantity: Number(item.quantity ?? 0),
            product_id: item.product_id,
            products: {
              name: prod?.name ?? 'Es Kristal',
              unit: 'sak',
              unit_weight_kg: prod?.unit_weight_kg ?? 1,
            },
          };
        }),
      };
    }

    // 2. Active order (pending / processing / delivering)
    const { data: activeOrder } = await supabase
      .from('orders')
      .select(`
        id,
        order_code,
        created_at,
        total_amount,
        delivery_address,
        status:order_status
      `)
      .eq('consumer_id', consumerId)
      .in('order_status', ['pending', 'processing', 'delivering'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // 3. Monthly expense & total sacks
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const { data: monthlyOrders } = await supabase
      .from('orders')
      .select('total_amount, order_items(quantity)')
      .eq('consumer_id', consumerId)
      .neq('order_status', 'cancelled')
      .gte('created_at', startOfMonth);

    let totalExpense = 0;
    let totalQty = 0;

    for (const order of monthlyOrders ?? []) {
      totalExpense += Number(order.total_amount ?? 0);
      const items = (order.order_items as Array<{ quantity: number }>) ?? [];
      for (const item of items) {
        totalQty += Number(item.quantity ?? 0);
      }
    }

    return {
      lastOrder,
      activeOrder: (activeOrder as HomeActiveOrder | null) ?? null,
      monthlyTotal: totalExpense,
      monthlyQty: totalQty,
    };
  },
};
