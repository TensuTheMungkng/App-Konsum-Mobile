import { supabase } from '../lib/supabase';
import type { PaymentMethod, Product, UserPrivilege } from '../types/kube';

export const OrderService = {
  async getProducts(): Promise<Product[]> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('id', { ascending: true });

    if (error) throw error;
    return (data ?? []) as Product[];
  },

  async getUserOrderPrivilege(): Promise<UserPrivilege> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      return {
        role_id: 2,
        account_status: 'active',
        is_active_umkm: false,
        is_pending_umkm: false,
      };
    }

    const { data: userRow } = await supabase
      .from('users')
      .select('role_id, account_status')
      .eq('id', user.id)
      .maybeSingle();

    const roleId = Number(userRow?.role_id ?? 2);
    const status = String(userRow?.account_status ?? 'active').toLowerCase().trim();

    return {
      role_id: roleId,
      account_status: status,
      is_active_umkm: roleId === 6 && status === 'active',
      is_pending_umkm: roleId === 6 && status !== 'active',
    };
  },

  resolveEffectiveUnitPrice(product: Product, isActiveUmkm: boolean): number {
    const regularPrice = Number(product.price ?? 0);
    const umkmPrice = Number(product.umkm_price ?? 0);
    if (isActiveUmkm && umkmPrice > 0) {
      return umkmPrice;
    }
    return regularPrice;
  },

  resolveMinOrderQty(product: Product, isActiveUmkm: boolean): number {
    if (!isActiveUmkm) return 1;
    const minOrder = Number(product.umkm_min_order ?? 1);
    return minOrder > 0 ? minOrder : 1;
  },

  async getPaymentMethods(): Promise<PaymentMethod[]> {
    const { data, error } = await supabase
      .from('payment_methods')
      .select('*')
      .eq('is_active', true)
      .order('id', { ascending: true });

    if (error) throw error;
    return (data ?? []) as PaymentMethod[];
  },

  async updateOrderPaymentMethod(params: {
    orderId: string | number;
    paymentMethodId: string | number;
    paymentScheme?: 'full' | 'dp';
    dpAmount?: number;
    remainingAmount?: number;
  }): Promise<void> {
    const payload: Record<string, unknown> = {
      payment_method_id: params.paymentMethodId,
    };

    if (params.paymentScheme) {
      if (params.paymentScheme === 'dp') {
        const privilege = await this.getUserOrderPrivilege();
        if (!privilege.is_active_umkm) {
          throw new Error(
            'Skema pembayaran DP / Tempo hanya berlaku untuk Mitra UMKM terverifikasi.',
          );
        }
      }
      payload.payment_scheme = params.paymentScheme;
      payload.dp_amount = params.dpAmount ?? 0;
      payload.remaining_amount = params.remainingAmount ?? 0;
    }

    const { error } = await supabase
      .from('orders')
      .update(payload)
      .eq('id', params.orderId);

    if (error) throw error;
  },

  async updateOrderPaymentScheme(params: {
    orderId: string | number;
    paymentScheme: 'full' | 'dp';
    dpAmount: number;
    remainingAmount: number;
  }): Promise<void> {
    if (params.paymentScheme === 'dp') {
      const privilege = await this.getUserOrderPrivilege();
      if (!privilege.is_active_umkm) {
        throw new Error(
          'Skema pembayaran DP / Tempo hanya berlaku untuk Mitra UMKM terverifikasi.',
        );
      }
    }

    const { error } = await supabase
      .from('orders')
      .update({
        payment_scheme: params.paymentScheme,
        dp_amount: params.dpAmount,
        remaining_amount: params.remainingAmount,
      })
      .eq('id', params.orderId);

    if (error) throw error;
  },

  async getConsumerAddresses(): Promise<Array<Record<string, unknown>>> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return [];

    const { data, error } = await supabase
      .from('consumer_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async syncPrimaryProfileAddress(params: {
    cafeName?: string | null;
    address: string | null;
    latitude?: number | null;
    longitude?: number | null;
  }): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return;

    const { data: existing } = await supabase
      .from('consumer_profiles')
      .select('id, cafe_name')
      .eq('user_id', user.id)
      .maybeSingle();

    const payload: Record<string, unknown> = {
      address: params.address,
      latitude: params.latitude ?? null,
      longitude: params.longitude ?? null,
    };

    if (params.cafeName != null) {
      payload.cafe_name = params.cafeName;
    }

    if (existing) {
      await supabase
        .from('consumer_profiles')
        .update(payload)
        .eq('user_id', user.id);
    } else {
      await supabase.from('consumer_profiles').insert({
        user_id: user.id,
        ...payload,
      });
    }
  },

  async addConsumerAddress(params: {
    label: string;
    address: string;
    latitude?: number | null;
    longitude?: number | null;
    setAsPrimaryProfile?: boolean;
  }): Promise<Record<string, unknown>> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      throw new Error('Sesi pengguna tidak ditemukan. Silakan login ulang.');
    }

    const cleanLabel = params.label.trim();
    const cleanAddress = params.address.trim();

    const { data, error } = await supabase
      .from('consumer_addresses')
      .insert({
        user_id: user.id,
        label: cleanLabel,
        address: cleanAddress,
        latitude: params.latitude ?? null,
        longitude: params.longitude ?? null,
      })
      .select()
      .single();

    if (error) throw error;

    if (params.setAsPrimaryProfile !== false) {
      await this.syncPrimaryProfileAddress({
        cafeName: cleanLabel,
        address: cleanAddress,
        latitude: params.latitude ?? null,
        longitude: params.longitude ?? null,
      });
    }

    return data as Record<string, unknown>;
  },

  async updateConsumerAddress(params: {
    addressId?: string | null;
    label: string;
    address: string;
    latitude?: number | null;
    longitude?: number | null;
    isPrimaryProfile: boolean;
  }): Promise<Record<string, unknown>> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      throw new Error('Sesi pengguna tidak ditemukan. Silakan login ulang.');
    }

    const cleanLabel = params.label.trim();
    const cleanAddress = params.address.trim();

    let resultMap: Record<string, unknown>;

    if (params.addressId && params.addressId.trim().length > 0) {
      const { data, error } = await supabase
        .from('consumer_addresses')
        .update({
          label: cleanLabel,
          address: cleanAddress,
          latitude: params.latitude ?? null,
          longitude: params.longitude ?? null,
        })
        .eq('id', params.addressId)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;
      resultMap = data as Record<string, unknown>;
    } else {
      const { data, error } = await supabase
        .from('consumer_addresses')
        .insert({
          user_id: user.id,
          label: cleanLabel,
          address: cleanAddress,
          latitude: params.latitude ?? null,
          longitude: params.longitude ?? null,
        })
        .select()
        .single();

      if (error) throw error;
      resultMap = data as Record<string, unknown>;
    }

    if (params.isPrimaryProfile) {
      await this.syncPrimaryProfileAddress({
        cafeName: cleanLabel,
        address: cleanAddress,
        latitude: params.latitude ?? null,
        longitude: params.longitude ?? null,
      });
    }

    return resultMap;
  },

  async deleteConsumerAddress(params: {
    addressId?: string | null;
    isPrimaryProfile: boolean;
  }): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      throw new Error('Sesi pengguna tidak ditemukan. Silakan login ulang.');
    }

    if (params.addressId && params.addressId.trim().length > 0) {
      const { error } = await supabase
        .from('consumer_addresses')
        .delete()
        .eq('id', params.addressId)
        .eq('user_id', user.id);

      if (error) throw error;
    }

    if (params.isPrimaryProfile) {
      const remaining = await this.getConsumerAddresses();
      if (remaining.length > 0) {
        const nextPrimary = remaining[0];
        await this.syncPrimaryProfileAddress({
          cafeName: String(nextPrimary.label ?? ''),
          address: String(nextPrimary.address ?? ''),
          latitude: (nextPrimary.latitude as number | null) ?? null,
          longitude: (nextPrimary.longitude as number | null) ?? null,
        });
      } else {
        await this.syncPrimaryProfileAddress({
          address: null,
          latitude: null,
          longitude: null,
        });
      }
    }
  },

  async createOrder(params: {
    paymentMethodId: string | number;
    totalAmount: number;
    deliveryAddress: string;
    deliveryAddressId?: string | null;
    deliveryType: string;
    scheduledTime?: string | null;
    notes?: string | null;
    paymentScheme?: 'full' | 'dp';
    dpAmount?: number;
    remainingAmount?: number;
    items: Array<{ product_id: string | number; quantity: number }>;
  }): Promise<Record<string, unknown>> {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      throw new Error('Sesi pengguna tidak ditemukan. Silakan login ulang.');
    }

    if (params.items.length === 0) {
      throw new Error('Pilih minimal 1 produk sebelum memesan.');
    }

    const privilege = await this.getUserOrderPrivilege();
    const isActiveUmkm = privilege.is_active_umkm;
    const paymentScheme = params.paymentScheme ?? 'full';

    if (paymentScheme === 'dp' && !isActiveUmkm) {
      throw new Error(
        'Skema pembayaran DP / Tempo hanya berlaku untuk Mitra UMKM terverifikasi.',
      );
    }

    const productIds = params.items.map((e) => e.product_id);
    const { data: latestProductsRes, error: prodErr } = await supabase
      .from('products')
      .select('id, name, price, umkm_price, umkm_min_order, stock, is_active')
      .in('id', productIds);

    if (prodErr) throw prodErr;

    const latestProductMap = new Map<string, Product>();
    for (const p of (latestProductsRes ?? []) as Product[]) {
      latestProductMap.set(String(p.id), p);
    }

    let verifiedTotalAmount = 0;
    const verifiedItemsPayload: Array<{
      product_id: string | number;
      quantity: number;
      price_per_unit: number;
      subtotal: number;
    }> = [];

    for (const item of params.items) {
      const pid = item.product_id;
      const requestedQty = Number(item.quantity ?? 0);
      const prod = latestProductMap.get(String(pid));

      if (!prod || prod.is_active === false) {
        throw new Error('Salah satu produk sudah tidak tersedia.');
      }

      const currentStock = Number(prod.stock ?? 0);
      const prodName = prod.name ?? 'Produk';
      const minOrder = this.resolveMinOrderQty(prod, isActiveUmkm);
      const effectivePrice = this.resolveEffectiveUnitPrice(prod, isActiveUmkm);

      if (currentStock <= 0) {
        throw new Error(`Stok "${prodName}" sudah habis.`);
      }
      if (requestedQty < minOrder) {
        throw new Error(
          `Minimal pemesanan mitra UMKM untuk "${prodName}" adalah ${minOrder} sak.`,
        );
      }
      if (requestedQty > currentStock) {
        throw new Error(
          `Stok "${prodName}" tidak mencukupi (tersisa ${currentStock} sak).`,
        );
      }

      const subtotal = requestedQty * effectivePrice;
      verifiedTotalAmount += subtotal;
      verifiedItemsPayload.push({
        product_id: pid,
        quantity: requestedQty,
        price_per_unit: effectivePrice,
        subtotal,
      });
    }

    const isDp = isActiveUmkm && paymentScheme === 'dp';
    const resolvedDp = isDp
      ? (params.dpAmount && params.dpAmount > 0 ? params.dpAmount : Math.round(verifiedTotalAmount * 0.5))
      : verifiedTotalAmount;
    const resolvedRemaining = isDp ? verifiedTotalAmount - resolvedDp : 0;

    const now = new Date();
    const orderCode = `KUBE-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(Date.now()).slice(-6)}`;

    const orderPayload: Record<string, unknown> = {
      order_code: orderCode,
      consumer_id: user.id,
      payment_method_id: params.paymentMethodId,
      total_amount: verifiedTotalAmount,
      payment_scheme: isDp ? 'dp' : 'full',
      dp_amount: resolvedDp,
      remaining_amount: resolvedRemaining,
      payment_status: 'unpaid',
      order_status: 'pending',
      delivery_address: params.deliveryAddress,
      delivery_type: params.deliveryType,
    };

    if (params.deliveryAddressId) {
      orderPayload.delivery_address_id = params.deliveryAddressId;
    }
    if (params.scheduledTime && params.scheduledTime.trim().length > 0) {
      orderPayload.scheduled_time = params.scheduledTime.trim();
    }
    if (params.notes && params.notes.trim().length > 0) {
      orderPayload.notes = params.notes.trim();
    }

    const { data: insertedOrder, error: orderErr } = await supabase
      .from('orders')
      .insert(orderPayload)
      .select()
      .single();

    if (orderErr) throw orderErr;

    const dbOrderId = insertedOrder.id;

    try {
      const orderItemsPayload = verifiedItemsPayload.map((item) => ({
        order_id: dbOrderId,
        product_id: item.product_id,
        quantity: item.quantity,
        price_per_unit: item.price_per_unit,
        subtotal: item.subtotal,
      }));

      const { error: itemsErr } = await supabase
        .from('order_items')
        .insert(orderItemsPayload);

      if (itemsErr) throw itemsErr;
    } catch (err) {
      await supabase.from('orders').delete().eq('id', dbOrderId);
      throw err;
    }

    try {
      await supabase.from('notifications').insert({
        sender_id: user.id,
        consumer_id: user.id,
        category: 'order',
        title: 'Pesanan Berhasil Dibuat 🎉',
        message: isDp
          ? `Pesanan ${orderCode} (Skema DP 50% · DP Rp.${Math.round(resolvedDp)}) berhasil dibuat.`
          : `Pesanan ${orderCode} senilai Rp.${Math.round(verifiedTotalAmount)} berhasil dibuat dan menunggu konfirmasi admin.`,
        reference_id: orderCode,
        is_read: false,
      });
    } catch {
      // ignore non-critical notification failure
    }

    return insertedOrder as Record<string, unknown>;
  },

  async uploadPaymentProofAndConfirm(params: {
    orderId: string | number;
    file: File;
    paymentScheme?: 'full' | 'dp';
    dpAmount?: number;
    remainingAmount?: number;
  }): Promise<string> {
    const fileName = params.file.name;
    const ext = fileName.includes('.') ? fileName.split('.').pop() || 'jpg' : 'jpg';
    const path = `proof_${params.orderId}_${Date.now()}.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from('payment_proofs')
      .upload(path, params.file, {
        contentType: ext.toLowerCase() === 'png' ? 'image/png' : 'image/jpeg',
        upsert: true,
      });

    if (uploadErr) throw uploadErr;

    const { data: urlData } = supabase.storage
      .from('payment_proofs')
      .getPublicUrl(path);

    const publicUrl = urlData.publicUrl;
    const paymentScheme = params.paymentScheme ?? 'full';

    const updatePayload: Record<string, unknown> = {
      payment_status: 'waiting_verification',
      payment_proof_url: publicUrl,
      payment_scheme: paymentScheme,
    };

    if (params.dpAmount != null) updatePayload.dp_amount = params.dpAmount;
    if (params.remainingAmount != null) {
      updatePayload.remaining_amount = params.remainingAmount;
    }

    const { error: updateErr } = await supabase
      .from('orders')
      .update(updatePayload)
      .eq('id', params.orderId);

    if (updateErr) throw updateErr;

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (user) {
      try {
        const { data: orderInfo } = await supabase
          .from('orders')
          .select('order_code')
          .eq('id', params.orderId)
          .maybeSingle();

        const code = String(orderInfo?.order_code ?? `#${params.orderId}`);
        const isDp = paymentScheme === 'dp';

        await supabase.from('notifications').insert({
          sender_id: user.id,
          consumer_id: user.id,
          category: 'payment',
          title: isDp
            ? 'Bukti Transfer DP Terkirim 🧾'
            : 'Bukti Pembayaran Terkirim 🧾',
          message: isDp
            ? `Bukti transfer DP untuk pesanan ${code} telah diunggah dan sedang diverifikasi admin.`
            : `Bukti pembayaran untuk pesanan ${code} telah diunggah dan sedang diverifikasi admin.`,
          reference_id: code,
          is_read: false,
        });
      } catch {
        // ignore notification failure
      }
    }

    return publicUrl;
  },
};
